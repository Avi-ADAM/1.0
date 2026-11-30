/**
 * What a business owner came to 1lev1 for, asked once on the import screens
 * (/onboard/business/url and /describe) before the site is read.
 *
 * The draft used to guess. A SaaS company that came to recruit reseller
 * agencies got an internal dev backlog assigned to its founder, because the
 * planner was only ever asked "what does this business need" — never "what
 * does it want from a partnership platform". The answer steers three things:
 * the "who it is for" text, which fronts the starter plan opens, and which
 * rows are the owner's own work versus openings published for others.
 *
 * Pure and shared by the browser and the VPS endpoint.
 */

/** @typedef {'partners' | 'team' | 'customers' | 'unsure'} ImportGoal */

/** @type {readonly ImportGoal[]} */
export const IMPORT_GOALS = ['partners', 'team', 'customers', 'unsure'];

/**
 * @param {unknown} raw
 * @returns {ImportGoal}
 */
export function pickImportGoal(raw) {
  const v = String(raw ?? '').toLowerCase();
  return /** @type {readonly string[]} */ (IMPORT_GOALS).includes(v) ? /** @type {ImportGoal} */ (v) : 'unsure';
}
