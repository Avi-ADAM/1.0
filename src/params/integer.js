/**
 * Route param matcher for a numeric Strapi id.
 *
 * `/project/[id]` passed whatever followed `/project/` straight to Strapi.
 * Visitors (and crawlers following a rikma's bare `linkToWebsite`, which an
 * `<a href>` read as a relative path) arrived at `/project/snakegadget.com`,
 * `/project/.env` and the like; Strapi answered "invalid input syntax for type
 * integer" and the page still came back 200 with an empty rikma. With this
 * matcher such a path matches no route, so SvelteKit answers 404 without a
 * single query.
 *
 * @param {string} param
 * @returns {boolean}
 */
export function match(param) {
  return /^[1-9]\d{0,9}$/.test(param);
}
