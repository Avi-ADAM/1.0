// The numbers a signature on work hours stands behind — V1 of
// docs/inprogress/PLAN_VALUE_LEDGER.md, format: SPEC_CONSENT_FORMAT §6.8.
//
// A yes on a Finiapruval used to say only "yes, on round 2": how many hours, at
// what value, was Strapi's to tell. `terms` puts the numbers inside the signature.
//
// A device signs what its member SAW, never a number the server hands back after
// the click. So the terms are built from the screen (`ShownWork`) and signed only
// when the server recorded the same ones (`RecordedWork`). When they differ — a
// counter landed between the render and the click — the vote is signed without
// terms, as before V1: the vote is real, but it is no evidence for a number.
//
// Pure: no browser, no fetch.

import { roundHours, workValue } from '$lib/timers/precision';

export type WorkTerms = {
  /** whole minutes — an integer, so no fraction enters the signed bytes */
  minutes: number;
  /** value of an hour, as the approval carries it (the rikma's currency) */
  perhour: number;
  /** minutes × perhour in agorot, a decimal string, in the rikma's currency */
  amount: string;
};

/** What the member's screen showed when they pressed. */
export type ShownWork = { hours?: unknown; perhour?: unknown };
/** What the server says it recorded (`result.terms`). */
export type RecordedWork = { hours?: unknown; perhour?: unknown };

const num = (x: unknown): number | null => {
  if (x === null || x === undefined || x === '') return null;
  const n = Number(x);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

/** null when a number is missing: a partial claim is not a claim. */
export function workTerms(hours: unknown, perhour: unknown): WorkTerms | null {
  const h = num(hours);
  const rate = num(perhour);
  if (h === null || rate === null) return null;
  const agorot = Math.round(workValue(h, rate) * 100);
  if (!Number.isSafeInteger(agorot)) return null;
  return { minutes: Math.round(roundHours(h) * 60), perhour: rate, amount: String(agorot) };
}

/** The terms to sign for a vote, a counter or a report: shown and recorded agree. */
export function agreedTerms(
  shown: ShownWork | null | undefined,
  recorded: RecordedWork | null | undefined
): WorkTerms | undefined {
  const s = workTerms(shown?.hours, shown?.perhour);
  const r = workTerms(recorded?.hours, recorded?.perhour);
  if (!s || !r) return undefined;
  return s.minutes === r.minutes && s.perhour === r.perhour && s.amount === r.amount ? s : undefined;
}

/**
 * Finishing a mission files only the hours no timer save filed before
 * (`hoursStillToFile`), usually zero, while the member's screen shows the
 * mission's whole total. So the device signs the recorded remainder as long as it
 * is at the shown value and no more than the total the member reported.
 */
export function finishTerms(
  shown: ShownWork | null | undefined,
  recorded: RecordedWork | null | undefined
): WorkTerms | undefined {
  const s = workTerms(shown?.hours, shown?.perhour);
  const r = workTerms(recorded?.hours, recorded?.perhour);
  if (!s || !r) return undefined;
  return s.perhour === r.perhour && r.minutes <= s.minutes ? r : undefined;
}
