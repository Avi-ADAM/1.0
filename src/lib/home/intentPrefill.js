/**
 * The homepage's one field, handed to the page that answers it.
 *
 * The hero asks "what's going on?" with three explicit chips — need, build,
 * business — and each sends the sentence to a public page that already does
 * that job: the wish composer, the /vision sketch, the supplier card. The text
 * travels in sessionStorage, never the URL, so a wish does not land in a
 * server log or a shared link (the same rule as WISH_PREFILL_KEY).
 *
 * No intent is guessed by a model: the visitor picks the chip. An explicit
 * choice is cheaper, instant, and honest about where they are going.
 */
import { WISH_PREFILL_KEY } from '$lib/concierge/wishDraft.js';

/** Read once by VisionDemo (/vision#try). */
export const VISION_PREFILL_KEY = 'visionPrefill';
/** Read once by /join/supplier — or, for a member it sends on to
 *  /onboard/business, by that page's url / describe step. */
export const SUPPLIER_PREFILL_KEY = 'supplierPrefill';

/** @typedef {'need' | 'build' | 'business'} Intent */

/** @type {Intent[]} */
export const INTENTS = ['need', 'build', 'business'];

/** @type {Record<Intent, { key: string, href: string }>} */
export const INTENT_ROUTES = {
  need: { key: WISH_PREFILL_KEY, href: '/wish/new' },
  build: { key: VISION_PREFILL_KEY, href: '/vision#try' },
  business: { key: SUPPLIER_PREFILL_KEY, href: '/join/supplier' }
};

/** Longest sentence the field takes; the pages it feeds accept more. */
export const INTENT_MAX = 280;

/** @returns {Storage | null} */
function session() {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    // Private mode / blocked site data throws on the accessor itself.
    return null;
  }
}

/**
 * Leave `text` for the page behind `key`. Blank text clears it, so an old
 * sentence never resurfaces after the visitor emptied the field.
 *
 * @param {string} key
 * @param {string} text
 */
export function stashPrefill(key, text) {
  const s = session();
  if (!s) return;
  const value = String(text ?? '').trim().slice(0, INTENT_MAX);
  try {
    if (value) s.setItem(key, value);
    else s.removeItem(key);
  } catch {
    // storage full or blocked — the page simply opens empty
  }
}

/**
 * Take (read and remove) what the homepage left. Read once, so a reload or a
 * second visit starts clean.
 *
 * @param {string} key
 * @returns {string}
 */
export function takePrefill(key) {
  const s = session();
  if (!s) return '';
  try {
    const value = s.getItem(key) ?? '';
    if (value) s.removeItem(key);
    return value.trim();
  } catch {
    return '';
  }
}

/**
 * Look without taking: a page that only decides where the text goes (the
 * member's /onboard/business choice screen) leaves it for the step that uses it.
 *
 * @param {string} key
 * @returns {string}
 */
export function peekPrefill(key) {
  const s = session();
  if (!s) return '';
  try {
    return (s.getItem(key) ?? '').trim();
  } catch {
    return '';
  }
}

/**
 * Whether a sentence is really a link to a website — the supplier page then
 * opens on its "from a link" tab instead of "in your words".
 *
 * @param {string} text
 */
export function looksLikeUrl(text) {
  const v = String(text ?? '').trim();
  if (!v || /\s/.test(v)) return false;
  return /^(https?:\/\/)?[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/i.test(v);
}
