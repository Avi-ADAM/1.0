/**
 * The member's own opportunity box (docs/inprogress/PLAN_DISCOVERY_NETWORK.md
 * stage 2): bring one in by pasting, list it, move an item, and say what they
 * seek so their agent knows what to look for.
 *
 * Every action works on `context.userId` only — the session's member, never a
 * user named by the client. The rules live in src/lib/server/opportunities/
 * (the same door the MCP tools and POST /api/v1/opportunities use); these
 * configs are the site's way in.
 *
 * Before the 1.0b collections are deployed each answers `{ ready: false }`
 * instead of failing, so the page can say "not available yet".
 */
import type { ActionConfig } from '../types.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { ingestOpportunities, listOpportunities, BATCH_MAX } from '$lib/server/opportunities/ingest';
import {
  setOpportunityStatus,
  setOpportunityFeedback,
  getDiscoveryPrefs,
  saveDiscoveryPrefs,
  MEMBER_STATUSES,
  FEEDBACK
} from '$lib/server/opportunities/manage';
import { loadFitProfile } from '$lib/server/opportunities/fit';
import { ensureReasons, reasonsEnabled } from '$lib/server/opportunities/reason';
import { reasonModel } from '$lib/server/opportunities/reasonModel';
import { env } from '$env/dynamic/private';
import { strapiExec } from '$lib/server/opportunities/strapi';

const own = {
  scopes: (_p: any, _r: any, ctx: any) => scopeList([scope('user', ctx.userId)]),
  audience: 'self' as const
};
const jwt = [{ type: 'jwt' as const, errorMessage: 'Must be signed in' }];

export const submitOpportunitiesConfig: ActionConfig = {
  key: 'submitOpportunities',
  description: 'Bring opportunities into the member\'s own private box (pasted on the site)',
  graphqlOperation: async (params, context) => {
    const r = await ingestOpportunities(String(context.userId), params.items, { source: 'paste' }, strapiExec(context.fetch));
    if (r.ok === false) {
      if (r.code === 'NOT_READY') return { success: true, data: { ready: false } };
      throw new Error(r.message);
    }
    return { success: true, data: { ready: true, results: r.results, created: r.created, remainingToday: r.remainingToday } };
  },
  paramSchema: {
    items: {
      type: 'array',
      required: true,
      validate: (v) => Array.isArray(v) && v.length >= 1 && v.length <= BATCH_MAX,
      description: `1–${BATCH_MAX} items: { title?, excerpt?, url? }`
    }
  },
  authRules: jwt,
  updateStrategy: { type: 'none' },
  realtime: own
};

export const listMyOpportunitiesConfig: ActionConfig = {
  key: 'listMyOpportunities',
  description: 'The member\'s own opportunity box, newest first',
  graphqlOperation: async (params, context) => {
    const exec = strapiExec(context.fetch);
    const r = await listOpportunities(String(context.userId), Number(params.limit ?? 50), exec);
    if (r.ok === false) return { success: true, data: { ready: false, rows: [] } };
    let rows = r.rows;
    // A sentence on why, for the top few — only when switched on (reason.ts).
    const generate = reasonsEnabled(env) ? reasonModel(env.GEMINI_API_KEY) : null;
    if (generate && rows.some((x) => (x.fitScore ?? 0) > 0)) {
      const profile = await loadFitProfile(String(context.userId), exec);
      if (profile) rows = await ensureReasons(rows, profile, String(context.lang || 'he'), exec, generate);
    }
    return { success: true, data: { ready: true, rows } };
  },
  paramSchema: { limit: { type: 'number', required: false } },
  authRules: jwt,
  updateStrategy: { type: 'none' }
};

export const setOpportunityStatusConfig: ActionConfig = {
  key: 'setOpportunityStatus',
  description: 'Move one of the member\'s own opportunities: new, saved, acting, put aside',
  graphqlOperation: async (params, context) => {
    const r = await setOpportunityStatus(String(context.userId), String(params.opportunityId), String(params.status), strapiExec(context.fetch));
    if (r.ok === false) {
      if (r.code === 'NOT_READY') return { success: true, data: { ready: false } };
      throw new Error(r.message);
    }
    return { success: true, data: { ready: true, id: r.id, status: r.status } };
  },
  paramSchema: {
    opportunityId: { type: 'string', required: true },
    status: {
      type: 'string',
      required: true,
      validate: (v) => (MEMBER_STATUSES as readonly string[]).includes(v),
      description: MEMBER_STATUSES.join(' | ')
    }
  },
  authRules: jwt,
  updateStrategy: { type: 'none' },
  realtime: own
};

export const setOpportunityFeedbackConfig: ActionConfig = {
  key: 'setOpportunityFeedback',
  description: 'The member\'s own "fits me / doesn\'t fit" on one of their opportunities',
  graphqlOperation: async (params, context) => {
    const fb = params.feedback == null || params.feedback === '' ? null : String(params.feedback);
    const r = await setOpportunityFeedback(String(context.userId), String(params.opportunityId), fb, strapiExec(context.fetch));
    if (r.ok === false) {
      if (r.code === 'NOT_READY') return { success: true, data: { ready: false } };
      throw new Error(r.message);
    }
    return { success: true, data: { ready: true, id: r.id, feedback: r.feedback } };
  },
  paramSchema: {
    opportunityId: { type: 'string', required: true },
    feedback: {
      type: 'string',
      required: false,
      validate: (v) => v == null || v === '' || (FEEDBACK as readonly string[]).includes(v),
      description: `${FEEDBACK.join(' | ')} | empty to take it back`
    }
  },
  authRules: jwt,
  updateStrategy: { type: 'none' },
  realtime: own
};

export const getDiscoveryPrefsConfig: ActionConfig = {
  key: 'getDiscoveryPrefs',
  description: 'What the member seeks and offers, as their agent reads it',
  graphqlOperation: async (_params, context) => {
    const r = await getDiscoveryPrefs(String(context.userId), strapiExec(context.fetch));
    if (r.ok === false) return { success: true, data: { ready: false, prefs: null } };
    return { success: true, data: { ready: true, prefs: r.prefs } };
  },
  paramSchema: {},
  authRules: jwt,
  updateStrategy: { type: 'none' }
};

export const saveDiscoveryPrefsConfig: ActionConfig = {
  key: 'saveDiscoveryPrefs',
  description: 'Save what the member seeks and offers',
  graphqlOperation: async (params, context) => {
    const r = await saveDiscoveryPrefs(String(context.userId), params.prefs ?? {}, strapiExec(context.fetch));
    if (r.ok === false) {
      if (r.code === 'NOT_READY') return { success: true, data: { ready: false } };
      throw new Error(r.message);
    }
    return { success: true, data: { ready: true, prefs: r.prefs } };
  },
  paramSchema: { prefs: { type: 'object', required: true } },
  authRules: jwt,
  updateStrategy: { type: 'none' },
  realtime: own
};

export const opportunityActionConfigs: ActionConfig[] = [
  submitOpportunitiesConfig,
  listMyOpportunitiesConfig,
  setOpportunityStatusConfig,
  setOpportunityFeedbackConfig,
  getDiscoveryPrefsConfig,
  saveDiscoveryPrefsConfig
];
