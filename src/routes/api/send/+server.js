// Secure endpoint that uses HttpOnly cookies for authentication.
// Proxy to Strapi GraphQL — qids map names to safe, pre-vetted queries.
import { qids } from './qids.js'
import { validateAllQids, validateQuery } from './qidsValidator.js'
import { json, error } from '@sveltejs/kit'
import { env } from '$env/dynamic/private';
import { STRAPI_URL } from '$lib/server/strapiUrl.js'
const ep = STRAPI_URL + "/graphql"
import { createHash } from 'node:crypto'
import { isInternalRequest } from '$lib/server/internalSecret.js'
import { resolvePrincipal, isConsensusRequest } from '$lib/server/authz/principal.js'
import { applyAuthz } from '$lib/server/authz/authorize.js'
import { runSendGuards, guardVote, filterSendResponse } from './guards.js'
import { stampAuthor } from './authorIdentity.js'
import { fetchWithConnectRetry } from '$lib/server/connectRetry.js'
import { isPublicRead, readPublic } from '$lib/server/publicReadCache'

/** A Strapi answer slower than this is named in the log. */
const SLOW_MS = 5000;

function normalizeSecret(value, name) {
	let normalized = String(value ?? '').replace(/\s+/g, '');
	if (name && normalized.startsWith(`${name}=`)) {
		normalized = normalized.slice(name.length + 1);
	}
	return normalized;
}

function fingerprintSecret(value) {
	const normalized = normalizeSecret(value);

	return {
		present: normalized.length > 0,
		length: normalized.length,
		sha12: normalized ? createHash('sha256').update(normalized).digest('hex').slice(0, 12) : null
	};
}

function getServiceToken(isConsensusQid) {
	return isConsensusQid
		? normalizeSecret(env.CONSENSUS_PUBLIC_TOKEN, 'CONSENSUS_PUBLIC_TOKEN')
		: normalizeSecret(env.ADMINMONTHER, 'ADMINMONTHER');
}

// ── Consensus qid registry ─────────────────────────────────────────────────
/** qids that belong to the consensus feature */
const CONSENSUS_QIDS = new Set([
	'39GetNegotiation', '40CreateNegotiation', '41CreatePosition', '42UpdatePosition',
	'GetNegotiationByToken', 'ListLocalNegotiations',
	'ListArguments', 'CreateArgument', 'UpdateArgument', 'ListPlaces',
	'ListIssues', 'ListClauses', 'CreateIssue', 'CreateClause', 'UpdateClause'
]);

/**
 * A member's own rows that members' role may not read in Strapi (Chezin holds
 * names, emails and phones, so it is closed to both roles). The caller still
 * needs a session, and guards.js pins the question to them; only then is it
 * asked with the service token.
 */
const OWN_ROWS_BY_SERVICE = new Set(['ConsensusMyPlaces']);

/** qids where arg.support === true triggers server-side idempotent vote (read-then-write) */
const VOTE_QIDS = new Set(['42UpdatePosition', 'UpdateArgument']);

// ── Dev-time schema validation ─────────────────────────────────────────────
const isDev = import.meta.env.DEV;
if (isDev) {
	console.log('\n🔍 [qids] Running schema validation...');
	try {
		const result = validateAllQids(qids, { strict: false, silent: false });
		if (result.valid) {
			console.log('✅ [qids] All queries match the schema!\n');
		}
	} catch (e) {
		console.warn('⚠️ [qids] Schema validation error:', e.message);
	}
}

export async function POST({ request, cookies, locals }) {
	const reqId = locals?.reqId ?? null;
	const data = await request.json();

	// ── Resolve query string ─────────────────────────────────────────────────
	// Only whitelisted qids are allowed. Raw client-supplied GraphQL would
	// bypass the whitelist entirely, so it is permitted in dev only.
	const queId = data?.data?.queId;
	let query;
	if (queId) {
		query = qids[queId];
		if (!query) throw error(400, `Unknown queId: ${queId}`);
	} else {
		if (!isDev) throw error(403, 'Raw GraphQL queries are not allowed; use a queId');
		query = data?.data?.query;
		if (!query) throw error(400, 'queId or query is required');
		const validation = validateQuery('raw-query', query);
		if (!validation.valid) {
			console.error('❌ [qids] Raw query validation failed:');
			validation.errors.forEach(e => console.error(`   ${e}`));
		}
	}

	// ── Auth flags ───────────────────────────────────────────────────────────
	// `isSer` grants a service token, so it is honoured only when the request
	// proves it is server-originated. Two proofs, neither forgeable by a client:
	//   • the internal secret, injected by handleFetch for this app's own
	//     server-side calls;
	//   • the consensus site's shared secret — its charter/guest visitors have
	//     no jwt, and a separate deployment cannot hold ADMINMONTHER. Only for a
	//     consensus qid, which then rides CONSENSUS_PUBLIC_TOKEN (see
	//     getServiceToken), never the admin token.
	const isConsensusQid = queId && CONSENSUS_QIDS.has(queId);
	const isSer = (data.isSer === true) &&
		(isInternalRequest(request) || (Boolean(isConsensusQid) && isConsensusRequest(request)));
	// Caller identity comes from the signed session token, resolved once per
	// request in hooks.server.js (src/lib/server/identity.js). It used to be
	// read straight off the `id` / `un` cookies, which /api/auth writes
	// httpOnly:false for the UI — so on a public gate a caller could simply
	// send `Cookie: jwt=<their own>; id=<someone else>` and every guard below,
	// plus every `idL` substitution, would compare one client-supplied value
	// against another.
	const idL = locals.uid || undefined;
	const un = locals.un || undefined;   // username — used as voter-id for JWT path

	// ── Security: validate consensus proxy secret for service calls ──────────
	// Also covers an internal-secret caller running a consensus qid: the
	// consensus token is only ever spent on behalf of the consensus site.
	if (isSer && isConsensusQid) {
		if (!normalizeSecret(env.CONSENSUS_PROXY_SECRET, 'CONSENSUS_PROXY_SECRET')) {
			throw error(500, 'Server misconfiguration: CONSENSUS_PROXY_SECRET not set');
		}
		if (!isConsensusRequest(request)) {
			throw error(401, 'Unauthorized: Invalid consensus proxy secret');
		}
	}

	// ── Static authorization: principal kind × qid (see src/lib/server/authz) ─
	// Runs after the consensus-secret validation above so a bad secret still
	// 401s exactly as before. Raw dev queries (no queId) are dev-only and skip
	// this layer. AUTHZ_MODE=enforce (default) returns 403 on denial;
	// AUTHZ_MODE=log only logs would-be denials. Entity-level guards further down and the
	// per-action authRules are unaffected — this is the coarse first layer.
	// resolvePrincipal is the one place that recognizes the meetings app's
	// x-meetings-secret. Building the principal by hand here skipped it, so a
	// guest's meeting read arrived as `anonymous` and 403'd on 59GetMeetingDetails.
	const principal = resolvePrincipal({
		request,
		cookies,
		isSerFlag: data.isSer === true,
		identity: { id: idL, username: un }
	});
	const isMeetingsService = principal.kind === 'serviceMeetings';
	if (queId) {
		const { blocked, decision } = applyAuthz({ principal, op: `send:${queId}` });
		if (blocked) throw error(403, `Forbidden: ${decision.reason}`);
	}

	// ── Token selection ──────────────────────────────────────────────────────
	// Service calls to consensus qids use the limited-scope token; other service
	// calls keep the admin token; JWT calls use the user's own token.
	// The meetings service has no user JWT (it reads for a guest); authz above
	// already pinned it to its qidsAccess reads, so it borrows the service token
	// the same way /api/guest/message does.
	let jw;
	if (isSer) {
		jw = getServiceToken(isConsensusQid);
	} else if (isMeetingsService) {
		jw = getServiceToken(false);
	} else {
		jw = cookies.get('jwt');
		if (jw && idL && OWN_ROWS_BY_SERVICE.has(queId)) jw = getServiceToken(false);
	}

	if (!jw) {
		if (!isSer && !isMeetingsService) throw error(401, 'Unauthorized: No token found');
		throw error(500, 'Server misconfiguration: service token not set');
	}

	// ── Extract __identity before building variables ─────────────────────────
	const keyValueObject = data.data?.arg || {};
	const identity = keyValueObject.__identity ?? null;

	// ── Build GraphQL variables (strip __identity and resolve idL) ───────────
	let variablesObject = {};
	for (const key in keyValueObject) {
		if (keyValueObject[key] != null && key !== '__identity') {
			variablesObject[key] = (key === 'idL') ? idL : keyValueObject[key];
		}
	}

	// ── Stamp the author on consensus creates ────────────────────────────────
	// __identity on the service path, the verified session on the JWT path;
	// client-sent author fields are never trusted. See authorIdentity.js.
	stampAuthor({ queId, query, variablesObject, isSer, identity, callerId: idL, username: un });

	const bearer1 = 'Bearer ' + jw;

	// ── Server-side idempotent vote handler ──────────────────────────────────
	// Handles both JWT path (username as voter-id) and service path (__identity.externalId).
	if (keyValueObject.support === true && VOTE_QIDS.has(queId)) {
		// Determine voter id
		let voterId;
		if (isSer && identity?.externalId) {
			voterId = identity.externalId;
		} else if (!isSer && un) {
			voterId = un;
		} else {
			throw error(400, 'Missing voter identity for vote operation');
		}

		const entityId = variablesObject.id;
		if (!entityId) throw error(400, 'Missing id for vote operation');

		const isPosition = queId === '42UpdatePosition';
		const entityType = isPosition ? 'position' : 'argument';

		// The number of a position proves nothing: a private discussion's votes are its people's.
		await guardVote({ queId, isSer, keyValueObject, variablesObject, identity, callerId: idL, bearer1, ep }, entityType);

		// Step 1 — Fetch current voters/votes.
		// Two literal queries rather than one interpolated: `entityId` comes from
		// the client, and a quote inside it would end the string argument and let
		// the rest of the value become query syntax. `entityType` is derived from
		// the qid above, but picking between fixed strings is what keeps it that
		// way even if the derivation ever changes.
		const fetchGql = isPosition
			? `query GetVoters($id: ID!) { position(id: $id) { data { attributes { votes voters } } } }`
			: `query GetVoters($id: ID!) { argument(id: $id) { data { attributes { votes voters } } } }`;
		let fetchData;
		try {
			const fetchRes = await fetch(ep, {
				method: 'POST',
				body: JSON.stringify({ query: fetchGql, variables: { id: entityId } }),
				headers: { 'Content-Type': 'application/json', Authorization: bearer1 }
			});
			fetchData = await fetchRes.json();
		} catch (e) {
			throw error(500, `Failed to fetch ${entityType} for vote: ${e.message}`);
		}

		const attrs = fetchData.data?.[entityType]?.data?.attributes;
		if (!attrs) throw error(404, `${entityType} not found`);

		// Step 2 — Idempotency check
		const currentVoters = Array.isArray(attrs.voters) ? attrs.voters : [];
		if (currentVoters.includes(voterId)) {
			return json({ data: { alreadyVoted: true, votes: attrs.votes } });
		}

		// Step 3 — Write updated voters + votes
		const newVoters = [...currentVoters, voterId];
		const newVotes = (attrs.votes || 0) + 1;

		const updateMutation = isPosition
			? `mutation VotePosition($id: ID!, $voters: JSON, $votes: Int) { updatePosition(id: $id, data: { voters: $voters, votes: $votes }) { data { id attributes { votes voters } } } }`
			: `mutation VoteArgument($id: ID!, $voters: JSON, $votes: Int) { updateArgument(id: $id, data: { voters: $voters, votes: $votes }) { data { id attributes { votes voters } } } }`;

		const controller2 = new AbortController();
		const tid2 = setTimeout(() => controller2.abort(), 30000);
		try {
			const updateRes = await fetch(ep, {
				method: 'POST',
				body: JSON.stringify({ query: updateMutation, variables: { id: entityId, voters: newVoters, votes: newVotes } }),
				headers: { 'Content-Type': 'application/json', Authorization: bearer1 },
				signal: controller2.signal
			});
			clearTimeout(tid2);
			const updateData = await updateRes.json();
			return json(updateData);
		} catch (e) {
			clearTimeout(tid2);
			if (e.name === 'AbortError') throw error(504, 'Vote update timed out');
			throw error(500, e.message || 'Vote update failed');
		}
	}

	// ── Entity-level guards (qid-specific ownership/visibility) ──────────────
	// Registered in src/routes/api/send/guards.js; run here (after the vote
	// handler, before the fetch). PRE guards throw error() to block.
	await runSendGuards({ queId, query, isSer, keyValueObject, variablesObject, identity, callerId: idL, bearer1, ep });

	// ── Standard GraphQL fetch ───────────────────────────────────────────────
	const fetchStartedAt = Date.now();

	const askStrapi = async () => {
		const controller = new AbortController();
		const timeoutId = setTimeout(() => controller.abort(), 30000);
		const askedAt = Date.now();
		try {
			// One more try when the connection never opened — nothing was sent, so it is safe
			// even for a mutation (src/lib/server/connectRetry.js).
			const res = await fetchWithConnectRetry(
				fetch,
				ep,
				{
					method: 'POST',
					credentials: 'include',
					body: JSON.stringify({ query, variables: variablesObject || {} }),
					headers: {
						'Content-Type': 'application/json',
						Authorization: bearer1
					},
					signal: controller.signal
				},
				{ onRetry: (err) => { const e = /** @type {any} */ (err); console.warn(`[${queId}] Strapi connect failed (${e?.cause?.code ?? e?.code}) — retrying once`); } }
			);

			clearTimeout(timeoutId);
			const elapsedMs = Date.now() - askedAt;
			if (elapsedMs > SLOW_MS) {
				console.warn(`[${queId}] Slow Strapi response: ${elapsedMs}ms (idL=${idL ?? 'n/a'}, isSer=${isSer})`);
			}
			const reply = await res.json();
			// Data *and* errors: the page renders with a hole in it and nobody is
			// told. Strapi names neither the field nor the path, so the qid is the
			// only lead to the missing permission.
			if (reply?.data && reply.errors?.length) {
				console.warn(`[${queId}] Strapi answered in part (isSer=${isSer}): ${reply.errors.length}× ${String(reply.errors[0]?.message ?? '').slice(0, 200)}`);
			}
			return reply;
		} finally {
			clearTimeout(timeoutId);
		}
	};

	try {
		// The public lists are the same for every guest: one read a minute, not one a visitor.
		const newd = isPublicRead({ queId, isSer, variables: /** @type {Record<string, unknown>} */ (variablesObject) })
			? /** @type {any} */ (await readPublic(queId, askStrapi))
			: await askStrapi();

		if (newd.data) {
			// Post-execution response filters (e.g. a private negotiation reaches
			// only its participants). See guards.js.
			const replacement = await filterSendResponse({
				queId, isSer, newd, callerId: idL, bearer1, ep
			});
			if (replacement !== undefined) {
				return json({ data: replacement });
			}
			return json(newd);
		}

		if (newd.errors) {
			console.error(`[${queId}] GraphQL Errors from downstream:`, JSON.stringify(newd.errors, null, 2));
			const authError = newd.errors.find(err =>
				err.message === 'Invalid token.' ||
				err.extensions?.code === 'UNAUTHENTICATED' ||
				err.message.includes('401') ||
				err.message.includes('Unauthorized')
			);
			if (authError) throw error(401, authError.message);

			// Strapi's error array names fields, types and constraints — a free
			// schema dump for anyone who can provoke one. Server-originated callers
			// (actions, jobs, SSR loads via handleFetch) parse these errors and
			// keep getting them verbatim; a browser gets the shape it needs to
			// detect failure, and the request id to quote when reporting it. The
			// detail is in the server log above, tied to the same id.
			if (isInternalRequest(request)) return json(newd, { status: 500 });
			return json(
				{
					errors: [{ message: 'Request failed', extensions: { code: 'DOWNSTREAM_ERROR', reqId } }]
				},
				{ status: 500 }
			);
		}

		console.error('Unexpected response structure:', {
			queId,
			isSer,
			isConsensusQid,
			endpoint: ep,
			serviceToken: isSer ? fingerprintSecret(jw) : { present: Boolean(jw) },
			response: newd
		});
		if (newd.error?.status === 401 || newd.error?.name === 'UnauthorizedError') {
			throw error(401, newd.error?.message || 'Unauthorized');
		}
		if (isInternalRequest(request)) {
			return json({ error: 'Unexpected response from server', details: newd }, { status: 500 });
		}
		return json({ error: 'Unexpected response from server', reqId }, { status: 500 });

	} catch (e) {
		if (e.name === 'AbortError') {
			console.error(`[${queId}] Fetch to Strapi timed out after ${Date.now() - fetchStartedAt}ms (idL=${idL ?? 'n/a'}, isSer=${isSer})`);
			throw error(504, 'Gateway Timeout: The server did not respond in time.');
		}
		if (e.status && e.body) throw e;
		console.error(`[${queId}] Error:`, e);
		throw error(500, e.message || 'An internal server error occurred.');
	}
}
/*
ללוגין
export async function post({ request, cookies }) {
	// ... your code

	return {
		headers: {
			'set-cookie': `yourCookieName=${yourCookieValue}; path=/; HttpOnly; max-age=31536000`,
		},
		// ... your code
	};
}
*/
