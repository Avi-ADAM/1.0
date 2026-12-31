/**
 * The risk premium on a mission's hourly value (docs/inprogress/PLAN_COVER_THEN_SURPLUS.md §11).
 *
 * `perhour` is the whole agreed value of an hour, risk included, so every split,
 * share and total goes on reading it alone. `baseRate` only says how much of it
 * the hour would be worth without the risk; null (every mission before this
 * field) = no premium was agreed. The premium is what is between them.
 */

const num = (v: unknown): number | null => {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Agorot, so 200.1 − 100 does not read as 100.10000000000001. */
const cents = (n: number) => Math.round(n * 100) / 100;

/** How much of an hour's value is for the risk. 0 = none was agreed. */
export function riskPart(perhour: unknown, baseRate: unknown): number {
  const per = num(perhour);
  const base = num(baseRate);
  if (per == null || base == null || base < 0 || base >= per) return 0;
  return cents(per - base);
}

/** `baseRate` as a mission stores it: null unless there really is a premium. */
export function storedBase(perhour: unknown, baseRate: unknown): number | null {
  return riskPart(perhour, baseRate) > 0 ? num(baseRate) : null;
}

/**
 * A draft keeps the two numbers apart, as they are typed: the hour without the
 * risk, and what is added for it. Together they are the `perhour` / `baseRate`
 * a mission stores. Null when neither was said.
 */
export function withRisk(base: unknown, risk: unknown): { perhour: number; baseRate: number | null } | null {
  const b = num(base);
  const r = num(risk);
  if (r == null || r <= 0) return b == null ? null : { perhour: b, baseRate: null };
  const perhour = cents((b ?? 0) + r);
  return { perhour, baseRate: storedBase(perhour, b ?? 0) };
}

/**
 * A new hourly value agreed without a word about the risk: the premium stays the
 * same sum, and the rest of the value moves. A value too small to hold the
 * premium has none.
 */
export function carryRisk(before: Rate, perhour: unknown): number | null {
  const per = num(perhour);
  const risk = riskPart(before.perhour, before.baseRate);
  if (per == null || risk === 0 || risk > per) return null;
  return cents(per - risk);
}

export type Rate = { perhour?: unknown; baseRate?: unknown };

/**
 * The `baseRate` that stands after a negotiation round. A round that names a
 * base decides it (a base equal to the value is how a round takes the premium
 * off); one that moves only the value keeps the premium as it was.
 */
export function baseAfterRound(mission: Rate, round: Rate | null | undefined): number | null {
  const per = round?.perhour ?? mission.perhour;
  if (round?.baseRate != null) return storedBase(per, round.baseRate);
  return round?.perhour != null ? carryRisk(mission, per) : storedBase(per, mission.baseRate);
}
