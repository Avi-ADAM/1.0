import { topicBySlug } from '$lib/guide/registry.js';

/**
 * One "How do I…?" question: `/guid/how/open-rikma`, `/guid/how/timer`, …
 *
 * @param {string} param
 * @returns {boolean}
 */
export function match(param) {
  return topicBySlug(param) !== null;
}
