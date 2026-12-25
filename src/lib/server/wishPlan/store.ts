/**
 * A living wish on the server: open one, read it by its link, take an answer,
 * and let its owner change it (docs/inprogress/PLAN_LIVING_WISH.md §3).
 *
 * The plan is an `assistant-session` of kind `wish` that carries `state.plan`.
 * Nothing here runs a model, except `draftFromText`, which the site's own form
 * uses for someone who came without an agent.
 *
 * Who may do what is decided here and nowhere else (`seatOf`): anyone with the
 * link reads, offers and talks; the account it belongs to — or, before it belongs
 * to one, whoever holds the manage key — is its owner. Someone the owner chose edits
 * the rows with a link of their own, until the wish is published: from there on
 * suppliers answer what the list says, so its owner alone changes it.
 *
 * Writes to one plan go one after another (`inTurn`): a link sent to a whole group
 * gets several answers in the same second, and the session's version check alone
 * (read, compare, write) would let one of them erase another. The version still
 * guards an owner's edit, which comes back with the newer list instead.
 *
 * Once a plan became a wish it is that wish's list (§3.2): an edit here is written to
 * the wish in the same turn (`PlanDeps.saveWish`), and an edit of the wish comes back through
 * `planFollowsWish`. The wish is read first each time, so neither side erases the other.
 */

import crypto from 'crypto';
import { diffStates } from '$lib/assistant/applyOps.js';
import { committedRows, placeRows, planWishApply, wishToState, type Row } from '$lib/assistant/wish.js';
import type { AssistantState, AssistantVia } from '$lib/assistant/types.js';
import { buildPlan, type PlanInput } from '$lib/wishPlan/build.js';
import { markOf, planMark, rowAt, takenNames, type PlanMark } from '$lib/wishPlan/link.js';
import { applyPlanOps, carryPlan, contribute, hearers, helpers, say, worthTelling, type ContributeError, type Contribution, type SayError } from '$lib/wishPlan/ops.js';
import type { PlanAsk, PlanEditor, PlanRange } from '$lib/wishPlan/types.js';
import { planMeta, planView, type OpenedPlan, type PlanView } from '$lib/wishPlan/view.js';
import { createSession, loadByShareKey, loadSession, ownsSession, rowFromNode, saveSession, setShare, type SessionRow, type StrapiLike } from '../assistant/session.js';
import { mintShareKey, nextShareExpiry } from '../assistant/shareKey.js';
import type { PayNews } from '../actions/configs/wishPayNews.js';
import { PAY_AT, planBehind, takePayStep, viewPayers, type PayError, type PayScene, type PayStep } from '../wish/payers.js';
import { readSuppliers } from '../wish/suppliers.js';
import { editorOf, manageKeyOk, mintEditKey, mintEditorId, mintManageKey } from './keys.js';

export const PLAN_SITE = 'https://www.1lev1.com';
/** A plan nobody kept is deleted after this (the assistant-cleanup cron). */
export const PLAN_CLAIM_DAYS = 14;
/** Months, not weeks: people come back to a plan when something moves. */
const PLAN_SHARE_DAYS = 365;
const DAY = 86_400_000;

export interface PlanDeps {
  strapi: StrapiLike;
  fetch: typeof fetch;
  now?: () => Date;
  /** Writes a plan's rows to its wish, as the wish's owner. False = it was not saved. */
  saveWish?: (change: WishRows, ownerId: string) => Promise<boolean>;
  /** Tells accounts what moved. Not waited for: what it speaks of is already saved. */
  tell?: (news: PlanNews) => void;
}

export type PlanNews = { uids: string[]; path: string } & (
  | { kind: 'said'; who: string; what: string }
  | { kind: 'moved'; title: string; currency: string; from: PlanRange; now: PlanRange }
  | { kind: 'pay'; what: PayNews; title: string; who?: string; terms?: string }
);

/** The rows of a wish as its plan has them. A row that was there keeps its id: published needs point at it. */
export interface WishRows {
  ratsonId: string;
  extracted_missions: Row[];
  extracted_resources: Row[];
  plan: PlanMark;
  /** Someone the owner chose made the change, so the owner did not sign for it. */
  by?: 'editor';
}

export interface Viewer {
  uid?: string | null;
  manage?: string | null;
  edit?: string | null;
}

export type { OpenedPlan };
type Role = OpenedPlan['role'];

export const planPath = (key: string): string => `/plan/${key}`;

/** The wish's own page. A draft with no plan to show is sent on to the composer from there. */
const wishHome = (ratsonId: string): string => `/concierge/${ratsonId}`;
const nowOf = (deps: PlanDeps): Date => deps.now?.() ?? new Date();
const wishPathOf = (row: SessionRow): string | null => (row.ratsonId ? wishHome(row.ratsonId) : null);

const turns = new Map<string, Promise<unknown>>();

/** Run one write to a plan after the ones already waiting. In-process: one API container today. */
export function inTurn<T>(key: string, write: () => Promise<T>): Promise<T> {
  const id = key.split('.')[0];
  const run = (turns.get(id) ?? Promise.resolve()).then(write, write);
  const settled = run.catch(() => undefined);
  turns.set(id, settled);
  void settled.then(() => turns.get(id) === settled && turns.delete(id));
  return run;
}

/** The plan a link leads to. */
export async function planByKey(key: string, deps: PlanDeps): Promise<SessionRow | null> {
  const now = nowOf(deps);
  const row = await loadByShareKey(deps.strapi, key, now, deps.fetch, 'wish');
  if (!row?.state.plan || row.status === 'closed') return null;
  // Past its date an unkept plan is gone, whether or not the cron came by yet.
  if (row.status === 'pending' && row.claimExpiresAt && new Date(row.claimExpiresAt).getTime() <= now.getTime()) return null;
  return row;
}

/** Where someone sits at this plan. `paused` = an editor of a list that suppliers already answer. */
interface Seat {
  role: Role;
  editor?: PlanEditor;
  paused?: boolean;
}

function seatOf(row: SessionRow, viewer: Viewer, now: Date): Seat {
  const own: boolean = ownsSession(row, viewer.uid) || manageKeyOk(viewer.manage, row, now);
  if (own) return { role: 'owner' };
  const editor = editorOf(viewer.edit, row.id, planMeta(row.state).editors ?? []);
  return editor ? { role: 'editor', editor } : { role: 'guest' };
}

function opened(row: SessionRow, key: string, seat: Seat): OpenedPlan {
  const role = seat.paused ? 'guest' : seat.role;
  return {
    view: planView(row.state, { owner: role === 'owner', editor: role === 'editor' }),
    role,
    key,
    version: row.version,
    keepBy: row.status === 'pending' ? row.claimExpiresAt : null,
    wishPath: role === 'owner' ? wishPathOf(row) : null,
    ...(role === 'owner'
      ? { editors: (planMeta(row.state).editors ?? []).map((e) => ({ id: e.id, name: e.name, link: `${PLAN_SITE}${planPath(key)}#e=${mintEditKey(row.id, e.id)}` })) }
      : {}),
    ...(seat.editor ? { editor: { name: seat.editor.name, paused: !!seat.paused } } : {})
  };
}

// ── open one ───────────────────────────────────────────────────────────────

export type StartResult =
  | { ok: true; key: string; shareUrl: string; manageUrl: string | null; keepBy: string | null; view: PlanView; warnings: string[] }
  | { ok: false; message: string };

export async function startPlan(
  input: unknown,
  who: { uid?: string | null; via: AssistantVia; lang?: string },
  deps: PlanDeps
): Promise<StartResult> {
  const built = buildPlan(input, who.via === 'agent' ? 'agent' : 'manual');
  if (!('state' in built)) return { ok: false, message: built.message };

  const now = nowOf(deps);
  const uid = who.uid ? String(who.uid) : null;
  const claimExpiresAt = uid ? null : new Date(now.getTime() + PLAN_CLAIM_DAYS * DAY).toISOString();
  const row = await createSession(
    deps.strapi,
    { userId: uid, kind: 'wish', status: uid ? 'active' : 'pending', claimExpiresAt, state: built.state, startedVia: who.via, lang: who.lang },
    deps.fetch
  );
  const key = (await setShare(deps.strapi, row.id, { expiresAt: nextShareExpiry(null, now, PLAN_SHARE_DAYS) }, deps.fetch))!;
  const shareUrl = `${PLAN_SITE}${planPath(key)}`;
  return {
    ok: true,
    key,
    shareUrl,
    // Signed over the date Strapi kept, as the share key is.
    manageUrl: row.claimExpiresAt ? `${shareUrl}#m=${mintManageKey(row.id, row.claimExpiresAt)}` : null,
    keepBy: row.claimExpiresAt,
    view: planView(row.state),
    warnings: built.warnings
  };
}

/** Someone wrote what they want on the site, with no agent: Lev's breakdown, as a plan. */
export async function draftFromText(text: string, extract: (t: string) => Promise<any>): Promise<PlanInput> {
  const clean = text.trim();
  const fallback = clean.split('\n')[0].slice(0, 80);
  const ex = await extract(clean).catch(() => null);
  const names = (list: any): { name: string; imp?: string }[] =>
    (Array.isArray(list) ? list : []).filter((r: any) => typeof r?.name === 'string' && r.name.trim().length >= 2).slice(0, 25);
  const row = (kind: 'work' | 'thing') => (r: { name: string; imp?: string }) => ({ kind, name: r.name.slice(0, 200), must: r.imp === 'must' });
  const goBy = String(ex?.details?.dateTo || ex?.details?.dateFrom || '');
  return {
    title: String(ex?.titleSuggestion || fallback).slice(0, 80),
    summary: clean.slice(0, 1500),
    ...(ex?.details?.place ? { place: String(ex.details.place).slice(0, 80) } : {}),
    ...(/^[A-Z]{3}$/.test(ex?.details?.currency ?? '') ? { currency: ex.details.currency } : {}),
    ...(/^\d{4}-\d{2}-\d{2}$/.test(goBy) ? { goBy } : {}),
    rows: [...names(ex?.missions).map(row('work')), ...names(ex?.resources).map(row('thing'))],
    questions: (Array.isArray(ex?.hints) ? ex.hints : [])
      .filter((h: any) => h?.kind === 'question' && typeof h.text === 'string' && h.text.trim().length >= 4)
      .map((h: any) => ({ ask: h.text.slice(0, 200) }))
  } as PlanInput;
}

// ── read ───────────────────────────────────────────────────────────────────

export async function openPlan(key: string, viewer: Viewer, deps: PlanDeps): Promise<OpenedPlan | null> {
  const row = await planByKey(key, deps);
  if (!row) return null;
  const seat = seatOf(row, viewer, nowOf(deps));
  if (!row.ratsonId) return opened(row, key, seat);
  // Its owner works on it in the wish's page (C3); a wish that is over, or did not load, has none.
  // A row someone was found for in the concierge is not missing hands here either. The
  // page opens without that too.
  const wish = await readWish(row.ratsonId, deps).catch(() => null);
  const counts = !!wish?.attrs.status_ratson && !['cancelled', 'expired'].includes(wish.attrs.status_ratson);
  if (seat.editor) seat.paused = !wish || isLive(wish);
  const plan = opened(counts && wish ? { ...row, state: withWish(row.state, wish) } : row, key, seat);
  if (!wish || isOver(wish)) return plan;
  return { ...plan, ...(await payOf(row, wish, viewer, deps)), ...(ownsSession(row, viewer.uid) ? { home: wishHome(row.ratsonId) } : {}) };
}

/** What the people who pay for it together signed. The page opens without it when it could not be read. */
async function payOf(row: SessionRow, wish: SavedWish, viewer: Viewer, deps: PlanDeps): Promise<Pick<OpenedPlan, 'pay'>> {
  const uid = viewer.uid ? String(viewer.uid) : null;
  const pay = await viewPayers(deps.strapi, sceneOf(row, wish, deps), { uid, owner: ownsSession(row, uid) }, deps.fetch).catch((e) => {
    console.warn('[wishPlan] the payers were not read:', e);
    return undefined;
  });
  return pay ? { pay } : {};
}

const sceneOf = (row: SessionRow, wish: SavedWish, deps: PlanDeps): PayScene => ({
  ...wish,
  ratsonId: row.ratsonId!,
  ownerId: row.userId,
  suppliers: () => readSuppliers(deps.strapi, wish, row.state, deps.fetch),
  asks: planMeta(row.state).asks ?? []
});

/** What the buyers answered and still waits for signatures. False: the plan is gone, so there is nowhere to keep it. */
export async function writeAsks(ratsonId: string, aiMeta: unknown, next: (asks: PlanAsk[]) => PlanAsk[], deps: PlanDeps): Promise<boolean> {
  const mark = planMark(aiMeta);
  if (!mark) return false;
  return inTurn(mark.session, async () => {
    for (let i = 0; i < 4; i++) {
      const row = await planBehind(deps.strapi, ratsonId, aiMeta, deps.fetch);
      if (!row) return false;
      const was = planMeta(row.state).asks ?? [];
      const asks = next(was);
      if (same(asks, was)) return true;
      const saved = await saveSession(deps.strapi, row, { state: { ...row.state, plan: { ...planMeta(row.state), asks } }, expectedVersion: row.version }, deps.fetch);
      if (!('conflict' in saved)) return true;
    }
    throw new Error('The answer could not be kept');
  });
}

/** The plans in an account, latest first. */
export async function myPlans(uid: string, deps: PlanDeps) {
  const res = await deps.strapi.execute('366findMyAssistantSessions', { uid: String(uid), kind: 'wish', limit: 40 }, undefined, deps.fetch);
  const now = nowOf(deps).getTime();
  return (res?.data?.assistantSessions?.data ?? [])
    .map(rowFromNode)
    .filter((r: SessionRow | null): r is SessionRow => !!r?.state.plan && r.status !== 'closed' && !!r.shareExpiresAt && new Date(r.shareExpiresAt).getTime() > now)
    .map((r: SessionRow) => {
      const v = planView(r.state);
      return { path: planPath(mintShareKey(r.id, r.shareExpiresAt!)), title: v.title, missing: v.missing, ready: v.ready, updatedAt: r.updatedAt };
    });
}

// ── an answer from anyone with the link ────────────────────────────────────

export type AnswerResult =
  | { ok: true; view: PlanView; ownerId: string | null; sessionId: string; gapName: string; offerer: string }
  | { ok: false; reason: ContributeError | 'notFound' | 'busy' };

export const answerPlan = (key: string, input: Contribution, viewer: Viewer, deps: PlanDeps): Promise<AnswerResult> =>
  inTurn(key, () => answer(key, input, viewer, deps));

async function answer(key: string, input: Contribution, viewer: Viewer, deps: PlanDeps): Promise<AnswerResult> {
  const stamp = stampOf(viewer, deps);
  const r = await append(key, deps, (row) => contribute(row.state, input, stamp));
  if (!('row' in r)) return r;
  return {
    ok: true,
    view: (await openPlan(key, viewer, deps))?.view ?? planView(r.row.state),
    ownerId: r.row.userId,
    sessionId: r.row.id,
    gapName: r.row.state.items.find((it) => it.key === r.offer.gap)?.label ?? r.offer.propose?.label ?? '',
    offerer: r.offer.name
  };
}

const stampOf = (viewer: Viewer, deps: PlanDeps) => ({ id: crypto.randomBytes(9).toString('base64url'), at: nowOf(deps).toISOString(), uid: viewer.uid });

type Refused<R> = { ok: false; reason: R | 'notFound' | 'busy' };

/** Add one thing to what people wrote on a plan. In its turn already. */
async function append<T extends { ok: true; state: AssistantState }, R>(
  key: string,
  deps: PlanDeps,
  make: (row: SessionRow) => T | { ok: false; reason: R }
): Promise<(T & { row: SessionRow }) | Refused<R>> {
  // The list may still be written from outside this file (the owner's agent,
  // setAssistantItems): what was written is then applied again on what was left.
  for (let i = 0; i < 4; i++) {
    const row = await planByKey(key, deps);
    if (!row) return { ok: false, reason: 'notFound' };
    const made = make(row);
    if (!('state' in made)) return made;
    const saved = await saveSession(deps.strapi, row, { state: made.state, expectedVersion: row.version }, deps.fetch);
    if (!('conflict' in saved)) return { ...made, row: saved.row };
  }
  return { ok: false, reason: 'busy' };
}

// ── the conversation beside a row ──────────────────────────────────────────

export type SayResult = { ok: true; plan: OpenedPlan } | Refused<SayError>;

/** Someone wrote beside a row. Everyone with the link reads it; the accounts in that conversation are told. */
export const sayOnPlan = (key: string, input: { gap: string; name?: unknown; text?: unknown }, viewer: Viewer, deps: PlanDeps): Promise<SayResult> =>
  inTurn(key, async () => {
    const stamp = stampOf(viewer, deps);
    const r = await append(key, deps, (row) => {
      const { role, editor } = seatOf(row, viewer, nowOf(deps));
      return say(row.state, { ...input, name: input.name || editor?.name }, { ...stamp, ...(role === 'guest' ? {} : { by: role }) });
    });
    if (!('row' in r)) return r;
    const uids = hearers(r.row.state, r.note, r.row.userId);
    const what = r.row.state.items.find((it) => it.key === r.note.gap)?.label ?? '';
    if (uids.length) deps.tell?.({ kind: 'said', uids, path: `${planPath(key)}?gap=${r.note.gap}`, who: r.note.name, what });
    const plan = await openPlan(key, viewer, deps);
    return plan ? { ok: true, plan } : { ok: false, reason: 'notFound' };
  });

// ── paying for it together ─────────────────────────────────────────────────

/** `waiting` = answers to suppliers wait for signatures, and this step may have covered them. */
export type PayResult = { ok: true; plan: OpenedPlan; ready: boolean; live: boolean; waiting: boolean; wish: { id: string; ownerId: string } } | { ok: false; reason: PayError | 'notFound' };

/** Join, sign, leave, or go on without someone. What each may do is decided in `$lib/server/wish/payers`. */
export const payOnPlan = (key: string, step: PayStep, viewer: Viewer, deps: PlanDeps): Promise<PayResult> =>
  inTurn(key, async () => {
    const row = await planByKey(key, deps);
    if (!row?.ratsonId || !row.userId || !viewer.uid) return { ok: false, reason: 'notFound' };
    const wish = await readWish(row.ratsonId, deps);
    if (isOver(wish)) return { ok: false, reason: 'gone' };
    const uid = String(viewer.uid);
    const done = await takePayStep(deps.strapi, sceneOf(row, wish, deps), step, uid, nowOf(deps), deps.fetch);
    if ('reason' in done) return { ok: false, reason: done.reason };
    // The owner hears of the others' steps, and whoever the others go on without hears of that.
    const uids = [done.did === 'without' ? done.userId : row.userId].filter((id) => id !== uid);
    if (uids.length) deps.tell?.({ kind: 'pay', what: done.did, uids, path: planPath(key) + PAY_AT, title: String(wish.attrs.name ?? ''), who: done.who });
    const plan = await openPlan(key, viewer, deps);
    const waiting = !!planMeta(row.state).asks?.length;
    return plan ? { ok: true, plan, ready: done.ready, live: isLive(wish), waiting, wish: { id: row.ratsonId, ownerId: row.userId } } : { ok: false, reason: 'notFound' };
  });

// ── the wish this plan is the list of ──────────────────────────────────────

interface SavedWish {
  attrs: Record<string, any>;
  proposals: any[];
}

async function readWish(ratsonId: string, deps: PlanDeps): Promise<SavedWish> {
  const res = await deps.strapi.execute('105queryRatsonWithProposals', { id: String(ratsonId) }, undefined, deps.fetch);
  // An error comes back as a value. Editing on without the wish would let the two drift apart.
  if (!res?.data) throw new Error('Could not read the wish');
  return { attrs: res.data.ratson?.data?.attributes ?? {}, proposals: res.data.ratsonProposals?.data ?? [] };
}

/** A wish that closed, or is gone, is a record; its plan goes on by itself. */
const isOver = (w: SavedWish): boolean => !w.attrs.status_ratson || !!w.attrs.fulfilled || ['fulfilled', 'cancelled', 'expired'].includes(w.attrs.status_ratson);

/** Published and still open: suppliers answer the rows as they are written. */
const isLive = (w: SavedWish): boolean => !isOver(w) && w.attrs.status_ratson !== 'draft';

/** The plan with whatever was changed on its wish meanwhile. */
const withWish = (state: AssistantState, w: SavedWish): AssistantState => carryPlan(state, wishToState(w.attrs, w.proposals));

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** The plan laid out on its wish: every row knows its place, and `change` is what to write, if anything. */
function layOut(sessionId: string, ratsonId: string, state: AssistantState, w: SavedWish): { state: AssistantState; change: WishRows | null } {
  const rows = planWishApply(state, w.attrs);
  const placed = placeRows(state, rows.order);
  const plan = markOf(sessionId, placed);
  if (!rows.changed && same(plan, planMark(w.attrs.ai_meta))) return { state: placed, change: null };
  const was = new Map(state.items.map((it) => [it.key, it.spec?.idx]));
  const withIds = (list: Row[], order: string[], saved: Row[] | undefined): Row[] =>
    list.map((r, i) => {
      const idx = was.get(order[i]);
      const id = typeof idx === 'number' ? saved?.[idx]?.id : undefined;
      return id != null ? { id, ...r } : r;
    });
  return {
    state: placed,
    change: {
      ratsonId,
      extracted_missions: withIds(rows.extracted_missions, rows.order.wishMissions, w.attrs.extracted_missions),
      extracted_resources: withIds(rows.extracted_resources, rows.order.wishResources, w.attrs.extracted_resources),
      plan
    }
  };
}

/**
 * The wish's rows were edited on the wish itself: bring its plan along. Called by the
 * actions that write them. The list the wish was saved with is already right, so a plan
 * that could not follow is logged and caught up by its next edit.
 */
export async function planFollowsWish(ratsonId: string, aiMeta: unknown, deps: PlanDeps): Promise<void> {
  const mark = planMark(aiMeta);
  if (!mark) return;
  await inTurn(mark.session, async () => {
    const row = await loadSession(deps.strapi, mark.session, deps.fetch);
    if (!row?.state.plan || row.ratsonId !== String(ratsonId)) return;
    const wish = await readWish(ratsonId, deps);
    const state = withWish(row.state, wish);
    if (!same(state, row.state)) {
      await saveSession(
        deps.strapi,
        row,
        { state, revision: { at: nowOf(deps).toISOString(), via: 'site', instruction: 'edited on the wish', ops: [], changes: diffStates(row.state, state) } },
        deps.fetch
      );
    }
    // Rows moved, so the places of the taken ones did too.
    const plan = markOf(row.id, state);
    if (!same(plan, planMark(wish.attrs.ai_meta))) {
      await deps.strapi.execute('100updateRatson', { id: String(ratsonId), ai_meta: { ...(wish.attrs.ai_meta ?? {}), plan } }, undefined, deps.fetch);
    }
  }).catch((e) => console.warn('[wishPlan] the plan did not follow its wish:', e));
}

/** The plan of a wish, for the wish's own pages. Null when there is none, or it is not this owner's. */
export async function planOf(ratsonId: string, aiMeta: unknown, uid: string, deps: PlanDeps): Promise<SessionRow | null> {
  const mark = planMark(aiMeta);
  const row = mark && (await loadSession(deps.strapi, mark.session, deps.fetch));
  return row?.state.plan && row.ratsonId === String(ratsonId) && ownsSession(row, uid) ? row : null;
}

export interface PlanOnWish {
  /** The link others develop the list through; null once it ended. */
  path: string | null;
  /** Who does each taken row, by its place (`m:0`). */
  names: Record<string, string>;
  /** The plan as its owner works on it in the wish's page. Null once the link ended, or the wish did. */
  board: OpenedPlan | null;
}

const linkOpen = (row: SessionRow, now: Date): boolean => row.status !== 'closed' && !!row.shareExpiresAt && new Date(row.shareExpiresAt).getTime() > now.getTime();

/** `wish` = what the page has already read of it, for the board. */
export async function planOnWish(ratsonId: string, aiMeta: unknown, uid: string, deps: PlanDeps, wish?: SavedWish): Promise<PlanOnWish | null> {
  const row = await planOf(ratsonId, aiMeta, uid, deps);
  if (!row) return null;
  const key = linkOpen(row, nowOf(deps)) ? mintShareKey(row.id, row.shareExpiresAt!) : null;
  const board =
    key && wish && !isOver(wish)
      ? { ...opened({ ...row, state: withWish(row.state, wish) }, key, { role: 'owner' }), ...(await payOf(row, wish, { uid }, deps)) }
      : null;
  return { path: key && planPath(key), names: takenNames(row.state), board };
}

// ── a wish that is opened for planning together ────────────────────────────

export interface TogetherInput {
  lang?: string;
  /** What Lev asked about the text while it was written. */
  questions?: unknown;
  /** Lev's reading of the text, for a wish that has no list yet. */
  read?: (text: string) => Promise<PlanInput>;
}

const plain = (html: unknown): string =>
  String(html ?? '')
    .replace(/<br\s*\/?>|<\/(p|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

/**
 * "Plan it together", pressed in the concierge: the wish gets a plan over the very list
 * it has, and a link for the people who fill it in. A wish that had one gets a new link
 * when the old one ended. Returns the wish's page, or null when it is not this owner's
 * open wish or the two could not be tied.
 */
export const planForWish = (ratsonId: string, uid: string, input: TogetherInput, deps: PlanDeps): Promise<string | null> =>
  inTurn(`wish:${ratsonId}`, () => forWish(ratsonId, uid, input, deps));

async function forWish(ratsonId: string, uid: string, input: TogetherInput, deps: PlanDeps): Promise<string | null> {
  const wish = await readWish(ratsonId, deps);
  const { attrs } = wish;
  const owners: any[] = attrs.users_permissions_users?.data ?? [];
  if (isOver(wish) || !owners.some((o) => String(o.id) === String(uid))) return null;
  const now = nowOf(deps);
  const share = () => ({ expiresAt: nextShareExpiry(null, now, PLAN_SHARE_DAYS) });
  const page = `${wishHome(ratsonId)}#plan`;

  const had = await planOf(ratsonId, attrs.ai_meta, uid, deps);
  if (had) {
    if (!linkOpen(had, now)) {
      if (had.status === 'closed') await saveSession(deps.strapi, had, { patch: { status: 'active' } }, deps.fetch);
      await setShare(deps.strapi, had.id, share(), deps.fetch);
    }
    return page;
  }

  const listed = wishToState(attrs, wish.proposals).items;
  const text = plain(attrs.longDes || attrs.desc);
  const read = !listed.length && text.length >= 20 ? await input.read?.(text) : undefined;
  const asked = (Array.isArray(input.questions) ? input.questions : [])
    .map((q) => (typeof q === 'string' ? q.trim().slice(0, 200) : ''))
    .filter((q) => q.length >= 4)
    .slice(0, 10)
    .map((ask) => ({ ask }));
  const goBy = String(attrs.finnishDate ?? '').slice(0, 10);
  const title = String(attrs.name ?? '').trim();
  const built = buildPlan(
    {
      title: (title.length < 2 ? text : title).slice(0, 80),
      summary: text.slice(0, 1500),
      ...(/^[A-Z]{3}$/.test(attrs.entryCurrency ?? '') ? { currency: attrs.entryCurrency } : {}),
      ...(/^\d{4}-\d{2}-\d{2}$/.test(goBy) ? { goBy } : {}),
      rows: read?.rows ?? [],
      questions: read?.questions?.length ? read.questions : asked
    },
    'manual'
  );
  if (!('state' in built)) return null;
  // The wish's own rows, each still knowing its place in it.
  const n = built.state.items.length;
  const rows = listed.map((it, i) => ({
    ...it,
    key: `w${n + i + 1}`,
    status: 'kept' as const,
    ...(it.spec?.notes ? { why: String(it.spec.notes).slice(0, 300) } : {})
  }));
  const state: AssistantState = {
    ...built.state,
    items: [...built.state.items, ...rows],
    fields: { ...built.state.fields, ...(attrs.location_hint ? { place: attrs.location_hint } : {}) }
  };

  const row = await createSession(deps.strapi, { userId: uid, kind: 'wish', state, startedVia: 'site', lang: input.lang, ratsonId }, deps.fetch);
  const laid = layOut(row.id, ratsonId, state, wish);
  // Without its mark the wish knows of no plan, so nobody could find their way to this one.
  if (!laid.change || !(await deps.saveWish?.(laid.change, uid))) {
    await saveSession(deps.strapi, row, { patch: { status: 'closed' } }, deps.fetch);
    return null;
  }
  if (!same(laid.state, state)) await saveSession(deps.strapi, row, { state: laid.state }, deps.fetch);
  await setShare(deps.strapi, row.id, share(), deps.fetch);
  return page;
}

/**
 * The assistant's "save to the wish", for a list that is a plan: the list as it was
 * changed there, written the way an edit on the plan's page is.
 */
export async function savePlanToWish(sessionId: string, expectedVersion: number, uid: string, deps: PlanDeps): Promise<{ row: SessionRow; applied: boolean } | null> {
  return inTurn(sessionId, async () => {
    const row = await loadSession(deps.strapi, sessionId, deps.fetch);
    if (!row?.state.plan || !row.ratsonId || !ownsSession(row, uid) || row.version !== expectedVersion) return null;
    const wish = await readWish(row.ratsonId, deps);
    if (isOver(wish)) return { row, applied: false };
    const answered = committedRows(wish.proposals, wish.attrs);
    const items = row.state.items.map((it) => {
      const idx = it.spec?.idx;
      const { committed: _c, ...rest } = it;
      const offer = typeof idx === 'number' ? (it.group === 'wishMissions' ? answered.missions : answered.resources).get(idx) : undefined;
      return offer ? { ...rest, committed: offer } : rest;
    });
    const laid = layOut(row.id, row.ratsonId, { ...row.state, items }, wish);
    if (laid.change && !(await deps.saveWish?.(laid.change, uid))) throw new Error('Could not update the wish');
    const saved = await saveSession(
      deps.strapi,
      row,
      {
        state: laid.state,
        patch: { appliedAt: nowOf(deps).toISOString() },
        revision: { at: nowOf(deps).toISOString(), via: 'site', instruction: 'save to wish', ops: [], changes: [] }
      },
      deps.fetch
    );
    return { row: 'row' in saved ? saved.row : row, applied: !!laid.change };
  });
}

/** "Look for someone again", pressed on the wish. Works also after the plan's link ended. */
export async function releaseRow(ratsonId: string, place: string, uid: string, deps: PlanDeps): Promise<boolean> {
  const { attrs } = await readWish(ratsonId, deps);
  const mark = planMark(attrs.ai_meta);
  if (!mark) return false;
  return inTurn(mark.session, async () => {
    const row = await planOf(ratsonId, attrs.ai_meta, uid, deps);
    const item = row && rowAt(row.state, place);
    if (!row || !item) return false;
    const r = await change(row, { ops: [{ op: 'assign', key: item.key, name: '' }], expectedVersion: row.version }, deps);
    return 'row' in r && r.applied > 0;
  });
}

// ── the owner, and whoever they chose to edit ──────────────────────────────

export type EditResult =
  | (OpenedPlan & { ok: true; conflict: boolean; applied: number; rejected: unknown[] })
  | { ok: false; reason: 'notFound' | 'notOwner' | 'failed' };

export interface PlanChange {
  ops: unknown[];
  expectedVersion: number;
  via?: AssistantVia;
}

export const editPlan = (key: string, viewer: Viewer, input: PlanChange, deps: PlanDeps): Promise<EditResult> =>
  inTurn(key, () => edit(key, viewer, input, deps));

async function edit(key: string, viewer: Viewer, input: PlanChange, deps: PlanDeps): Promise<EditResult> {
  const row = await planByKey(key, deps);
  if (!row) return { ok: false, reason: 'notFound' };
  const seat = seatOf(row, viewer, nowOf(deps));
  if (seat.role === 'guest') return { ok: false, reason: 'notOwner' };
  const r = await change(row, input, deps, seat.editor);
  if (!('row' in r)) return r;
  const { row: after, wish, ...rest } = r;
  return { ok: true, ...opened(after, key, seat), ...(wish ? await payOf(after, wish, viewer, deps) : {}), ...rest };
}

/** `wish` = its open wish, as it now is. */
type Changed = { row: SessionRow; conflict: boolean; applied: number; rejected: unknown[]; wish?: SavedWish } | { ok: false; reason: 'failed' | 'notOwner' };

/** Apply ops to a plan and, when it has a wish, to the wish. In its turn already. `editor` = they are not the owner's. */
async function change(row: SessionRow, input: PlanChange, deps: PlanDeps, editor?: PlanEditor): Promise<Changed> {
  const now = nowOf(deps);
  const via = input.via ?? 'site';
  const read = row.ratsonId ? await readWish(row.ratsonId, deps) : null;
  const wish = read && !isOver(read) ? read : null;
  if (editor && wish && isLive(wish)) return { ok: false, reason: 'notOwner' };
  const base = wish ? withWish(row.state, wish) : row.state;

  const r = applyPlanOps(base, input.ops, via === 'agent' ? 'agent' : 'manual', now, { editor: !!editor, mint: mintEditorId });
  let after = wish ?? undefined;
  if (!r.applied) return { row: { ...row, state: base }, conflict: false, applied: 0, rejected: r.rejected, wish: after };
  if (row.version !== input.expectedVersion) return { row, conflict: true, applied: 0, rejected: [], wish: after };

  let state = r.state;
  if (wish && row.ratsonId && row.userId && deps.saveWish) {
    const laid = layOut(row.id, row.ratsonId, state, wish);
    // The wish first: a plan ahead of its wish would show people a list nobody is asked for.
    if (laid.change && !(await deps.saveWish({ ...laid.change, ...(editor ? { by: 'editor' as const } : {}) }, row.userId))) return { ok: false, reason: 'failed' };
    state = laid.state;
    if (laid.change) {
      const { extracted_missions, extracted_resources, plan } = laid.change;
      after = { ...wish, attrs: { ...wish.attrs, extracted_missions, extracted_resources, ai_meta: { ...(wish.attrs.ai_meta ?? {}), plan } } };
    }
  }
  const news = movedNews(row, base, state, now);
  if (news) state = { ...state, plan: { ...planMeta(state), told: { ...news.now, at: now.toISOString() } } };
  const saved = await saveSession(
    deps.strapi,
    row,
    {
      state,
      expectedVersion: input.expectedVersion,
      // Only row changes go in the undo log; the offers have their own way back.
      revision: { at: now.toISOString(), via, ...(editor ? { instruction: `edited by ${editor.name}` } : {}), ops: [], changes: diffStates(row.state, state) }
    },
    deps.fetch
  );
  if ('conflict' in saved) return { row: saved.conflict, conflict: true, applied: 0, rejected: [], wish: after };
  if (news) deps.tell?.(news);
  return { row: saved.row, conflict: false, applied: r.applied, rejected: r.rejected, wish: after };
}

/** What to tell the people who helped, when this edit is one worth telling (§5.6). */
function movedNews(row: SessionRow, before: AssistantState, after: AssistantState, now: Date): Extract<PlanNews, { kind: 'moved' }> | null {
  const range = linkOpen(row, now) ? worthTelling(before, after, now) : null;
  const uids = range ? helpers(after, row.userId) : [];
  if (!range || !uids.length) return null;
  const { told, first } = planMeta(after);
  const { title, currency } = planView(after);
  return { kind: 'moved', uids, path: planPath(mintShareKey(row.id, row.shareExpiresAt!)), title, currency, from: (told ?? first)!, now: { low: range.low, high: range.high } };
}

/** "Keep it": a plan opened without an account becomes this account's. */
export const keepPlan = (key: string, viewer: Viewer, deps: PlanDeps): Promise<OpenedPlan | null> => inTurn(key, () => keep(key, viewer, deps));

async function keep(key: string, viewer: Viewer, deps: PlanDeps): Promise<OpenedPlan | null> {
  const row = await planByKey(key, deps);
  if (!row || !viewer.uid) return null;
  if (ownsSession(row, viewer.uid)) return opened(row, key, { role: 'owner' });
  if (!manageKeyOk(viewer.manage, row, nowOf(deps))) return null;
  const saved = await saveSession(deps.strapi, row, { patch: { userId: String(viewer.uid), status: 'active' } }, deps.fetch);
  return 'row' in saved ? opened(saved.row, key, { role: 'owner' }) : null;
}

/** End the link. The plan stays the owner's record, but no address opens it. */
export const closePlan = (key: string, viewer: Viewer, deps: PlanDeps): Promise<boolean> => inTurn(key, () => close(key, viewer, deps));

async function close(key: string, viewer: Viewer, deps: PlanDeps): Promise<boolean> {
  const row = await planByKey(key, deps);
  if (!row || seatOf(row, viewer, nowOf(deps)).role !== 'owner') return false;
  await saveSession(deps.strapi, row, { patch: { status: 'closed' } }, deps.fetch);
  await setShare(deps.strapi, row.id, null, deps.fetch);
  return true;
}

export type WishResult = { ok: true; path: string } | { ok: false; reason: 'notFound' | 'choose' | 'nothing' | 'failed' };

/**
 * "Find people for the rest": the plan's whole list becomes a DRAFT wish in the owner's
 * concierge, with the rows someone already does marked. Publishing stays their own act,
 * on that page.
 */
export const planToWish = (key: string, uid: string, create: CreateWish, deps: PlanDeps): Promise<WishResult> =>
  inTurn(key, () => toWish(key, uid, create, deps));

type CreateWish = (params: Record<string, unknown>) => Promise<string | null>;

async function toWish(key: string, uid: string, create: CreateWish, deps: PlanDeps): Promise<WishResult> {
  const row = await planByKey(key, deps);
  if (!row || !ownsSession(row, uid)) return { ok: false, reason: 'notFound' };
  if (row.ratsonId) return { ok: true, path: wishHome(row.ratsonId) };
  const view = planView(row.state);
  if (view.missing.choice) return { ok: false, reason: 'choose' };

  const { extracted_missions, extracted_resources, order } = planWishApply(row.state);
  if (!extracted_missions.length && !extracted_resources.length) return { ok: false, reason: 'nothing' };
  const state = placeRows(row.state, order);

  const open = view.questions.filter((q) => !q.answer).map((q) => `• ${q.name}`);
  const ratsonId = await create({
    name: view.title || extracted_missions[0]?.name || extracted_resources[0]?.name,
    longDes: [view.summary, open.join('\n')].filter(Boolean).join('\n\n'),
    status_ratson: 'draft',
    access_mode: 'personal',
    ...(row.lang ? { language: row.lang } : {}),
    ...(view.place ? { location_hint: view.place } : {}),
    ...(view.goBy ? { finnishDate: view.goBy } : {}),
    ai_meta: { plan: markOf(row.id, state) },
    extracted_missions,
    extracted_resources
  });
  if (!ratsonId) return { ok: false, reason: 'failed' };
  await saveSession(deps.strapi, row, { state, patch: { ratsonId } }, deps.fetch);
  return { ok: true, path: `/concierge/new?draft=${ratsonId}` };
}
