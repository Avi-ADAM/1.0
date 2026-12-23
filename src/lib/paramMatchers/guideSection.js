import { sectionBySlug } from '$lib/guide/registry.js';

/**
 * A chapter of the full guide: `/guid/map`, `/guid/whats-new`, … Anything else
 * under /guid that is not a route of its own (`how`, `ai`) is a 404.
 *
 * @param {string} param
 * @returns {boolean}
 */
export function match(param) {
  return sectionBySlug(param) !== null;
}
