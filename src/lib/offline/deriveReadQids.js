/**
 * Which qids the device read cache may keep (PLAN_DISTRIBUTED_EXECUTION, G1).
 *
 * Plain JS with no imports, so both `scripts/build-read-qids.mjs` (Node) and
 * the freeze test can run it over the real qids.js.
 *
 * A qid is kept only when its text is a single read operation:
 *   - it opens with `query` (or the anonymous `{ … }` shorthand), and
 *   - the word `mutation` appears nowhere in it.
 * And it is still left out when its id or its text touches a credential —
 * a token, a secret, a password, an API key, recovery or the vault. Those are
 * readable by the member online, but a copy that outlives the session on a
 * shared device is a different exposure, and none of them is what a page
 * needs to stay useful while the server is down.
 */

const SENSITIVE_ID = /token|secret|password|apikey|api_key|recovery|vault|invite|guardian/i;
const SENSITIVE_TEXT =
  /\b(password|resetPasswordToken|confirmationToken|secret|apiKey|apiKeys|keyHash|token|tokens|inviteToken)\b/;

/** Strip GraphQL `#` comments, so a comment cannot hide or fake an operation keyword. */
function stripComments(text) {
  return text
    .split('\n')
    .map((line) => {
      const i = line.indexOf('#');
      return i === -1 ? line : line.slice(0, i);
    })
    .join('\n');
}

/**
 * @param {string} id
 * @param {unknown} text
 * @returns {boolean}
 */
export function isReadQid(id, text) {
  if (typeof text !== 'string') return false;
  if (SENSITIVE_ID.test(id)) return false;
  const body = stripComments(text).trim();
  if (!body) return false;
  if (/\bmutation\b/.test(body)) return false;
  if (!(/^query\b/.test(body) || body.startsWith('{'))) return false;
  if (SENSITIVE_TEXT.test(body)) return false;
  return true;
}

/**
 * @param {Record<string, unknown>} qids
 * @returns {string[]} sorted ids
 */
export function deriveReadQids(qids) {
  return Object.keys(qids)
    .filter((id) => isReadQid(id, qids[id]))
    .sort();
}
