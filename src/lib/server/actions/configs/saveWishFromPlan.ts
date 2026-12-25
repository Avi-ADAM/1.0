/**
 * A living wish was edited in its plan: write its rows to the wish
 * (docs/inprogress/PLAN_LIVING_WISH.md §3.2). Which rows, and where each stands, was
 * decided by `$lib/server/wishPlan/store`, which holds the plan's turn while this runs.
 *
 * A row that was there comes with its id, so what points at it by id (a need published
 * to the community, a volunteer's offer) keeps pointing at it. Server only.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { signaturesFollow } from '$lib/server/wish/payers.js';
import { heldRows, planMark, rowKey } from '$lib/wishPlan/link.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

const idOf = (r: any) => (r?.id != null ? { id: String(r.id) } : {});
const amount = (v: unknown) => (typeof v === 'number' ? v : null);
const importance = (r: any) => (r?.importance === 'must' ? 'must' : 'nice');

/** Names of the rows people are looked for. */
function openNames(missions: any[], resources: any[], aiMeta: unknown): string[] {
  const held = heldRows(aiMeta);
  return [
    ...(missions ?? []).filter((_: any, i: number) => !held.has(rowKey('mission', i))),
    ...(resources ?? []).filter((_: any, i: number) => !held.has(rowKey('resource', i)))
  ].map((r) => String(r?.name ?? '').trim());
}

const handler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const p = params as { ratsonId: string; extracted_missions: any[]; extracted_resources: any[]; plan: unknown; by?: string };
  const plan = planMark({ plan: p.plan });
  if (!plan) throw new Error('A plan is required');

  const res = await strapi.execute('105queryRatsonWithProposals', { id: String(p.ratsonId) }, context.jwt, context.fetch);
  const attrs = res?.data?.ratson?.data?.attributes;
  const owners = attrs?.users_permissions_users?.data ?? [];
  if (!attrs || !owners.some((o: any) => String(o.id) === String(context.userId))) throw new Error('Only the wish owner may edit its breakdown');

  const aiMeta = { ...(attrs.ai_meta && typeof attrs.ai_meta === 'object' ? attrs.ai_meta : {}), plan };
  const extracted_missions = (p.extracted_missions ?? []).map((m) => ({
    ...idOf(m),
    name: String(m.name ?? '').trim(),
    hoursEst: amount(m.hoursEst),
    importance: importance(m),
    notes: m.notes || ''
  }));
  const extracted_resources = (p.extracted_resources ?? []).map((r) => ({
    ...idOf(r),
    name: String(r.name ?? '').trim(),
    kindOf: r.kindOf || null,
    quantityEst: amount(r.quantityEst),
    importance: importance(r),
    notes: r.notes || ''
  }));
  const saved = await strapi.execute('100updateRatson', { id: String(p.ratsonId), extracted_missions, extracted_resources, ai_meta: aiMeta }, context.jwt, context.fetch);
  if (!saved?.data?.updateRatson?.data?.id) throw new Error('Could not save the wish');
  await signaturesFollow(strapi, context, String(p.ratsonId), attrs, { ...attrs, extracted_missions, extracted_resources, ai_meta: aiMeta }, p.by === 'editor' ? 'editor' : 'owner');

  const before = new Set(openNames(attrs.extracted_missions, attrs.extracted_resources, attrs.ai_meta));
  return {
    ratsonId: String(p.ratsonId),
    status: String(attrs.status_ratson ?? ''),
    /** Rows someone is now needed for that nobody was looked for before. */
    opened: openNames(extracted_missions, extracted_resources, aiMeta).filter((n) => n && !before.has(n)).length
  };
};

export const saveWishFromPlanConfig: ActionConfig = {
  key: 'saveWishFromPlan',
  description: "Write a living wish's rows from its plan to the wish (server only)",
  graphqlOperation: handler,
  paramSchema: {
    ratsonId: { type: 'string', required: true },
    extracted_missions: { type: 'array', required: true },
    extracted_resources: { type: 'array', required: true },
    plan: { type: 'object', required: true, description: 'ai_meta.plan: the session, and the places nobody is looked for' },
    by: { type: 'string', required: false, description: 'editor = the change was made by someone the owner chose, not by the owner' }
  },
  access: ['serviceAdmin'],
  authRules: [{ type: 'jwt' }],
  updateStrategy: { type: 'none' },
  realtime: { scopes: (p) => scopeList([scope('wish', p.ratsonId)]) }
};
