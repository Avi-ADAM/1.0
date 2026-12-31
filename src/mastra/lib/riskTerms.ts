/**
 * How the tools that read missions and resources say the risk premium
 * ($lib/missions/riskRate): the value as it counts, and what of it is for the
 * risk - only when one was agreed, so an agent never reports a zero premium.
 */
import { riskPart } from '../../lib/missions/riskRate';
import { standingPrice } from '../../lib/resources/value';

const positive = (v: unknown): number | null => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** A mission row's `perhour` / `baseRate`. */
export function hourTerms(a: { perhour?: unknown; baseRate?: unknown } | null | undefined): {
  hourlyRate: number | null;
  riskPerHour?: number;
} {
  const risk = riskPart(a?.perhour, a?.baseRate);
  return { hourlyRate: positive(a?.perhour), ...(risk > 0 ? { riskPerHour: risk } : {}) };
}

/** A rikma's resource row, `price` / `easy`, per unit or period by its kind. */
export function priceTerms(a: { price?: unknown; easy?: unknown } | null | undefined): {
  value: number | null;
  riskPrice?: number;
} {
  const value = positive(standingPrice({ easy: a?.easy, price: a?.price }));
  const risk = riskPart(value, a?.price ?? null);
  return { value, ...(risk > 0 ? { riskPrice: risk } : {}) };
}

/** For a tool's description. */
export const HOUR_RISK_NOTE =
  'hourlyRate is the whole agreed value of an hour; riskPerHour, when present, is the part of it that is a risk premium (תוספת סיכון) - already inside hourlyRate, never add it again.';
export const PRICE_RISK_NOTE =
  "A resource's value is the whole agreed value (per day / month / year / unit by its kind); riskPrice, when present, is the part of it that is a risk premium - already inside value.";
