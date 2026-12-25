/**
 * The buyers as one side towards a supplier, when several people pay
 * (docs/inprogress/PLAN_GROUP_BUYERS.md §2.3, §3).
 *
 * Any of them may answer a supplier. An answer inside what everyone signed goes out at once.
 * One outside it (what is bought changed, or it costs more than the ceilings reach) waits in
 * the plan (`PlanAsk`), unknown to the supplier, and goes out by itself once the signatures
 * cover it. Raising a ceiling, or signing the version that stands, is that consent; silence
 * is not: a clock that runs out outside what was signed answers nothing, and says so.
 *
 * `passBuyers` is called by the actions that answer a supplier, after they checked whose
 * turn it is. With one payer it lets everything through and reads nothing more.
 */

import { formatMoney } from '$lib/money/format.js';
import type { Version } from '$lib/wish/proposalRounds.js';
import { silenceApplies } from '$lib/wish/restime.js';
import { standingOf, type Payer } from '$lib/wish/payers.js';
import { planMark } from '$lib/wishPlan/link.js';
import type { PlanAsk } from '$lib/wishPlan/types.js';
import { planMeta } from '$lib/wishPlan/view.js';
import type { PayNews } from '../actions/configs/wishPayNews.js';
import type { StrapiLike } from '../assistant/session.js';
import { inTurn, openPlan, planByKey, writeAsks, type OpenedPlan, type PlanDeps, type Viewer } from '../wishPlan/store.js';
import { buyersVersion, jointPayers, notReady, payPathOf, planBehind, readWishFor } from './payers.js';
import { groupBuyers } from './payerShares.js';
import { coveredVersion } from './proposal.js';
import { readSuppliers, standingWith, waitsForBuyers, type Suppliers, type WishRead } from './suppliers.js';

type Ctx = { userId?: string; lang?: string; fetch?: typeof fetch; payer?: string };

/** The wish an answer is about, and the proposal it answers. */
export interface Answered extends WishRead {
  ratsonId: string;
  proposalId: string;
  round: number;
}

export type BuyersMove = {
  do: 'approve' | 'counter';
  track?: string | null;
  note?: string;
  /** Nobody pressed: the clock ran out. */
  silent?: boolean;
} & Version;

export type Passed =
  /** It waits for signatures: what the action returns, having touched nothing. */
  | { held: { data: Record<string, unknown>; updateStrategy: { type: 'none' } } }
  /** Go on. `joint` = it is several people's answer; `made` is called once it was made. */
  | { joint: boolean; made: () => Promise<void> };

const ownersOf = (attrs: Record<string, any>): string[] => (attrs.users_permissions_users?.data ?? []).map((u: any) => String(u.id));

/** One notice goes to readers of several languages, so the figure is written one way for all. */
const termsOf = (suppliers: Suppliers, node: any, price: number | null, currency: string): string =>
  [suppliers.nameOf(node), price === null ? '' : formatMoney(price, currency, 'en')].filter(Boolean).join(' · ');

async function tell(ctx: Ctx, wish: WishRead, path: string | null, what: PayNews, to: string[], terms: string): Promise<void> {
  const actor = ctx.payer ?? ctx.userId;
  const uids = [...new Set(to)].filter((id) => id !== actor);
  if (!path || !uids.length) return;
  const { planTeller } = await import('../wishPlan/tell.js');
  planTeller(ctx.fetch ?? fetch, actor, ctx.lang)({ kind: 'pay', what, uids, path, title: String(wish.attrs.name ?? ''), terms });
}

const sameAnswer = (a: PlanAsk, b: PlanAsk): boolean =>
  a.do === b.do && a.round === b.round && a.amount === b.amount && a.price === b.price && a.track === b.track && a.note === b.note;

export async function passBuyers(strapi: StrapiLike, ctx: Ctx, at: Answered, move: BuyersMove): Promise<Passed> {
  const { ratsonId, proposalId, attrs, proposals } = at;
  const payers = await jointPayers(strapi, ratsonId, attrs, ctx.fetch);
  if (!payers.length) return { joint: false, made: async () => {} };

  const plan = await planBehind(strapi, ratsonId, attrs.ai_meta, ctx.fetch);
  const suppliers = await readSuppliers(strapi, at, plan?.state ?? null, ctx.fetch);
  const standing = standingOf(payers, buyersVersion(attrs), suppliers.cost({ id: proposalId, do: move.do, price: move.price }));
  const node = proposals.find((n) => String(n.id) === proposalId);
  const news = (what: PayNews, to: Payer[], by: Ctx = ctx) =>
    tell(by, at, payPathOf(plan), what, to.map((p) => p.userId), termsOf(suppliers, node, move.price, attrs.entryCurrency ?? 'ILS'));
  const keep = (next: (asks: PlanAsk[]) => PlanAsk[]) => writeAsks(ratsonId, attrs.ai_meta, next, { strapi, fetch: ctx.fetch ?? fetch });

  if (standing.ready) {
    return {
      joint: true,
      // It is made already: nothing that fails here may say it was not.
      made: async () => {
        try {
          if (planMeta(plan?.state ?? ({} as any)).asks?.some((a) => a.id === proposalId)) await keep((asks) => asks.filter((a) => a.id !== proposalId));
          await news(move.do === 'approve' ? 'agreed' : 'countered', payers);
        } catch (e) {
          console.warn('[buyersSide] the answer went out, and the others were not told:', e);
        }
      }
    };
  }

  const owners = ownersOf(attrs);
  // Whoever has to sign, or to raise what they pay. The owner speaks for all, so hears it too.
  const signs = payers.filter((p) => standing.waiting.includes(p) || (standing.short > 0 && p.ceiling > 0) || owners.includes(p.userId));
  const held = {
    data: { success: true, held: true, ratsonId, proposalId, waiting: standing.waiting.length, short: standing.short },
    updateStrategy: { type: 'none' as const }
  };
  // Nobody answered, so there is no answer to keep: the supplier's version stays before them.
  if (move.silent) {
    await news('offerOut', signs, { ...ctx, userId: undefined });
    return { held };
  }

  const ask: PlanAsk = {
    id: proposalId,
    do: move.do,
    amount: move.amount,
    price: move.price,
    ...(move.track ? { track: move.track } : {}),
    ...(move.note?.trim() ? { note: move.note.trim() } : {}),
    round: at.round,
    at: new Date().toISOString()
  };
  const open = new Set(proposals.filter((n) => waitsForBuyers(attrs, n)).map((n) => String(n.id)));
  let already = false;
  const saved = await keep((asks) => {
    already = asks.some((a) => a.id === proposalId && sameAnswer(a, ask));
    return already ? asks : [...asks.filter((a) => a.id !== proposalId && open.has(a.id)), ask];
  });
  // Nowhere to keep it (the plan is gone): then it stops, and says why.
  if (!saved) throw notReady(standing, attrs, ctx.lang);
  if (!already) await news('held', signs);
  return { held };
}

/** A supplier put a version before the buyers. The action told the wish's owner; the others who pay hear it here. */
export async function offeredToBuyers(strapi: StrapiLike, ctx: Ctx, attrs: Record<string, any>, ratsonId: string, proposalId: string): Promise<void> {
  try {
    if (!groupBuyers() || !planMark(attrs.ai_meta)) return;
    const wish = await readWishFor(strapi, ratsonId, ctx.fetch);
    const payers = await jointPayers(strapi, ratsonId, wish.attrs, ctx.fetch);
    const node = wish.proposals.find((n) => String(n.id) === String(proposalId));
    const st = node && standingWith(wish.attrs, node.attributes);
    if (!payers.length || !st) return;
    const plan = await planBehind(strapi, ratsonId, wish.attrs.ai_meta, ctx.fetch);
    const suppliers = await readSuppliers(strapi, wish, plan?.state ?? null, ctx.fetch);
    const { price } = coveredVersion(node.attributes).version;
    const { ready } = standingOf(payers, buyersVersion(wish.attrs), suppliers.cost({ id: String(proposalId), do: 'approve', price }));
    const owners = ownersOf(wish.attrs);
    await tell(
      ctx,
      wish,
      payPathOf(plan),
      !ready ? 'offerOut' : silenceApplies(st.round) ? 'offerIn' : 'offer',
      payers.map((p) => p.userId).filter((id) => !owners.includes(id)),
      termsOf(suppliers, node, price, wish.attrs.entryCurrency ?? 'ILS')
    );
  } catch (e) {
    console.warn('[buyersSide] the people who pay were not told of an offer:', e);
  }
}

// ── from the plan's page ────────────────────────────────────────────────────

export type SupplierStep = { do: 'approve'; id: string; round: number } | { do: 'counter'; id: string; round: number; amount: unknown; price: unknown; note: unknown };

/** Runs an action as the wish's owner, on behalf of whoever pressed. */
export type RunAsOwner = (key: string, params: Record<string, unknown>, ownerId: string, payer: string) => Promise<{ success: boolean; error?: { code?: string; message?: string } }>;

/** Answers to one wish's suppliers go one after another, or two people pressing together would place the same one twice. */
const inOrder = <T>(ratsonId: string, work: () => Promise<T>): Promise<T> => inTurn(`suppliers-${ratsonId}`, work);

function send(ratsonId: string, ask: Pick<PlanAsk, 'id' | 'do' | 'round'> & { amount?: unknown; price?: unknown; track?: string; note?: unknown }): [string, Record<string, unknown>] {
  const base = { ratsonId, proposalId: ask.id };
  if (ask.do === 'approve') return ['acceptRatsonProposal', { ...base, expectRound: ask.round }];
  const figure = (v: unknown) => (typeof v === 'number' ? v : undefined);
  return ['counterRatsonProposal', { ...base, hours: figure(ask.amount), price: figure(ask.price), note: String(ask.note ?? ''), ...(ask.track ? { pricingTrack: ask.track } : {}) }];
}

/** Does it still answer what the supplier put before them? */
const stillAsked = (wish: WishRead, id: string, round: number): boolean => {
  const node = wish.proposals.find((n) => String(n.id) === id);
  return !!node && waitsForBuyers(wish.attrs, node) && standingWith(wish.attrs, node.attributes)?.round === round;
};

export type SupplierAnswer = { ok: true; plan: OpenedPlan } | { ok: false; reason: 'notFound' | 'gone' | 'changed' | 'failed' };

/** Someone who pays answers a supplier from the plan's page. */
export async function answerSupplier(key: string, step: SupplierStep, viewer: Viewer, deps: PlanDeps, run: RunAsOwner): Promise<SupplierAnswer> {
  const row = await planByKey(key, deps);
  const uid = viewer.uid ? String(viewer.uid) : null;
  if (!row?.ratsonId || !row.userId || !uid) return { ok: false, reason: 'notFound' };
  const { ratsonId, userId: ownerId } = row;
  return inOrder(ratsonId, async () => {
    const wish = await readWishFor(deps.strapi, ratsonId, deps.fetch);
    const payers = await jointPayers(deps.strapi, ratsonId, wish.attrs, deps.fetch);
    if (!payers.some((p) => p.userId === uid)) return { ok: false, reason: 'gone' };
    if (!stillAsked(wish, step.id, step.round)) return { ok: false, reason: 'changed' };
    const done = await run(...send(ratsonId, step), ownerId, uid);
    if (!done.success) {
      console.warn('[buyersSide] an answer to a supplier was refused:', done.error);
      return { ok: false, reason: done.error?.code === 'ROUND_MOVED' ? 'changed' : 'failed' };
    }
    const plan = await openPlan(key, viewer, deps);
    return plan ? { ok: true, plan } : { ok: false, reason: 'notFound' };
  });
}

/**
 * The answers that waited are given again. What the signatures now cover goes out; the
 * rest is held as it was, and nobody is told twice. Called after whatever may have covered them.
 */
export async function sendWaiting(ratsonId: string, by: string, deps: PlanDeps, run: RunAsOwner): Promise<void> {
  await inOrder(ratsonId, async () => {
    const wish = await readWishFor(deps.strapi, ratsonId, deps.fetch);
    const plan = await planBehind(deps.strapi, ratsonId, wish.attrs.ai_meta, deps.fetch);
    const asks = plan?.userId ? (planMeta(plan.state).asks ?? []) : [];
    for (const ask of asks) {
      if (!stillAsked(wish, ask.id, ask.round)) continue;
      const done = await run(...send(ratsonId, ask), plan!.userId!, by);
      if (!done.success) console.warn(`[buyersSide] the answer to proposal ${ask.id} still waits:`, done.error);
    }
  }).catch((e) => console.warn('[buyersSide] the waiting answers were not sent:', e));
}
