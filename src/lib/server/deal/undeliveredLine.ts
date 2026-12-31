/**
 * A part of a customer's deal that did not come (or not all of it): the mirror of
 * `fillOfferIntoDeal`, which grew the deal when somebody took the part.
 *
 * The line keeps what arrived. An at-cost deal costs less by what did not, since its
 * customer pays what the parts cost; a fixed-price deal does not move. A deal already
 * fully paid (every provider confirmed their money) is left as it is: money that changed
 * hands is not undone by arithmetic, and the rikma talks it over with the customer.
 *
 * Reopened, the missing part is an unassigned line again, so whoever takes it goes
 * through the customer's yes like any open part of the deal (`readOfferDeal`).
 */
import { linePrice, type QidRunner } from './offerDeal';
import { loadDealTracks } from '$lib/server/sheirut/dealTrack';

export interface DealLine {
  id: string;
  attributes: any;
  matanotId: string;
  sales: Array<{ sheirutId: string; quant: number; total: number; settled: boolean; clientIds: string[] }>;
  /** Filled in here: the deals that now cost less. */
  reduced: Array<{ sheirutId: string; clientIds: string[]; by: number }>;
}

const cents = (n: number) => Math.round(n * 100) / 100;

async function write(run: QidRunner, qid: string, vars: Record<string, unknown>) {
  const res = await run(qid, vars);
  if (res?.errors?.length) throw new Error(`${qid}: ${JSON.stringify(res.errors).slice(0, 300)}`);
  return res?.data ?? null;
}

export async function releaseDealLine(
  run: QidRunner,
  line: DealLine,
  a: {
    /** How much of the line did not come, 0–1. */
    share: number;
    byUnits: boolean;
    reopen: boolean;
    /** The spec of the need for a part; null when the line's own need opened again. */
    specId: string | null;
    now: Date;
  }
): Promise<void> {
  const la = line.attributes;
  const share = Math.min(1, Math.max(0, a.share));
  const quantity = Number(la.quantityPerUnit ?? 1) || 0;
  const price = Number(la.pricePerUnit) || 0;
  const part = (s: number) => (a.byUnits ? { quantityPerUnit: Number((quantity * s).toFixed(6)), pricePerUnit: price } : { quantityPerUnit: quantity, pricePerUnit: cents(price * s) });

  if (a.reopen && !a.specId) {
    await write(run, '415fillRecipeResource', { id: line.id, data: { assignedMember: null } });
  } else {
    await write(run, '415fillRecipeResource', { id: line.id, data: part(1 - share) });
    if (a.reopen) {
      const created = await write(run, '128createMatanotRecipeResource', {
        matanot: line.matanotId,
        pmash: a.specId,
        ...part(share),
        mode: 'createNew',
        notes: la.notes ?? '',
        publishedAt: a.now.toISOString()
      });
      const id = created?.createMatanotRecipeResource?.data?.id;
      if (id && la.atCustomer === true) await write(run, '415fillRecipeResource', { id: String(id), data: { atCustomer: true } });
    }
  }

  const less = linePrice('resource', la) * share;
  if (!(less > 0) || line.sales.length === 0) return;
  const tracks = await loadDealTracks(run, line.sales.map((s) => s.sheirutId));
  for (const sale of line.sales) {
    if (sale.settled || tracks[sale.sheirutId] === 'fixed') continue;
    const total = Math.max(0, cents(sale.total - less * sale.quant));
    await write(run, '213updateSheirut', { id: sale.sheirutId, data: { total, price: cents(total / (sale.quant || 1)) } });
    line.reduced.push({ sheirutId: sale.sheirutId, clientIds: sale.clientIds, by: cents(sale.total - total) });
  }
}
