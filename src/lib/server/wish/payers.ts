/**
 * The people who pay for one wish together, on the server
 * (docs/inprogress/PLAN_GROUP_BUYERS.md; the rules are `$lib/wish/payers`).
 *
 * `requirePayers` is the one gate: every action that turns to a supplier in the wish's
 * name, or closes its deal, calls it. An answer to a supplier who already spoke goes through
 * `./buyersSide` instead, which keeps it waiting rather than refusing it. A wish with one
 * payer passes both untouched.
 *
 * Failing to read is never "nobody else pays": it throws, and the action stops. Only a
 * backend without the field reads as no payers, because then nobody could have signed.
 * `GROUP_BUYERS=off` stops new joint payments and the gate; the deals already closed keep
 * dividing by what was signed.
 */

import crypto from 'crypto';
import { formatMoney } from '$lib/money/format.js';
import { buyersCanonical, payView, standingOf, type Payer, type PayView, type Standing } from '$lib/wish/payers.js';
import { plainText } from '$lib/wish/plainText.js';
import { planMark } from '$lib/wishPlan/link.js';
import type { PlanAsk } from '$lib/wishPlan/types.js';
import { ActionError } from '../actions/errors.js';
import { actionTranslator } from '../actions/actionErrors.js';
import { loadSession, type SessionRow, type StrapiLike } from '../assistant/session.js';
import { mintShareKey } from '../assistant/shareKey.js';
import { asService, groupBuyers, readPayers } from './payerShares.js';
import { asksOf, readSuppliers, type Invite, type Suppliers, type WishRead } from './suppliers.js';

type Ctx = { userId?: string; lang?: string; fetch?: typeof fetch };
type Attrs = Record<string, any>;

/** Where on the plan's page they do it. */
export const PAY_AT = '#plan-pay';
const MAX_PAYERS = 30;
const MAX_CEILING = 999_999_999;

/** Which version of the wish a payer signs. Not a secret: it only says whether two are the same. */
export const buyersVersion = (attrs: Attrs): string => 'b1:' + crypto.createHash('sha256').update(buyersCanonical(attrs)).digest('base64url').slice(0, 22);

/** The plan behind a wish, which its payers came by. */
export async function planBehind(strapi: StrapiLike, ratsonId: string, aiMeta: unknown, fetchFn?: typeof fetch): Promise<SessionRow | null> {
  const mark = planMark(aiMeta);
  const row = mark && (await loadSession(strapi, mark.session, fetchFn));
  return row?.state.plan && row.ratsonId === String(ratsonId) ? row : null;
}

/** Where on the plan's page its payers sign. Null once the link ended. */
export const payPathOf = (row: SessionRow | null): string | null =>
  row?.shareExpiresAt ? `/plan/${mintShareKey(row.id, row.shareExpiresAt)}${PAY_AT}` : null;

/** The people who pay for it together; empty when one person does, as always was. */
export async function jointPayers(strapi: StrapiLike, ratsonId: string, attrs: Attrs, fetchFn?: typeof fetch): Promise<Payer[]> {
  // They join by the plan's link, so a wish with no plan has one payer.
  if (!groupBuyers() || !planMark(attrs.ai_meta)) return [];
  const payers = await readPayers(asService(strapi, fetchFn), ratsonId);
  return payers && payers.length > 1 ? payers : [];
}

export async function readWishFor(strapi: StrapiLike, ratsonId: string, fetchFn?: typeof fetch): Promise<WishRead> {
  const res = await strapi.execute('105queryRatsonWithProposals', { id: String(ratsonId) }, undefined, fetchFn);
  if (!res?.data) throw new Error('Could not read the wish');
  return { attrs: res.data.ratson?.data?.attributes ?? {}, proposals: res.data.ratsonProposals?.data ?? [] };
}

/** Why it stops, said to whoever pressed. */
export function notReady(standing: Pick<Standing, 'waiting' | 'short'>, attrs: Attrs, lang?: string): ActionError {
  const { waiting, short } = standing;
  const t = actionTranslator(lang);
  return new ActionError(
    'PAYERS_NOT_READY',
    waiting.length
      ? t('server.error.payersWaiting', { names: waiting.map((p) => p.user.username).join(', ') })
      : t('server.error.payersShort', { amount: formatMoney(short, attrs.entryCurrency ?? 'ILS', lang ?? 'he') }),
    { waiting: waiting.length, short }
  );
}

/**
 * Stop unless everyone who pays stands behind this: they signed the version that stands,
 * and their ceilings reach what it may cost, with whoever is about to be asked (`next`).
 * A number is the price itself, for closing. Returns the payers; empty when there is one.
 */
export async function requirePayers(strapi: StrapiLike, context: Ctx, ratsonId: string, attrs: Attrs, next?: number | Invite): Promise<Payer[]> {
  const payers = await jointPayers(strapi, ratsonId, attrs, context.fetch);
  if (!payers.length) return [];
  let upTo: number | null;
  if (typeof next === 'number') upTo = next;
  else {
    const [wish, row] = await Promise.all([readWishFor(strapi, ratsonId, context.fetch), planBehind(strapi, ratsonId, attrs.ai_meta, context.fetch)]);
    upTo = (await readSuppliers(strapi, wish, row?.state ?? null, context.fetch)).cost(next);
  }
  const standing = standingOf(payers, buyersVersion(attrs), upTo);
  if (!standing.ready) throw notReady(standing, attrs, context.lang);
  return payers;
}

/**
 * A ready product is still bought in one person's name, and its deal knows one customer. Asked
 * for by several, it would leave that one person owing all of it, so it is not asked for.
 */
export async function requireOnePayer(strapi: StrapiLike, context: Ctx, ratsonId: string, attrs: Attrs): Promise<void> {
  if ((await jointPayers(strapi, ratsonId, attrs, context.fetch)).length) {
    throw new ActionError('PAYERS_PRODUCT', actionTranslator(context.lang)('server.error.payersProduct'));
  }
}

/**
 * What is bought changed. Who made the change stands behind it; whoever else had signed
 * is asked to sign again, once, until they do. Never fails the change itself: an old
 * signature stops counting by itself, because it is on another version.
 */
export async function signaturesFollow(strapi: StrapiLike, context: Ctx, ratsonId: string, before: Attrs, after: Attrs, by: 'owner' | 'editor' = 'owner'): Promise<void> {
  if (!groupBuyers() || !planMark(after.ai_meta)) return;
  const [was, now] = [buyersVersion(before), buyersVersion(after)];
  if (was === now) return;
  try {
    const signed = ((await readPayers(asService(strapi, context.fetch), ratsonId)) ?? []).filter((p) => p.signed === was);
    const own = by === 'owner' ? signed.find((p) => p.userId === String(context.userId)) : undefined;
    if (own) await strapi.execute('499updateWishPayer', { id: own.id, data: { signedVersion: now } }, undefined, context.fetch);
    const uids = signed.filter((p) => p !== own).map((p) => p.userId);
    if (!uids.length) return;
    const path = payPathOf(await planBehind(strapi, ratsonId, after.ai_meta, context.fetch));
    if (!path) return;
    const { planTeller } = await import('../wishPlan/tell.js');
    planTeller(context.fetch ?? fetch, context.userId, context.lang)({ kind: 'pay', what: 'sign', uids, path, title: String(after.name ?? '') });
  } catch (e) {
    console.warn('[payers] the payers were not asked to sign again:', e);
  }
}

// ── joining, signing, leaving ───────────────────────────────────────────────

/** `ownerId` = the wish's owner: their first signature is what opens the joint payment. */
export interface PayScene extends WishRead {
  ratsonId: string;
  ownerId: string | null;
  /** Read only once somebody pays: it takes a query of its own. */
  suppliers: () => Promise<Suppliers>;
  /** Answers to suppliers that wait for signatures. */
  asks: PlanAsk[];
}

export type PayStep = { do: 'sign'; ceiling: unknown; version: unknown } | { do: 'leave' } | { do: 'without'; id: unknown };
export type PayError = 'unavailable' | 'notOpen' | 'full' | 'ceiling' | 'changed' | 'notAlone' | 'signed' | 'notOwner' | 'gone' | 'failed';
/** `ready`: from this step on nothing is missing, so suppliers can be asked. */
export type PayDone = { did: 'signed' | 'ready' | 'left' | 'without'; who: string; userId: string; ready: boolean };

export async function takePayStep(strapi: StrapiLike, scene: PayScene, step: PayStep, uid: string, now: Date, fetchFn?: typeof fetch): Promise<PayDone | { reason: PayError }> {
  const run = asService(strapi, fetchFn);
  const payers = groupBuyers() ? await readPayers(run, scene.ratsonId) : null;
  if (!payers) return { reason: 'unavailable' };
  const version = buyersVersion(scene.attrs);
  const readyWith = async (them: Payer[]) => standingOf(them, version, (await scene.suppliers()).cost()).ready;
  const isOwner = uid === scene.ownerId;
  const mine = payers.find((p) => p.userId === uid);
  const write = async (qid: string, vars: Record<string, unknown>, field: string) => {
    const res = await run(qid, vars);
    return !!res?.data?.[field]?.data?.id;
  };
  const end = async (p: Payer, did: 'left' | 'without'): Promise<PayDone | { reason: PayError }> => {
    if (!(await write('499updateWishPayer', { id: p.id, data: { status_share: 'left', leftAt: now.toISOString() } }, 'updateRatsonShare'))) return { reason: 'failed' };
    // Whoever is left may have been waiting for this one alone.
    const left = payers.filter((x) => x.id !== p.id);
    return { did, who: p.user.username, userId: p.userId, ready: left.length > 0 && (await readyWith(left)) };
  };

  if (step.do === 'leave') {
    if (!mine) return { reason: 'gone' };
    // Whoever opened it is the buyers' side towards everyone; without them there is nobody to ask suppliers.
    if (isOwner && payers.length > 1) return { reason: 'notAlone' };
    return end(mine, 'left');
  }

  if (step.do === 'without') {
    if (!isOwner) return { reason: 'notOwner' };
    const other = payers.find((p) => p.id === String(step.id) && p.userId !== uid);
    if (!other) return { reason: 'gone' };
    // Someone who stands behind what is bought is not put out of it.
    if (other.signed === version) return { reason: 'signed' };
    return end(other, 'without');
  }

  if (!isOwner && !payers.some((p) => p.userId === scene.ownerId)) return { reason: 'notOpen' };
  // What they read is what they sign.
  if (step.version !== version) return { reason: 'changed' };
  const ceiling = typeof step.ceiling === 'number' ? Math.round(step.ceiling * 100) / 100 : NaN;
  // The owner may organise it without paying a part.
  if (!(ceiling <= MAX_CEILING) || ceiling < 0 || (ceiling === 0 && !isOwner)) return { reason: 'ceiling' };
  if (!mine && payers.length >= MAX_PAYERS) return { reason: 'full' };

  const signature = { maxContribution: ceiling, signedVersion: version };
  const at = now.toISOString();
  const saved = mine
    ? await write('499updateWishPayer', { id: mine.id, data: signature }, 'updateRatsonShare')
    : await write(
        '498createWishPayer',
        {
          data: {
            ...signature,
            ratson: scene.ratsonId,
            users_permissions_user: uid,
            role: isOwner ? 'initiator' : 'joiner',
            status_share: 'active',
            joinedAt: at,
            publishedAt: at
          }
        },
        'createRatsonShare'
      );
  if (!saved) return { reason: 'failed' };
  const after = (await readPayers(run, scene.ratsonId)) ?? [];
  const ready = after.length > 1 && (await readyWith(after));
  return { did: ready ? 'ready' : 'signed', who: after.find((p) => p.userId === uid)?.user.username ?? '', userId: uid, ready };
}

/** Undefined: nobody opened a joint payment here, and this is not the owner, who may. */
export async function viewPayers(strapi: StrapiLike, scene: PayScene, viewer: { uid: string | null; owner: boolean }, fetchFn?: typeof fetch): Promise<PayView | undefined> {
  if (!groupBuyers()) return undefined;
  const payers = await readPayers(asService(strapi, fetchFn), scene.ratsonId);
  if (!payers || (!payers.length && !viewer.owner)) return undefined;
  const { attrs, ownerId } = scene;
  const suppliers = await scene.suppliers();
  const place = attrs.location_hint || (attrs.location ?? []).find((l: any) => l?.location_hint)?.location_hint;
  const terms: PayView['terms'] = {
    name: String(attrs.name ?? ''),
    text: plainText(attrs.longDes || attrs.desc),
    from: attrs.startDate ?? null,
    to: attrs.finnishDate ?? null,
    place: String(place ?? ''),
    online: attrs.isOnline === true
  };
  const version = buyersVersion(attrs);
  const view = payView(payers, { version, high: suppliers.cost(), terms, ownerId }, viewer);
  if (payers.length < 2 || !view.people) return view;
  return { ...view, asks: await asksOf(strapi, scene.ratsonId, scene, { suppliers, payers, version, asks: scene.asks, uid: viewer.uid }, fetchFn) };
}
