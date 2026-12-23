import { defineParams } from '@sveltejs/kit/params';
import { match as guideSection } from '$lib/paramMatchers/guideSection.js';
import { match as howtoTopic } from '$lib/paramMatchers/howtoTopic.js';
import { match as integer } from '$lib/paramMatchers/integer.js';
import { match as votekind } from '$lib/paramMatchers/votekind.js';

/**
 * A matcher hands the page the segment itself, as text: nothing here parses.
 * `undefined` means "this route does not match".
 *
 * @param {(param: string) => boolean} match
 */
const keep = (match) => (/** @type {string} */ param) => (match(param) ? param : undefined);

/** The matchers behind `[id=integer]`, `[kind=votekind]`, … in src/routes. */
export const params = defineParams({
  guideSection: keep(guideSection),
  howtoTopic: keep(howtoTopic),
  integer: keep(integer),
  votekind: keep(votekind)
});
