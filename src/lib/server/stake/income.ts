/**
 * A partner rikma's share arrived → it is that rikma's income
 * (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §1.3).
 *
 * One `Sale` in the partner rikma: no product, `isStakeIncome`, held by the member who took it
 * on themselves to receive the money, `source_project` = the rikma it came from. From there it
 * is ordinary income — it waits in "to be split" and the partner's own split divides it by its
 * own ledger. It is written only when the transfer settles, so nothing is counted before the
 * money was confirmed.
 *
 * Keyed by the transfer (`externalId`), so recording it twice finds the first.
 */

import { dateField, enumField, fields, gqlStr, numField, run, strField, type Exec } from '$lib/server/archive/gql.js';
import { convertEntry } from '$lib/server/money/normalizeEntry.js';
import { serverRates } from '$lib/server/fx/index.js';
import { rikmaCurrency } from '$lib/money/resolve.js';
import type { CurrencyCode } from '$lib/money/currencies.js';
import type { FxTable } from '$lib/money/convert.js';
import type { TransferState } from '$lib/money/transfer/state';
import type { HalukaTransfer } from '$lib/server/money/transfer';
import { buildStakeIncomeNote } from '$lib/stake/income';

export interface StakeIncomeResult {
  saleId: string | null;
  partnerId: string;
  /** What entered the partner's books, in its own currency. */
  amount: number;
  currency: CurrencyCode;
  /** The transfer already had its income recorded. */
  already: boolean;
}

export const stakeIncomeKey = (halukaId: string | number) => `stake-income:${halukaId}`;

/** The income already recorded for these transfers: haluka id → sale id. */
export async function recordedStakeIncome(exec: Exec, halukaIds: readonly string[]): Promise<Record<string, string>> {
  if (!halukaIds.length) return {};
  const data = await run(
    exec,
    `{ sales(filters: { externalId: { in: [${halukaIds.map((id) => gqlStr(stakeIncomeKey(id))).join(', ')}] } }, pagination: { limit: ${halukaIds.length} }) { data { id attributes { externalId } } } }`,
    'stakeIncome:recorded'
  );
  const out: Record<string, string> = {};
  for (const s of data?.sales?.data ?? []) {
    const id = String(s.attributes?.externalId ?? '').slice(stakeIncomeKey('').length);
    if (id) out[id] = String(s.id);
  }
  return out;
}

/**
 * Record the income of one settled share. Null when there is nothing to record: nothing arrived,
 * or nobody holds it. Throws when the money's currency cannot be converted today — a number in the
 * wrong currency would corrupt every sum it joins, and the caller can record it again later.
 */
export async function recordStakeIncome(
  exec: Exec,
  h: HalukaTransfer,
  state: TransferState,
  now = Date.now(),
  rates: () => Promise<FxTable | null> = serverRates
): Promise<StakeIncomeResult | null> {
  if (!h.receiveProjectId || h.isSiteShare || !h.receiverId || state.status !== 'settled') return null;
  const paid = Math.round(Number(state.receivedAmount ?? 0) * 100) / 100;
  if (!(paid > 0)) return null;

  const from = rikmaCurrency({ currencyCode: h.currency });
  const to = rikmaCurrency({ currencyCode: h.receiveCurrency });
  const entry = convertEntry({ in: paid }, from, to, from === to ? null : await rates());
  const amount = entry.values.in ?? 0;

  const known = (await recordedStakeIncome(exec, [h.id]))[h.id];
  if (known) return { saleId: known, partnerId: h.receiveProjectId, amount, currency: to, already: true };

  const at = new Date(now);
  const created = await run(
    exec,
    `mutation { createSale(data: { ${fields(
      strField('project', h.receiveProjectId),
      strField('source_project', h.projectId),
      strField('users_permissions_user', h.receiverId),
      strField('reporter', h.receiverId),
      'isStakeIncome: true',
      numField('in', amount),
      strField('entryCurrency', entry.entryCurrency),
      numField('entryRate', entry.entryRate),
      dateField('date', at),
      // The holder's own word that the money is with them, or their silence once it was marked sent.
      enumField('holderStatus', state.settledBy === 'receiver' ? 'self' : 'confirmed', ['self', 'confirmed']),
      state.settledBy === 'silence' ? 'confirmedBy: timeout' : null,
      dateField('receivedConfirmedAt', at),
      strField('externalId', stakeIncomeKey(h.id)),
      strField(
        'note',
        buildStakeIncomeNote({
          fromProjectId: h.projectId ?? '',
          fromName: h.projectName,
          tosplitId: h.tosplitId,
          halukaId: h.id,
          paid,
          currency: from
        })
      ),
      dateField('publishedAt', at)
    )} }) { data { id } } }`,
    'stakeIncome:create'
  );
  const saleId = created?.createSale?.data?.id ? String(created.createSale.data.id) : null;
  if (!saleId) throw new Error(`stake income of haluka ${h.id} was not created`);
  return { saleId, partnerId: h.receiveProjectId, amount, currency: to, already: false };
}
