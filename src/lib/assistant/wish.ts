/**
 * A wish's breakdown as a living list (docs/done/PLAN_AI_SIGNUP_CONCIERGE.md §7):
 * the missions and resources the concierge extracted, refined in words — in
 * the site's panel or through the person's agent.
 *
 * The one rule that shapes everything here: a proposal points at its row by
 * POSITION (`covered_missions.extracted_mission_idx`). So a row a supplier
 * already answered is locked (`committed` — changing it is a conversation with
 * them, on the site), and no row may be removed or reordered in a way that
 * moves a row someone answered. New rows go at the end.
 *
 * A list with a plan (docs/inprogress/PLAN_LIVING_WISH.md §3.2) holds more than its
 * wish: the rows of a way not chosen stay behind. Rows someone already does go too.
 *
 * Pure; the writes are updateRatsonDraft / updateRatsonExtraction / saveWishFromPlan.
 */

import { outsideWay } from '../wishPlan/view.js';
import type { AssistantItem, AssistantState, WishGroup } from './types.js';

export type Row = { id?: string | number; name?: string; importance?: string; hoursEst?: number | null; quantityEst?: number | null; kindOf?: string | null; notes?: string };

/**
 * Which rows (by list and position) a live proposal already covers. A proposal names
 * its row by position or by the row's own id (a volunteer's does), so the saved rows
 * are needed to place the second kind.
 */
export function committedRows(
  proposals: any[],
  saved: { extracted_missions?: Row[]; extracted_resources?: Row[] } = {}
): { missions: Map<number, { accepted?: boolean }>; resources: Map<number, { accepted?: boolean }> } {
  const out = { missions: new Map<number, { accepted?: boolean }>(), resources: new Map<number, { accepted?: boolean }>() };
  const add = (to: Map<number, { accepted?: boolean }>, rows: Row[] | undefined, key: unknown, accepted: boolean) => {
    if (key == null || key === '') return;
    const byId = (rows ?? []).findIndex((r) => r?.id != null && String(r.id) === String(key));
    const i = byId >= 0 ? byId : Number(key);
    if (Number.isInteger(i)) to.set(i, accepted || to.get(i)?.accepted ? { accepted: true } : {});
  };
  for (const p of proposals ?? []) {
    const a = p?.attributes ?? p ?? {};
    const status = String(a.status_proposal ?? '');
    if (status === 'dismissed' || status === 'rejected') continue;
    for (const m of a.covered_missions ?? []) add(out.missions, saved.extracted_missions, m?.extracted_mission_idx, status === 'accepted');
    for (const r of a.covered_resources ?? []) add(out.resources, saved.extracted_resources, r?.extracted_resource_idx, status === 'accepted');
  }
  return out;
}

/** A saved wish → the list. Each row remembers its position (`spec.idx`). */
export function wishToState(ratson: any, proposals: any[] = []): AssistantState {
  const a = ratson?.attributes ?? ratson ?? {};
  const done = committedRows(proposals, a);
  const items: AssistantItem[] = [];
  let n = 0;
  const push = (group: WishGroup, rows: Row[], taken: Map<number, { accepted?: boolean }>) => {
    (rows ?? []).forEach((r, idx) => {
      const label = String(r?.name ?? '').trim();
      if (!label) return;
      const spec: Record<string, unknown> = { idx, importance: r.importance === 'must' ? 'must' : 'nice' };
      if (typeof r.hoursEst === 'number') spec.hoursEst = r.hoursEst;
      if (typeof r.quantityEst === 'number') spec.quantityEst = r.quantityEst;
      if (r.kindOf) spec.kindOf = r.kindOf;
      if (r.notes) spec.notes = r.notes;
      items.push({
        key: `w${++n}`,
        group,
        label,
        status: 'applied',
        origin: 'extract',
        spec,
        ...(taken.has(idx) ? { committed: taken.get(idx) } : {})
      });
    });
  };
  push('wishMissions', a.extracted_missions, done.missions);
  push('wishResources', a.extracted_resources, done.resources);
  const fields: Record<string, unknown> = {};
  if (a.name) fields.title = a.name;
  if (a.startDate) fields.dateFrom = a.startDate;
  if (a.finnishDate) fields.dateTo = a.finnishDate;
  if (typeof a.totalbounti === 'number') fields.budget = a.totalbounti;
  if (a.location_hint) fields.place = a.location_hint;
  if (typeof a.isOnline === 'boolean') fields.online = a.isOnline;
  return { items, ...(Object.keys(fields).length ? { fields } : {}) };
}

export interface WishApplyPlan {
  extracted_missions: Row[];
  extracted_resources: Row[];
  /** "Not now" rows that must stay, because a row after them was answered. */
  kept: string[];
  /** The key of each row written, in the order of its list. */
  order: { wishMissions: string[]; wishResources: string[] };
  changed: boolean;
}

/** What the wish's `kindOf` can hold. A list may say more (`rent`), and an enum refuses the whole save. */
const WISH_KINDOF = ['total', 'daily', 'monthly', 'yearly', 'unlimited'];

function toRow(it: AssistantItem, plan: boolean): Row {
  const s = it.spec ?? {};
  // A plan's row carries its sentence with it: a supplier reads the wish, not the plan.
  const notes = typeof s.notes === 'string' && s.notes ? s.notes : plan ? it.why : undefined;
  return {
    name: it.label,
    importance: s.importance === 'must' ? 'must' : 'nice',
    ...(typeof s.hoursEst === 'number' ? { hoursEst: s.hoursEst } : {}),
    ...(typeof s.quantityEst === 'number' ? { quantityEst: s.quantityEst } : {}),
    ...(WISH_KINDOF.includes(s.kindOf as string) ? { kindOf: s.kindOf as string } : {}),
    ...(notes ? { notes } : {})
  };
}

/** A saved list of rows in the shape `toRow` produces, for comparing. */
export function normalizeRows(rows: Row[] | undefined): Row[] {
  return (rows ?? [])
    .filter((r) => String(r?.name ?? '').trim())
    .map((r) => ({
      name: String(r.name).trim(),
      importance: r.importance === 'must' ? 'must' : 'nice',
      ...(typeof r.hoursEst === 'number' ? { hoursEst: r.hoursEst } : {}),
      ...(typeof r.quantityEst === 'number' ? { quantityEst: r.quantityEst } : {}),
      ...(r.kindOf ? { kindOf: r.kindOf } : {}),
      ...(r.notes ? { notes: r.notes } : {})
    }));
}

/**
 * The new breakdown. Original rows keep their order; a "not now" row is left
 * out only when nothing answered sits at or after its position; new rows are
 * appended. With the saved wish passed in, `changed` says whether there is
 * anything to write at all.
 */
export function planWishApply(state: AssistantState, saved?: { extracted_missions?: Row[]; extracted_resources?: Row[] }): WishApplyPlan {
  const kept: string[] = [];
  const order: WishApplyPlan['order'] = { wishMissions: [], wishResources: [] };
  let changed = false;
  const build = (group: keyof WishApplyPlan['order']): Row[] => {
    const rows = state.items.filter((it) => it.group === group);
    const original = rows
      .filter((it) => typeof it.spec?.idx === 'number')
      .sort((a, b) => (a.spec!.idx as number) - (b.spec!.idx as number));
    const leaves = (it: AssistantItem) => it.status === 'dropped' || outsideWay(state, it);
    const fresh = rows.filter((it) => typeof it.spec?.idx !== 'number' && !leaves(it));
    const lastAnswered = Math.max(-1, ...original.filter((it) => it.committed).map((it) => it.spec!.idx as number));
    const out: Row[] = [];
    const put = (it: AssistantItem) => {
      order[group].push(it.key);
      out.push(toRow(it, !!state.plan));
    };
    for (const it of original) {
      if (leaves(it)) {
        if ((it.spec!.idx as number) <= lastAnswered) {
          kept.push(it.key);
          put(it);
        } else changed = true;
        continue;
      }
      if (it.status !== 'applied') changed = true;
      put(it);
    }
    if (fresh.length) changed = true;
    fresh.forEach(put);
    return out;
  };
  const extracted_missions = build('wishMissions');
  const extracted_resources = build('wishResources');
  if (saved) {
    changed =
      JSON.stringify(normalizeRows(saved.extracted_missions)) !== JSON.stringify(extracted_missions) ||
      JSON.stringify(normalizeRows(saved.extracted_resources)) !== JSON.stringify(extracted_resources);
  }
  return { extracted_missions, extracted_resources, kept, order, changed };
}

/** Each row learns its place in the wish as `planWishApply` laid it out; one that is not there has none. */
export function placeRows(state: AssistantState, order: WishApplyPlan['order']): AssistantState {
  const items = state.items.map((it) => {
    if (it.group !== 'wishMissions' && it.group !== 'wishResources') return it;
    const idx = order[it.group].indexOf(it.key);
    if (idx === it.spec?.idx || (idx < 0 && it.spec?.idx === undefined)) return it;
    const { idx: _was, ...spec } = it.spec ?? {};
    return { ...it, spec: idx < 0 ? spec : { ...spec, idx } };
  });
  return { ...state, items };
}
