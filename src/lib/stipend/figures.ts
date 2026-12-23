import type { StipendFigures } from '$lib/consent/specs/valueTerms';
import { computeStipendEquity } from './computeStipendEquity';
import type { StipendMode } from './types';

/** The two people and the agreed terms, as every stipend card carries them. */
export type StipendDeal = {
  funderId?: string | null;
  recipientId?: string | null;
  mode?: StipendMode | string | null;
  costShare?: number | null;
  equityMultiplier?: number | null;
};

/**
 * What a payment of `paid` does to the two sides: `computeStipendEquity` for the sum on
 * the screen, also when it was typed there. The card shows these numbers and the
 * device signs them ($lib/consent/specs/valueTerms).
 */
export function stipendFigures(
  deal: StipendDeal | null | undefined,
  paid: number
): StipendFigures & { paid: number; credit: number; debit: number } {
  const lines = computeStipendEquity(paid, {
    mode: (deal?.mode ?? 'equity') as StipendMode,
    costShare: deal?.costShare ?? undefined,
    equityMultiplier: deal?.equityMultiplier ?? undefined
  });
  return {
    funder: deal?.funderId,
    recipient: deal?.recipientId,
    paid,
    credit: lines.equityCredit,
    debit: lines.equityDebit
  };
}
