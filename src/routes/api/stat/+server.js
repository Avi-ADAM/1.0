import { json, error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';

import { STRAPI_GRAPHQL as EP } from '$lib/server/strapiUrl.js';

function normalizeToken(value) {
  return String(value ?? '').replace(/\s+/g, '').replace(/^ADMINMONTHER=/, '');
}

// Discovery counts use the same filters as 279demandCounts / the map qids, so
// the homepage numbers match what the discovery pages actually list.
const QUERY = `query GetSiteStats {
  projects { meta { pagination { total } } }
  chezins  { meta { pagination { total } } }
  usersPermissionsUsers { meta { pagination { total } } }
  openMissions(filters: { archived: { eq: false } }, pagination: { limit: 1 }) {
    meta { pagination { total } }
  }
  openMashaabims(filters: { archived: { eq: false } }, pagination: { limit: 1 }) {
    meta { pagination { total } }
  }
  matanots(filters: { archived: { ne: true } }, pagination: { limit: 1 }) {
    meta { pagination { total } }
  }
}`;

// What the homepage counts as a manager: agreements, not audience
// (docs/inprogress/PLAN_HOMEPAGE_AS_MANAGER.md, move 9). Row counts only - closed
// decisions (`archived` on a decision means its vote closed), finished
// missions, and profit splits both sides confirmed. Asked separately and on
// its own failure path, so a schema change here can never cost the pages that
// only read the counts above.
const AGREEMENTS_QUERY = `query GetAgreementStats {
  decisions(filters: { archived: { eq: true } }, pagination: { limit: 1 }) {
    meta { pagination { total } }
  }
  finnishedMissions(pagination: { limit: 1 }) {
    meta { pagination { total } }
  }
  halukas(filters: { confirmed: { eq: true } }, pagination: { limit: 1 }) {
    meta { pagination { total } }
  }
}`;

/**
 * @param {string} token
 * @returns {Promise<{ decisions: number, finishedMissions: number, splits: number }>}
 */
async function agreementCounts(token) {
  const none = { decisions: 0, finishedMissions: 0, splits: 0 };
  try {
    const res = await fetch(EP, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + token
      },
      body: JSON.stringify({ query: AGREEMENTS_QUERY })
    });
    const body = await res.json();
    if (!body?.data) return none;
    return {
      decisions: body.data.decisions?.meta?.pagination?.total ?? 0,
      finishedMissions: body.data.finnishedMissions?.meta?.pagination?.total ?? 0,
      splits: body.data.halukas?.meta?.pagination?.total ?? 0
    };
  } catch {
    return none;
  }
}

// "Members" on the homepage counts signatures of the worldwide agreement, and
// until the personal declaration every account began with one. An account now
// opens with the declaration alone, so the new ones are added here: accounts
// with no signature of their own, from the day this replaced the old step.
// Older accounts without one were never counted, and counting them now would
// make the number jump. On its own failure path, like the counts above.
const DECLARATION_SINCE = '2026-12-25T00:00:00.000Z';
const DECLARED_QUERY = `query GetDeclaredStats($since: DateTime) {
  usersPermissionsUsers(
    filters: { chezin: { id: { null: true } }, createdAt: { gte: $since } }
    pagination: { limit: 1 }
  ) { meta { pagination { total } } }
}`;

/** @param {string} token */
async function declaredCount(token) {
  try {
    const res = await fetch(EP, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + token
      },
      body: JSON.stringify({ query: DECLARED_QUERY, variables: { since: DECLARATION_SINCE } })
    });
    const total = (await res.json())?.data?.usersPermissionsUsers?.meta?.pagination?.total;
    return Number.isFinite(total) ? total : 0;
  } catch {
    return 0;
  }
}

export async function GET() {
  const token = normalizeToken(env.ADMINMONTHER);
  if (!token) throw error(500, 'Server misconfiguration: ADMINMONTHER not set');

  const agreements = agreementCounts(token);
  const declared = declaredCount(token);

  let res;
  try {
    res = await fetch(EP, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + token
      },
      body: JSON.stringify({ query: QUERY })
    });
  } catch (e) {
    throw error(502, 'Cannot reach Strapi');
  }

  const body = await res.json();
  if (!body.data) throw error(502, 'Bad response from Strapi');

  return json({
    projects: body.data.projects?.meta?.pagination?.total ?? 0,
    members:  (body.data.chezins?.meta?.pagination?.total ?? 0) + (await declared),
    users:    body.data.usersPermissionsUsers?.meta?.pagination?.total ?? 0,
    openMissions:  body.data.openMissions?.meta?.pagination?.total ?? 0,
    openResources: body.data.openMashaabims?.meta?.pagination?.total ?? 0,
    products:      body.data.matanots?.meta?.pagination?.total ?? 0,
    ...(await agreements)
  });
}
