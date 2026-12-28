/**
 * Totals for a needed resource (`open_mashaabim` / `pmash`).
 *
 * The same arithmetic used to live inline in `mashmam.svelte`, mutating the
 * Strapi nodes it was handed (`meData[i].total = …`). It is pure here so the
 * open-for-partners board, the create page and any future consumer agree on
 * one answer; the arithmetic itself is the books' ($lib/resources/value).
 *
 * `price` is what the rikma expects to pay; `easy` is the ceiling it is willing
 * to count for that resource inside the rikma (שווי מקסימלי). Time-based kinds
 * multiply both by the units and by the number of cycles between the two scheduled dates.
 */

import { isTimed } from './kinds';
import { resourcePeriods, resourceUnits, resourceValue } from './value';

export type OpenResourceTotals = {
  kind: string | null;
  /** Cycles between the scheduled dates — days for `daily`, months for `monthly`, years for `yearly`. */
  cycles: number | null;
  cycleUnit: 'daily' | 'monthly' | 'yearly' | null;
  /** Units, for `perUnit`; for `daily` / `monthly` / `yearly` when there is more than one. */
  quantity: number | null;
  price: number | null;
  maxPrice: number | null;
  total: number | null;
  maxTotal: number | null;
  /** Whether the start/end dates are meaningful for this kind. */
  hasPeriod: boolean;
};

type ResourceAttrs = {
  kindOf?: string | null;
  price?: number | string | null;
  easy?: number | string | null;
  hm?: number | string | null;
  sqadualed?: string | null;
  sqadualedf?: string | null;
} | null | undefined;

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'string' ? Number(v) : (v as number);
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
}

export function openResourceTotals(attrs: ResourceAttrs): OpenResourceTotals {
  const kind = attrs?.kindOf ?? null;
  const price = num(attrs?.price);
  const maxPrice = num(attrs?.easy);
  const quantity = num(attrs?.hm);
  const terms = { kindOf: kind, units: quantity, start: attrs?.sqadualed, end: attrs?.sqadualedf };
  const worth = (each: number | null): number | null => (each === null ? null : resourceValue({ ...terms, price: each }));

  if (isTimed(kind)) {
    const cycles = resourcePeriods(terms);
    const units = resourceUnits(terms);
    return {
      kind,
      cycles,
      cycleUnit: kind,
      quantity: units === 1 ? null : units,
      price,
      maxPrice,
      // Without both dates there is no period to multiply by — the per-cycle
      // price is all we can honestly show.
      total: cycles === null ? null : worth(price),
      maxTotal: cycles === null ? null : worth(maxPrice),
      hasPeriod: true
    };
  }

  if (kind === 'perUnit') {
    return {
      kind,
      cycles: null,
      cycleUnit: null,
      quantity,
      price,
      maxPrice,
      total: quantity === null ? null : worth(price),
      maxTotal: quantity === null ? null : worth(maxPrice),
      hasPeriod: false
    };
  }

  // 'rent' is a one-off price for a period; 'total' and anything unrecognised
  // are one-off prices with no period.
  return {
    kind,
    cycles: null,
    cycleUnit: null,
    quantity: null,
    price,
    maxPrice,
    total: price,
    maxTotal: maxPrice,
    hasPeriod: kind === 'rent'
  };
}
