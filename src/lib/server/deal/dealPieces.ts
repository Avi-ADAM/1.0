/**
 * What a deal page shows beside the deal itself, read once in one place: what it
 * still owes (C-14), the open requests for more hours (C-14), the parts still open
 * in its rikma (C-19) and who confirmed receiving their part (C-19).
 *
 * The deal page and the deals bell (docs/inprogress/PLAN_SMART_NOTICES.md) both read
 * these, and they must read them the same way — a notice that says "waiting for
 * your signature" about an edit the page does not list would be a lie in one of
 * the two. Every piece is best-effort, as it always was on the page: a piece
 * that cannot be read is empty, never a broken page.
 */

import { loadDealDue, type LoadedDealDue, type QidRunner } from '$lib/server/sheirut/dealDue';
import { withCustomerParts } from '$lib/server/wish/payerShares';
import { readDealEdits, readDealRecipeEdits, type DealEditView, type DealRecipeView } from '$lib/sheirut/dealEdit';
import { readDealOffers } from '$lib/server/deal/dealOffers';
import type { DealOffersView } from '$lib/sheirut/dealOffers';
import { loadParts } from '$lib/server/deal/partsReceived';
import type { PartsView } from '$lib/sheirut/partsReceived';
import { partViaSplit, providerTransfers } from '$lib/sheirut/splitCarriage';
import { loadDealTrack } from '$lib/server/sheirut/dealTrack';
import { loadReceipt } from '$lib/server/deal/receipt';
import { loadAtCustomer, type LineKind } from '$lib/server/deal/atCustomer';
import { receiptView, type ReceiptView } from '$lib/sheirut/dealReceipt';

export interface DealPieces {
  due: LoadedDealDue | null;
  edits: DealEditView[];
  /** Open changes to what the deal's product is made of. */
  recipeEdits: DealRecipeView[];
  /** null when no part of the deal is open. */
  offers: DealOffersView | null;
  parts: PartsView | null;
  /** The deal's mission ids — the page reads progress updates by them. */
  missionIds: string[];
  /** A fixed-price deal's receipt (P6); null on at-cost. */
  receipt: ReceiptView | null;
}

export const NO_PIECES: DealPieces = { due: null, edits: [], recipeEdits: [], offers: null, parts: null, missionIds: [], receipt: null };

/** The unassigned lines of qid 417's answer — the ones a mark (§3.4) can apply to. */
function openLinesOf(res: any): Array<{ kind: LineKind; id: string }> {
  const product = (res?.data?.sheirut ?? res?.sheirut)?.data?.attributes?.matanot?.data?.attributes ?? {};
  const open = (rows: any[] | undefined, kind: LineKind) =>
    (rows ?? []).filter((l) => !l?.attributes?.assignedMember?.data?.id).map((l) => ({ kind, id: String(l.id) }));
  return [...open(product.matanot_recipe_missions?.data, 'mission'), ...open(product.matanot_recipe_resources?.data, 'resource')];
}

/**
 * `run`, asking each question once: what the deal owes and who was paid are both
 * worked out from qid 397, the slowest read here, and each used to ask for it.
 */
function askOnce(run: QidRunner): QidRunner {
  const asked = new Map<string, ReturnType<QidRunner>>();
  return (qid, vars) => {
    const key = `${qid} ${JSON.stringify(vars)}`;
    let answer = asked.get(key);
    if (!answer) asked.set(key, (answer = run(qid, vars)));
    return answer;
  };
}

export async function readDealPieces(ask: QidRunner, sheirutId: string, viewerId: string, tag = 'deal'): Promise<DealPieces> {
  const run = askOnce(ask);
  const warn = (what: string) => (e: unknown) => {
    console.warn(`[${tag}] could not read ${what}:`, e);
    return null;
  };

  // Who signs follows the deal's track (P3); a read that fails is atCost, and never throws.
  const track = loadDealTrack(run, sheirutId);

  const [due, offers, parts] = await Promise.all([
    loadDealDue(run, sheirutId)
      .then((d) => withCustomerParts(d, run))
      .catch(warn('what the deal owes')),
    run('417dealOpenOffers', { id: sheirutId })
      .then(async (res) => {
        const t = await track;
        const marks = t === 'fixed' ? await loadAtCustomer(run, openLinesOf(res)) : new Set<string>();
        const view = readDealOffers(res, String(viewerId), t, marks);
        return view.offers.length > 0 ? view : null;
      })
      .catch(warn('the open parts of the deal')),
    loadParts(run, sheirutId)
      .then((p): PartsView | null =>
        p
          ? {
              parts: p.parts,
              confirmed: p.confirmed,
              pending: p.pending,
              allConfirmed: p.allConfirmed,
              customerPaid: p.iTransferMoney,
              transfers: providerTransfers(p.carriage, p.parts),
              viaSplit: p.parts.filter((x) => partViaSplit(p.carriage, x.providerId)).map((x) => x.providerId)
            }
          : null
      )
      .catch(warn("the providers' confirmations"))
  ]);

  const missionIds = (due?.lines ?? [])
    .filter((l: any) => l.kind === 'mission' && l.missionId)
    .map((l: any) => String(l.missionId));

  let edits: DealEditView[] = [];
  if (due && missionIds.length > 0) {
    try {
      const res = await run('400dealEdits', { missions: missionIds });
      edits = readDealEdits(res, due.lines as any, (await track) === 'fixed' ? [] : due.customerIds, String(viewerId));
    } catch (e) {
      warn('the requests for more hours')(e);
    }
  }

  let recipeEdits: DealRecipeView[] = [];
  if (due) {
    try {
      const res = await run('dealRecipeEdits', { id: sheirutId });
      recipeEdits = readDealRecipeEdits(res, (await track) === 'fixed' ? [] : due.customerIds, String(viewerId));
    } catch (e) {
      warn('the changes to the recipe')(e);
    }
  }

  let receipt: ReceiptView | null = null;
  if ((await track) === 'fixed') {
    try {
      const r = await loadReceipt(run, sheirutId);
      receipt = r ? receiptView(r, String(viewerId)) : null;
    } catch (e) {
      warn('the receipt')(e);
    }
  }

  return { due: due ?? null, edits, recipeEdits, offers: offers ?? null, parts: parts ?? null, missionIds, receipt };
}
