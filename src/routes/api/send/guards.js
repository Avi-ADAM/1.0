// Entity-level guards for /api/send — the qid-specific ownership/visibility
// rules that the static qidsAccess manifest cannot express.
//
// These were previously inlined in +server.js as a growing chain of `if`s.
// Centralizing them here keeps the handler readable, makes each guard unit
// testable, and lets us answer "which guards apply to this qid" declaratively.
//
// Three kinds:
//   • PRE guards  — hand-written, per qid. Run AFTER the idempotent-vote
//     handler and BEFORE the GraphQL fetch; they throw error() to block.
//   • Generic guards — ownership.js and voteIntegrity.js, which apply to every
//     mutation that writes to an existing row. Four hand-written guards never
//     could have covered the 114 of those (PLAN_PROXY_SECURITY.md §14.2), so
//     these derive what they need from each qid's own GraphQL instead.
//   • POST filters — run AFTER the fetch on the downstream response. They
//     return a replacement `data` object to override what the client sees,
//     or undefined to leave the response untouched.

import { error } from '@sveltejs/kit';
import { targetsOf, componentListsOf } from './qidTargets.js';
import { enforceOwnership, OWNERSHIP, buildOwnershipQuery, collectPrincipals } from './ownership.js';
import { enforceVoteIntegrity } from './voteIntegrity.js';

/**
 * What each qid writes, read out of the qid's own GraphQL. Memoized on first
 * use: parsing the document on every request would be silly, and parsing all
 * ~490 up front would tax the qids nobody calls.
 * @type {Map<string, { targets: ReturnType<typeof targetsOf>, componentLists: ReturnType<typeof componentListsOf> }>}
 */
const WRITE_SHAPES = new Map();

/** @param {string} queId @param {string} query */
function writeShape(queId, query) {
  let shape = WRITE_SHAPES.get(queId);
  if (!shape) {
    shape = { targets: targetsOf(query), componentLists: componentListsOf(query) };
    WRITE_SHAPES.set(queId, shape);
  }
  return shape;
}

/**
 * @typedef {Object} SendGuardContext
 * @property {string} queId
 * @property {boolean} isSer
 * @property {Record<string, any>} keyValueObject  raw client `arg` (incl. support/body/issueId)
 * @property {Record<string, any>} variablesObject resolved GraphQL variables (incl. id)
 * @property {{ externalId?: string, [k: string]: any } | null} identity  server __identity
 * @property {string} [callerId]     the verified caller (locals.uid), never a cookie
 * @property {string} [query]        the qid's GraphQL — target/component derivation
 * @property {string} bearer1        Authorization header value ('Bearer …')
 * @property {string} ep             Strapi GraphQL endpoint
 * @property {typeof globalThis.fetch} [fetch]  injectable for tests
 */

/**
 * Throw unless `callerId` is a member of `pid`.
 *
 * A project id in the variables proves nothing about who is asking, so every
 * partnership-internal read has to look the membership up. Shared by the
 * resource calendar and the shared library so the two cannot drift apart.
 *
 * @param {SendGuardContext} ctx
 * @param {string} label   qid name, for the 400 when the project id is missing
 * @param {string} denial  the 403 message
 * @param {string} [variable]  the qid's project-id variable (`pid`, `id`, `projectId`)
 */
async function requireProjectMember(ctx, label, denial, variable = 'pid') {
  const { callerId, variablesObject, bearer1, ep, fetch: injected } = ctx;
  if (!callerId) throw error(401, 'Unauthorized: No caller id');
  const pid = variablesObject[variable];
  if (!pid) throw error(400, `Missing ${variable} for ${label}`);

  const doFetch = injected || fetch;
  let data;
  try {
    const res = await doFetch(ep, {
      method: 'POST',
      body: JSON.stringify({
        query: `query ProjectMembers($id: ID!) { project(id: $id) { data { attributes { user_1s { data { id } } } } } }`,
        variables: { id: String(pid) }
      }),
      headers: { 'Content-Type': 'application/json', Authorization: bearer1 }
    });
    data = await res.json();
  } catch (e) {
    throw error(500, `Failed to fetch project members for ${label}: ${e.message}`);
  }

  const members = data?.data?.project?.data?.attributes?.user_1s?.data ?? [];
  if (!members.some((m) => String(m.id) === String(callerId))) {
    throw error(403, denial);
  }
}

/**
 * A partnership-internal read: on the JWT path the caller must be a member of
 * the rikma the qid names. Service calls (server loads, the MCP bridge) have
 * already been authorized for the member they act for and pass.
 *
 * @param {string} label     qid name
 * @param {string} denial    the 403 message
 * @param {string} [variable] the qid's project-id variable
 * @returns {(ctx: SendGuardContext) => Promise<void>}
 */
function membersOnly(label, denial, variable = 'pid') {
  return async (ctx) => {
    if (ctx.isSer) return;
    await requireProjectMember(ctx, label, denial, variable);
  };
}

/**
 * A self-only read: on the JWT path the user-id variable must be the verified
 * caller. Service calls legitimately read on a member's behalf and pass.
 *
 * @param {string} variable  the qid's user-id variable (`uid`, `id`, …)
 * @param {string} denial    the 403 message
 * @returns {(ctx: SendGuardContext) => void}
 */
function pinToCaller(variable, denial) {
  return ({ isSer, callerId, variablesObject }) => {
    if (isSer) return;
    if (!callerId) throw error(401, 'Unauthorized: No caller id');
    if (String(variablesObject[variable]) !== String(callerId)) throw error(403, denial);
  };
}

/**
 * The rows a consensus-bridge `sourceType` can name. One negotiation card
 * serves both a pending proposal and an open listing (negoPend under pmas and
 * under the open-resource pages; negoM under pandingMesima and under the
 * open-mission pages), so a type maps to every entity its `sourceId` may be.
 */
const BRIDGE_SOURCES = {
  pmash: ['pmash', 'openMashaabim'],
  mission: ['pendm', 'openMission'],
  tosplit: ['tosplit']
};

/**
 * A question in Ivory Tower (the sister argument-map site) sent to a rikma for
 * a consensus decision. The row lives in Ivory Tower's own database, which this
 * server never reads, so the party rule is the electorate itself: the rikma
 * named in the id. `sourceId` is `<rikmaId>:<ivory node uuid>` — the same
 * question decided by two rikmas is two discussions, each its members' own.
 * See ivory-tower docs/PLAN_CONSENSUS_BRIDGE.md §3.
 */
export const IVORY_SOURCE_TYPE = 'ivoryNode';
const IVORY_SOURCE_ID = /^(\d+):([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/**
 * Throw unless the caller is a party to the main-app object a bridged
 * negotiation mediates: named on the row or a member of its rikma, by the
 * same ownership rules the generic write guard uses.
 *
 * @param {SendGuardContext} ctx
 * @param {unknown} sourceType
 * @param {unknown} sourceId
 */
async function requireBridgeSourceParty(ctx, sourceType, sourceId) {
  const { callerId, bearer1, ep, fetch: injected } = ctx;
  if (!callerId) throw error(401, 'Unauthorized: No caller id');

  if (String(sourceType) === IVORY_SOURCE_TYPE) {
    const m = IVORY_SOURCE_ID.exec(String(sourceId ?? ''));
    if (!m) throw error(403, 'Forbidden: Malformed Ivory Tower source');
    await requireProjectMember(
      { ...ctx, variablesObject: { pid: m[1] } },
      'ivoryNode bridge',
      'Forbidden: Not a member of the rikma deciding this question'
    );
    return;
  }

  const entities = BRIDGE_SOURCES[/** @type {keyof typeof BRIDGE_SOURCES} */ (String(sourceType))];
  if (!entities || sourceId == null || sourceId === '') {
    throw error(403, 'Forbidden: Unknown negotiation source');
  }

  const doFetch = injected || fetch;
  for (const field of entities) {
    const rule = OWNERSHIP[field];
    let body;
    try {
      const res = await doFetch(ep, {
        method: 'POST',
        body: JSON.stringify({ query: buildOwnershipQuery(field, rule), variables: { id: String(sourceId) } }),
        headers: { 'Content-Type': 'application/json', Authorization: bearer1 }
      });
      body = await res.json();
    } catch (e) {
      throw error(503, `Could not verify the negotiation source: ${e.message}`);
    }
    const row = body?.data?.[field]?.data;
    if (row && collectPrincipals(row.attributes, row.id, rule).has(String(callerId))) return;
  }
  throw error(403, 'Forbidden: Not a party to this negotiation source');
}

/**
 * Read a negotiation's bridge source. A missing row or an unbridged
 * negotiation comes back with no sourceType.
 *
 * @param {SendGuardContext} ctx
 * @param {unknown} id
 * @returns {Promise<{ sourceType?: string, sourceId?: string } | null>}
 */
async function readNegotiationSource(ctx, id) {
  const { bearer1, ep, fetch: injected } = ctx;
  const doFetch = injected || fetch;
  let body;
  try {
    const res = await doFetch(ep, {
      method: 'POST',
      body: JSON.stringify({
        query: `query NegotiationSource($id: ID!) { negotiation(id: $id) { data { attributes { sourceType sourceId } } } }`,
        variables: { id: String(id) }
      }),
      headers: { 'Content-Type': 'application/json', Authorization: bearer1 }
    });
    body = await res.json();
  } catch (e) {
    throw error(503, `Could not read the negotiation source: ${e.message}`);
  }
  return body?.data?.negotiation?.data?.attributes ?? null;
}

/**
 * Reading a discussion's issues and clauses, by the rule for adding one (`newNegotiationTerm`):
 * in a bridged discussion they are the terms of a main-app proposal, so only a party to its
 * source reads them; in any other, whoever may write there.
 *
 * On the service path the consensus site asks for the token itself (its DISCUSSION_SCOPED).
 * @param {SendGuardContext} ctx
 */
async function negotiationTermsRead(ctx) {
  const token = takeInviteToken(ctx);
  if (ctx.isSer) return;
  await requireTermsAccess(ctx, token);
}

/**
 * Reading the arguments under a position. The request names only the position, so the discussion
 * is read from the row; a `negotiationId` sent along is not believed.
 * @param {SendGuardContext} ctx
 */
async function argumentsRead(ctx) {
  const token = takeInviteToken(ctx);
  if (ctx.isSer) return;
  if (!ctx.variablesObject.positionId) throw error(400, 'Missing positionId');
  await requireRowDiscussion(ctx, 'position', ctx.variablesObject.positionId, token);
}

/**
 * A bridge lookup by `(sourceType, sourceId)`: only a party to the source
 * object may find its discussion or read its signed resolution.
 * @param {SendGuardContext} ctx
 */
async function bridgeSourceRead(ctx) {
  if (ctx.isSer) return;
  await requireBridgeSourceParty(ctx, ctx.variablesObject.sourceType, ctx.variablesObject.sourceId);
}

/**
 * A deal's pricing track decides who signs what changes it (PLAN_DEAL_PRICING_TRACKS P3):
 * a member who could write it through the deal passthroughs could drop the customer from
 * every signature on her own deal. It is written only on the server (`materializeWish`).
 * @param {SendGuardContext} ctx
 */
function noPricingTrackFromClient({ isSer, variablesObject }) {
  if (isSer) return;
  let data = variablesObject?.data;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      return;
    }
  }
  if (data && typeof data === 'object' && 'pricingTrack' in data) {
    throw error(403, 'Forbidden: A deal’s pricing track is set only by the server');
  }
}

/**
 * The crown's figures on /me: hours, who the member builds with, and what each
 * split earned them. `uid` comes from the client, so it is pinned to the caller.
 * @param {SendGuardContext} ctx
 */
function ownRegaliaOnly({ isSer, callerId, variablesObject }) {
  if (isSer) return;
  if (!callerId) throw error(401, 'Unauthorized: No caller id');
  if (String(variablesObject.uid) !== String(callerId)) {
    throw error(403, 'Forbidden: Can only read your own figures');
  }
}

/**
 * Rewriting a position or an argument is its author's alone. A vote (`support: true`) is
 * handled in +server.js before any guard, so whatever arrives here is an edit, and the service
 * path has none to make: a charter signer's identity is not proof enough to change a text.
 *
 * One exception: the seed positions of a bridged discussion get their place on the scale from
 * whichever party finishes the seeding (consensus1lev1 bridgeSeed.ts), so a party to the source
 * may move a position without touching its words.
 *
 * A row written before `stampAuthor` names nobody and so is nobody's to edit.
 * @param {'position' | 'argument'} field
 * @returns {(ctx: SendGuardContext) => Promise<void>}
 */
function authorOnlyEdit(field) {
  return async (ctx) => {
    const { isSer, callerId, keyValueObject, variablesObject, bearer1, ep, fetch: injected } = ctx;
    if (isSer && keyValueObject.support === true) return;
    if (isSer) throw error(403, `Forbidden: Service accounts cannot edit ${field}s directly`);
    if (!callerId) throw error(401, 'Unauthorized: No caller id');
    if (!variablesObject.id) throw error(400, `Missing id for a ${field} edit`);

    const bridge = field === 'position' ? ' negotiation { data { attributes { sourceType sourceId } } }' : '';
    let body;
    try {
      const res = await (injected || fetch)(ep, {
        method: 'POST',
        body: JSON.stringify({
          query: `query TextAuthor($id: ID!) { ${field}(id: $id) { data { attributes { authorExternalId${bridge} } } } }`,
          variables: { id: String(variablesObject.id) }
        }),
        headers: { 'Content-Type': 'application/json', Authorization: bearer1 }
      });
      body = await res.json();
    } catch (e) {
      throw error(503, `Could not verify the author of the ${field}`);
    }
    const row = body?.data?.[field]?.data?.attributes;
    if (row?.authorExternalId != null && String(row.authorExternalId) === String(callerId)) return;

    const source = row?.negotiation?.data?.attributes;
    const movesOnly = Object.keys(variablesObject).every((k) => k === 'id' || k === 'location');
    if (movesOnly && source?.sourceType && source?.sourceId) {
      await requireBridgeSourceParty(ctx, source.sourceType, source.sourceId);
      return;
    }
    throw error(403, `Forbidden: Not the author of this ${field}`);
  };
}

/**
 * Opening a discussion: in the caller's own name, and one that claims to be about a main-app
 * object only by a party to that object, since its card finds the discussion by the source.
 * @param {SendGuardContext} ctx
 */
async function openNegotiation(ctx) {
  const { isSer, callerId, variablesObject } = ctx;
  if (isSer) return;
  if (!callerId) throw error(401, 'Unauthorized: No caller id');
  for (const key of ['createdBy', 'ownerExternalId']) {
    if (variablesObject[key] != null) variablesObject[key] = String(callerId);
  }
  const { sourceType, sourceId } = variablesObject;
  if (sourceType != null || sourceId != null) await requireBridgeSourceParty(ctx, sourceType, sourceId);
}

/**
 * A new position starts with no votes: they are added one at a time, each by its voter.
 * @param {SendGuardContext} ctx
 */
async function newPosition(ctx) {
  for (const [key, none] of /** @type {[string, unknown][]} */ ([['votes', 0], ['voters', []]])) {
    if (ctx.variablesObject?.[key] != null) ctx.variablesObject[key] = none;
  }
  await privateNegotiationWrite(ctx);
}

/** @type {Record<string, (ctx: SendGuardContext) => void | Promise<void>>} */
const PRE_GUARDS = {
  '495myRegalia': ownRegaliaOnly,
  '496myEarningsBySplit': ownRegaliaOnly,
  '40CreateNegotiation': openNegotiation,
  '41CreatePosition': newPosition,
  '42UpdatePosition': authorOnlyEdit('position'),
  'UpdateArgument': authorOnlyEdit('argument'),
  '213updateSheirut': noPricingTrackFromClient,
  '87createSheirut': noPricingTrackFromClient,

  // Co-member lookup is self-only on the JWT path. The qid takes `uid` from the
  // client and returns that account's projects plus every co-member's username,
  // so an unpinned uid would let any logged-in user enumerate someone else's
  // collaborators — the exact exposure this qid exists to avoid. Service calls
  // legitimately read on another user's behalf and are left alone.
  '170getMyCoMembers': ({ isSer, callerId, variablesObject }) => {
    if (isSer) return;
    if (!callerId) throw error(401, 'Unauthorized: No caller id');
    if (String(variablesObject.uid) !== String(callerId)) {
      throw error(403, 'Forbidden: Can only read your own co-members');
    }
  },

  // A member's income history is their whole financial life on the site — every
  // payout, from which rikma, when. The qid takes `uid` from the client, so
  // without this an unpinned uid would hand any logged-in user someone else's
  // earnings. Same shape as the co-members guard above, same reason.
  '307myIncomeHistory': ({ isSer, callerId, variablesObject }) => {
    if (isSer) return;
    if (!callerId) throw error(401, 'Unauthorized: No caller id');
    if (String(variablesObject.uid) !== String(callerId)) {
      throw error(403, 'Forbidden: Can only read your own income history');
    }
  },

  // A member's personal resources include the `rikma`-scoped ones — what they
  // own and are willing to lend to partnerships, which they never published to
  // anyone. The qid takes `uid` from the client, so without this any logged-in
  // user could read another account's private inventory. (The public subset is
  // already served by 268getUserStorefront, which filters to offerScope
  // customers/both — that one stays open on purpose.)
  '308myResourcesViaUser': ({ isSer, callerId, variablesObject }) => {
    if (isSer) return;
    if (!callerId) throw error(401, 'Unauthorized: No caller id');
    if (String(variablesObject.uid) !== String(callerId)) {
      throw error(403, 'Forbidden: Can only read your own resources');
    }
  },

  // The same reasoning for the occupancy calendar, and one more: it names the
  // rikma or customer holding each resource and until when. Who rented your
  // projector is nobody else's business, so `uid` is pinned to the caller.
  '309myResourceOccupancy': ({ isSer, callerId, variablesObject }) => {
    if (isSer) return;
    if (!callerId) throw error(401, 'Unauthorized: No caller id');
    if (String(variablesObject.uid) !== String(callerId)) {
      throw error(403, 'Forbidden: Can only read your own resource calendar');
    }
  },

  // The same calendar from the booking ledger, with the member's own notes on dates they blocked.
  '501myResourceBookings': pinToCaller('uid', 'Forbidden: Can only read your own resource calendar'),

  // The places a member belongs to, for the consensus site's local map. Their
  // countries and their agreement signature are theirs alone, so `uid` is
  // pinned to the caller — and there is no service path to leave open.
  'ConsensusMyPlaces': ({ isSer, callerId, variablesObject }) => {
    if (isSer) throw error(403, 'Forbidden: ConsensusMyPlaces runs on the caller session only');
    if (!callerId) throw error(401, 'Unauthorized: No caller id');
    if (String(variablesObject.uid) !== String(callerId)) {
      throw error(403, 'Forbidden: Can only read your own places');
    }
  },

  // A member's missions in progress, with every timer and interval — what they
  // work on, in which rikma, and when. The qid takes `id` from the client; every
  // JWT caller (the timers store, the chat's timer editor, the internal bot)
  // asks for its own, and the bots that act for a member use the service path.
  '8getMissionsOnProgress': pinToCaller('id', 'Forbidden: Can only read your own missions in progress'),
  'myMissionClocks': pinToCaller('id', 'Forbidden: Can only read your own missions in progress'),

  // Every hour a member ever clocked, what each is worth and what they wrote about it.
  '37getUserTimers': pinToCaller('id', 'Forbidden: Can only read your own timers'),

  // Which rikmot a member belongs to. Every JWT caller (the moach index, the
  // internal bot's findUserProjects) asks for itself, so `uid` is pinned.
  '64getUserProjectList': pinToCaller('uid', 'Forbidden: Can only list your own rikmot'),

  // The sales center: products across the member's rikmot, their co-members and
  // open sale claims. Only ever read for the signed-in seller.
  'saleCenterUserProducts': pinToCaller('uid', 'Forbidden: Can only read your own sales center'),

  // The rikma's resource calendar names which member supplies each resource and
  // which customers the rikma has committed weeks to. That is partnership-
  // internal, so it is members-only — and membership has to be looked up,
  // because a project id alone proves nothing about the caller.
  '310projectResourceOccupancy': membersOnly(
    '310projectResourceOccupancy',
    'Forbidden: Only members can read the rikma’s resource calendar'
  ),

  // The rikma's shared library (docs/inprogress/PLAN_RIKMA_SHARED_INFO.md §5): contracts,
  // scans, internal links. Partnership-internal by definition, so members-only
  // on the same lookup as the calendar above.
  '325projectSpaceDocs': membersOnly(
    '325projectSpaceDocs',
    'Forbidden: Only members can read the rikma’s shared library'
  ),

  // The rikma's books: every sale and who holds the money, the open profit
  // splits with each member's haluka, finished missions with their private
  // notes (hearotMeyuchadot), received resources and stipend payments. The
  // moach pages that read it are members-only (the layout 403s), but the qid
  // took any pid from any logged-in user, so the page gate protected nothing.
  'getProjectFinancials': membersOnly(
    'getProjectFinancials',
    'Forbidden: Only members can read the rikma’s financials'
  ),

  // Where the work an Ivory Tower branch led to stands (open / approved / taken).
  // The rikma's own pendms and open missions, so members only, like the books.
  'ivoryWorkStatus': membersOnly(
    'ivoryWorkStatus',
    'Forbidden: Only members can read where the rikma’s work stands'
  ),

  // One member's contribution total — the numerator of the stipend card's "my
  // share". Read by members voting on a stipend; nobody else's business.
  'getMemberValueTotal': membersOnly(
    'getMemberValueTotal',
    'Forbidden: Only members can read a member’s share'
  ),

  // The other moach reads that carry the same books: missions with their rates,
  // totals and private notes (getProjectMissions, the chains and processes
  // pages), and the process lifecycle, which also pulls sales and open splits.
  // Every caller is a moach page or a service call. getProjectValueSummary is
  // deliberately NOT here: it is aggregates only, and the lev suggestion cards
  // show it to the non-member a mission is suggested to (the equity preview).
  'getProjectMissions': membersOnly(
    'getProjectMissions',
    'Forbidden: Only members can read the rikma’s missions'
  ),
  'processLifecycleData': membersOnly(
    'processLifecycleData',
    'Forbidden: Only members can read the rikma’s processes'
  ),
  'chainDetailProjectData': membersOnly(
    'chainDetailProjectData',
    'Forbidden: Only members can read the rikma’s chains'
  ),
  '306moachChainsExtra': membersOnly(
    '306moachChainsExtra',
    'Forbidden: Only members can read the rikma’s chains',
    'id'
  ),
  '102projectProcessesQuery': membersOnly(
    '102projectProcessesQuery',
    'Forbidden: Only members can read the rikma’s processes',
    'projectId'
  ),

  // The moach base: the private description (`descripFor`), members' emails,
  // the acts. Every caller today is a server load or action on the service
  // path; a browser JWT call from a non-member must not read it either.
  'getProjectBaseInfo': membersOnly(
    'getProjectBaseInfo',
    'Forbidden: Only members can read the rikma’s internal details'
  ),
  'getProjectBaseInfoWithAuth': membersOnly(
    'getProjectBaseInfoWithAuth',
    'Forbidden: Only members can read the rikma’s internal details'
  ),

  // UpdateClause ownership — every edit is the clause author's, on both paths:
  //   • body/issueId: registered (JWT) owner only — block the service path.
  //   • service path (stanceValue/confirmedByAuthor): matched via
  //     __identity.externalId.
  //   • JWT path: matched via the verified caller (locals.uid), which is what
  //     authorIdentity.js stamps into authorExternalId on create. A clause
  //     written before that stamp has no author and so is nobody's to edit.
  'UpdateClause': async ({ isSer, keyValueObject, variablesObject, identity, callerId, bearer1, ep, fetch: injected }) => {
    if (isSer && (keyValueObject.body != null || keyValueObject.issueId != null)) {
      throw error(403, 'Forbidden: Service accounts cannot edit clause body or issueId');
    }
    const clauseId = variablesObject.id;
    if (!clauseId) throw error(400, 'Missing id for UpdateClause');
    let ownerExternalId;
    if (isSer) {
      ownerExternalId = identity?.externalId;
      if (!ownerExternalId) throw error(403, 'Forbidden: Missing __identity.externalId for UpdateClause');
    } else {
      ownerExternalId = callerId;
      if (!ownerExternalId) throw error(401, 'Unauthorized: No caller id');
    }

    const doFetch = injected || fetch;
    let fetchData;
    try {
      const fetchRes = await doFetch(ep, {
        method: 'POST',
        body: JSON.stringify({
          // `clauseId` is client data: interpolated into the document, a quote
          // in it would close the argument and the rest would parse as query.
          query: `query ClauseAuthor($id: ID!) { clause(id: $id) { data { attributes { authorExternalId } } } }`,
          variables: { id: clauseId }
        }),
        headers: { 'Content-Type': 'application/json', Authorization: bearer1 }
      });
      fetchData = await fetchRes.json();
    } catch (e) {
      throw error(500, `Failed to fetch clause for ownership check: ${e.message}`);
    }
    const clauseAuthor = fetchData.data?.clause?.data?.attributes?.authorExternalId;
    if (clauseAuthor == null || String(clauseAuthor) !== String(ownerExternalId)) {
      throw error(403, 'Forbidden: Not the clause author');
    }
  },

  // Consensus bridge (consensus1lev1 docs/main-repo-bridge-spec.md and
  // main-repo-return-spec.md). Called from the consensus repo on the caller's
  // own JWT, so membership is checked here, against the source object.
  'GetNegotiationBySource': bridgeSourceRead,
  'GetNegotiationResolutionBySource': bridgeSourceRead,

  // The terms of a bridged discussion (issues and clauses) follow the same
  // membership. UpdateClause keeps its author check below.
  'ListIssues': negotiationTermsRead,
  'ListClauses': negotiationTermsRead,
  'ListArguments': argumentsRead,
  'CreateIssue': newNegotiationTerm,
  'CreateClause': newNegotiationTerm,
  'CreateArgument': newArgument,

  // Signing the bridge decision. The negotiation's own source decides who may
  // sign — never the client's `resolution` blob, which must name that same
  // source, since the source card reads it back by (sourceType, sourceId).
  '43SetNegotiationResolution': async (ctx) => {
    if (ctx.isSer) return;
    const { variablesObject } = ctx;
    const id = variablesObject.id;
    if (!id) throw error(400, 'Missing id for 43SetNegotiationResolution');

    const source = await readNegotiationSource(ctx, id);
    if (!source?.sourceType || !source?.sourceId) {
      throw error(403, 'Forbidden: Only a bridged negotiation carries a resolution');
    }

    let resolution = variablesObject.resolution;
    if (typeof resolution === 'string') {
      try {
        resolution = JSON.parse(resolution);
      } catch {
        throw error(400, 'Malformed resolution');
      }
    }
    if (
      resolution != null &&
      (String(resolution.sourceType) !== String(source.sourceType) ||
        String(resolution.sourceId) !== String(source.sourceId))
    ) {
      throw error(400, 'Resolution does not match the negotiation source');
    }

    await requireBridgeSourceParty(ctx, source.sourceType, source.sourceId);
  }
};

/**
 * Whether the caller already takes part in a negotiation: its creator or
 * owner, a listed participant, or the author of a position.
 *
 * A vote does not count: votes cast before `guardVote` were open to anyone who
 * knew a position's number. A first position, the one way in, is guarded by
 * `privateNegotiationWrite` below.
 *
 * @param {any} attributes  the negotiation's attributes
 * @param {{ callerId?: string }} caller  the verified caller id (locals.uid)
 */
export function isNegotiationParticipant(attributes, { callerId }) {
  if (!attributes || callerId == null || callerId === '') return false;
  const id = String(callerId);
  /** @param {unknown} v */
  const isMe = (v) => v != null && String(v) === id;

  if (isMe(attributes.creator?.data?.id) || isMe(attributes.ownerExternalId)) return true;
  for (const p of attributes.participants?.data ?? []) if (isMe(p?.id)) return true;
  for (const pos of attributes.positions?.data ?? []) {
    const a = pos?.attributes ?? {};
    if (isMe(a.author?.data?.id) || isMe(a.authorExternalId)) return true;
  }
  return false;
}

/**
 * Read what the private-discussion rules need about one negotiation.
 * @param {SendGuardContext} ctx
 * @param {unknown} id
 */
async function readNegotiationAccess(ctx, id) {
  const { bearer1, ep, fetch: injected } = ctx;
  const doFetch = injected || fetch;
  let body;
  try {
    const res = await doFetch(ep, {
      method: 'POST',
      body: JSON.stringify({
        query: `query NegotiationAccess($id: ID!) { negotiation(id: $id) { data { attributes {
          visibility shareToken sourceType sourceId ownerExternalId
          creator { data { id } }
          participants { data { id } }
          positions { data { attributes { authorExternalId author { data { id } } } } }
        } } } }`,
        variables: { id: String(id) }
      }),
      headers: { 'Content-Type': 'application/json', Authorization: bearer1 }
    });
    body = await res.json();
  } catch (e) {
    throw error(503, `Could not read the negotiation: ${e.message}`);
  }
  return body?.data?.negotiation?.data?.attributes ?? null;
}

/**
 * The invite token sent along (`inviteToken`, from the consensus site when the page was
 * opened from the link). Taken off the variables: it is a check only and never reaches Strapi.
 * @param {SendGuardContext} ctx
 */
function takeInviteToken(ctx) {
  const token = ctx.variablesObject?.inviteToken ?? ctx.keyValueObject?.inviteToken;
  if (ctx.variablesObject) delete ctx.variablesObject.inviteToken;
  return token;
}

/** @param {any} n @param {unknown} token */
const holdsInvite = (n, token) => Boolean(token && n.shareToken && String(token) === String(n.shareToken));

/**
 * Throw unless the caller may read or write in this discussion. Numbers are sequential, so knowing one
 * proves nothing: a private discussion takes its invite token, someone already in it, or a party
 * to its bridge source. One that cannot be read is refused, not waved through.
 * @param {SendGuardContext} ctx
 * @param {any} n  what `readNegotiationAccess` returned
 * @param {unknown} token
 */
async function requireNegotiationWriter(ctx, n, token) {
  if (!n) throw error(403, 'Forbidden: No such discussion');
  if (n.visibility !== 'private') return;
  if (holdsInvite(n, token)) return;
  if (isNegotiationParticipant(n, ctx)) return;
  if (n.sourceType && n.sourceId) {
    await requireBridgeSourceParty(ctx, n.sourceType, n.sourceId);
    return;
  }
  throw error(403, 'Forbidden: A private discussion is joined through its invite link');
}

/**
 * Posting a position is how someone joins a discussion, and joining is what
 * opens a private one by its number (see the 39GetNegotiation filter).
 *
 * The service path is left as it was: guests and charter signers cannot read
 * a private discussion by number at all, so posting gives them nothing.
 * @param {SendGuardContext} ctx
 */
async function privateNegotiationWrite(ctx) {
  const token = takeInviteToken(ctx);
  if (ctx.isSer) return;

  const id = ctx.variablesObject?.negotiationId;
  if (!id) throw error(400, 'Missing negotiationId');
  await requireNegotiationWriter(ctx, await readNegotiationAccess(ctx, id), token);
}

/** Where a row of a discussion says it belongs. An argument is shown under its position. */
const DISCUSSION_LINKS = {
  position: 'negotiation { data { id } }',
  issue: 'negotiation { data { id } }',
  argument: 'negotiation { data { id } } position { data { attributes { negotiation { data { id } } } } }'
};

/**
 * The numbers of the discussions a row belongs to: one, unless an argument was once filed under
 * one discussion and a position of another.
 * @param {SendGuardContext} ctx
 * @param {keyof typeof DISCUSSION_LINKS} field
 * @param {unknown} id
 * @returns {Promise<string[]>}
 */
async function discussionsOf(ctx, field, id) {
  const { bearer1, ep, fetch: injected } = ctx;
  let body;
  try {
    const res = await (injected || fetch)(ep, {
      method: 'POST',
      body: JSON.stringify({
        query: `query DiscussionOf($id: ID!) { ${field}(id: $id) { data { attributes { ${DISCUSSION_LINKS[field]} } } } }`,
        variables: { id: String(id) }
      }),
      headers: { 'Content-Type': 'application/json', Authorization: bearer1 }
    });
    body = await res.json();
  } catch (e) {
    throw error(503, `Could not read the discussion of the ${field}`);
  }
  const row = body?.data?.[field]?.data?.attributes;
  const ids = [row?.negotiation?.data?.id, row?.position?.data?.attributes?.negotiation?.data?.id];
  return [...new Set(ids.filter((v) => v != null).map(String))];
}

/**
 * The position (and issue) a new row hangs on must be of the discussion it names, or being let
 * into one discussion would open every other.
 * @param {SendGuardContext} ctx
 */
async function requireSameDiscussion(ctx) {
  const { negotiationId, positionId, issueId } = ctx.variablesObject;
  /** @type {['position' | 'issue', unknown][]} */
  const named = [['position', positionId], ['issue', issueId]];
  for (const [field, id] of named) {
    if (id == null) continue;
    const of = await discussionsOf(ctx, field, id);
    if (of.length !== 1 || of[0] !== String(negotiationId)) {
      throw error(403, `Forbidden: The ${field} is not part of this discussion`);
    }
  }
}

/**
 * A new argument, by the same rule as a new position.
 * @param {SendGuardContext} ctx
 */
async function newArgument(ctx) {
  await privateNegotiationWrite(ctx);
  if (!ctx.isSer) await requireSameDiscussion(ctx);
}

/**
 * Throw unless the caller may see and add the issues and clauses of the discussion named.
 * @param {SendGuardContext} ctx
 * @param {unknown} token
 */
async function requireTermsAccess(ctx, token) {
  const id = ctx.variablesObject.negotiationId;
  if (!id) throw error(400, 'Missing negotiationId');
  const n = await readNegotiationAccess(ctx, id);
  if (n?.sourceType && n?.sourceId) await requireBridgeSourceParty(ctx, n.sourceType, n.sourceId);
  else await requireNegotiationWriter(ctx, n, token);
}

/**
 * A new issue or clause. In a bridged discussion these are the terms of a main-app proposal, so
 * there the invite link is not enough: only a party to the source adds them.
 * @param {SendGuardContext} ctx
 */
async function newNegotiationTerm(ctx) {
  const token = takeInviteToken(ctx);
  if (ctx.isSer) return;

  await requireTermsAccess(ctx, token);
  await requireSameDiscussion(ctx);
}

/**
 * Throw unless a visitor without an account (guest or agreement signer) may act in this
 * discussion. Their identity is a cookie the consensus site cannot verify, so it proves no
 * membership: a private or bridged discussion takes its invite token and nothing else.
 * @param {any} n  what `readNegotiationAccess` returned
 * @param {unknown} token
 */
function requireInvite(n, token) {
  if (!n) throw error(403, 'Forbidden: No such discussion');
  if (n.visibility !== 'private' && !n.sourceType) return;
  if (!holdsInvite(n, token)) throw error(403, 'Forbidden: This discussion is joined through its invite link');
}

/**
 * Throw unless the caller may act in every discussion a row belongs to, read from the row itself.
 * @param {SendGuardContext} ctx
 * @param {'position' | 'argument'} field
 * @param {unknown} id
 * @param {unknown} token
 */
async function requireRowDiscussion(ctx, field, id, token) {
  const of = await discussionsOf(ctx, field, id);
  if (of.length === 0) throw error(403, `Forbidden: No such ${field} in a discussion`);
  for (const discussion of of) {
    const n = await readNegotiationAccess(ctx, discussion);
    if (ctx.isSer) requireInvite(n, token);
    else await requireNegotiationWriter(ctx, n, token);
  }
}

/**
 * A vote (`support: true`), which +server.js writes itself before any other guard. It names only
 * the position or argument, so the discussion is read from the row, never from the request. The
 * consensus site cannot tell it either, so an agreement signer's vote is checked here too.
 * @param {SendGuardContext} ctx
 * @param {'position' | 'argument'} field
 */
export async function guardVote(ctx, field) {
  const token = takeInviteToken(ctx);
  await requireRowDiscussion(ctx, field, ctx.variablesObject.id, token);
}

/**
 * @typedef {Object} SendFilterContext
 * @property {string} queId
 * @property {boolean} isSer
 * @property {any} newd                the downstream response
 * @property {string} [callerId]       the verified caller (locals.uid)
 * @property {string} [bearer1]        Authorization header value, for follow-up reads
 * @property {string} [ep]             Strapi GraphQL endpoint
 * @property {typeof globalThis.fetch} [fetch]  injectable for tests
 */

/** @type {Record<string, (ctx: SendFilterContext) => any | Promise<any>>} */
const POST_FILTERS = {
  // A private discussion is read by its number only by the people in it.
  // Numbers are sequential, so without this anyone could walk them and read
  // every private discussion, with its invite token and participants' emails.
  // Everyone else gets "not found", and joins through the invite link
  // (GetNegotiationByToken), which this filter does not touch.
  '39GetNegotiation': async (ctx) => {
    const attrs = ctx.newd?.data?.negotiation?.data?.attributes;
    if (attrs?.visibility !== 'private') return undefined;
    const hidden = { negotiation: { data: null } };

    // Service path (consensus guests and charter signers): unchanged, §5
    // bridge spec. Their identity comes from cookies the consensus site cannot
    // verify, so it cannot prove membership; they use the invite link.
    if (ctx.isSer) return hidden;

    // JWT path: Strapi returns any negotiation to any logged-in user, so the
    // membership check has to happen here.
    if (isNegotiationParticipant(attrs, ctx)) return undefined;

    // A bridged discussion (a pending proposal's negotiation card) is also
    // open to every party to its source object before they take part, by the
    // same rule as its issues and clauses.
    if (attrs.sourceType && attrs.sourceId) {
      try {
        await requireBridgeSourceParty(/** @type {any} */ (ctx), attrs.sourceType, attrs.sourceId);
        return undefined;
      } catch {
        return hidden;
      }
    }
    return hidden;
  }
};

/**
 * Run the pre-execution guard registered for this qid, if any.
 * Throws a SvelteKit error() to block; resolves silently to allow.
 * @param {SendGuardContext} ctx
 */
export async function runSendGuards(ctx) {
  const guard = PRE_GUARDS[ctx.queId];
  if (guard) await guard(ctx);

  // Generic entity-level guards. Ownership runs first: "is this row any of your
  // business" is the cheaper and more fundamental question, and the vote check
  // reads the same row assuming it has already been answered.
  if (!ctx.query) return;
  const { targets, componentLists } = writeShape(ctx.queId, ctx.query);
  if (targets.length === 0) return;

  await enforceOwnership({ ...ctx, targets });
  await enforceVoteIntegrity({ ...ctx, targets, componentLists });
}

/**
 * Apply the post-execution response filter for this qid, if any.
 * @param {SendFilterContext} ctx
 * @returns {Promise<any>} replacement `data` object, or undefined to leave unchanged.
 */
export async function filterSendResponse(ctx) {
  const filter = POST_FILTERS[ctx.queId];
  return filter ? await filter(ctx) : undefined;
}
