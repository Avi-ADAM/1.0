import { isCacheableQid, servesFromCache, stableStringify } from '$lib/offline/readCachePolicy';
import { copyKey, recallRead, rememberRead, serverAnswered, showingCopy } from '$lib/offline/readCache';

/**
 * @typedef {import('$lib/types/strapiTypes').StrapiResponse} StrapiResponse
 * @typedef {import('$lib/types/strapiTypes').StrapiEntity} StrapiEntity
 * @typedef {import('$lib/types/strapiTypes').StrapiCollection} StrapiCollection
 */

const NODE_URL = import.meta.env.VITE_NURL

/**
 * Send a GraphQL query to the Strapi server via the API endpoint.
 * 
 * This is the primary utility for making GraphQL requests to the Strapi backend.
 * It wraps the fetch API and handles the request/response flow for GraphQL queries.
 * 
 * @template [T=any] - The expected response type (should be a StrapiResponse type)
 * 
 * @param {Record<string, any>} [arg={}] - GraphQL query variables (e.g., { uid: "123", projectId: "456" })
 * @param {string} [queId=""] - Query ID from qids.js (e.g., "64getUserProjectList")
 * @param {number|string|false|null} [me=0] - User ID parameter (currently unused, reserved for future use)
 * @param {number|string|null} [project=0] - Project ID parameter (currently unused, reserved for future use)
 * @param {boolean} [isSer=false] - Flag indicating if this is a server-side request
 * @param {typeof globalThis.fetch} [fetch] - The fetch function (from SvelteKit load functions or global)
 * @param {Record<string, any>} [options] - e.g. `{ cache: false }` to skip the offline read cache
 * 
 * @returns {Promise<T>} The GraphQL response data
 * 
 * @example
 * // Basic usage with type annotation
 * const result = await sendToSer(
 *   { uid: userId },
 *   "64getUserProjectList",
 *   0,
 *   0,
 *   false,
 *   fetch
 * );
 * 
 * @example
 * // With a JSDoc type hint for autocomplete: annotate the result with
 * // UserProjectListResponse from $lib/types/queryTypes
 * const result = await sendToSer(
 *   { uid: userId },
 *   "64getUserProjectList",
 *   0,
 *   0,
 *   false,
 *   fetch
 * );
 * // Now result.data.usersPermissionsUser.data.attributes.projects_1s has full type info
 * 
 * @throws {Error} If the fetch request fails or the server returns an error
 */
export async function sendToSer(arg = {}, queId = "", me = 0, project = 0, isSer = false, fetch, options = {}) {
  /** @type {{ isSer: boolean; data: { arg: Record<string, any>; queId: string } }} */
  let datau = { isSer: isSer, data: { arg, queId } }
  console.log("Sending to server:", isSer);

  // G1 — the device read cache (PLAN_DISTRIBUTED_EXECUTION track G): a read
  // the server answers is kept on this device; a read the server does not
  // answer (network gone, 5xx) gets that kept answer back instead of an error.
  // Browser only, the member's own session only, read qids only.
  const cacheable =
    typeof window !== 'undefined' && !isSer && options.cache !== false && isCacheableQid(queId);

  const ask = () =>
    fetch("/api/send", {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(datau),
    });

  /** @returns {Promise<any>} the saved answer, or undefined on a miss */
  const fromCache = async () => {
    if (!cacheable) return undefined;
    const hit = await recallRead(queId, arg);
    if (!hit) return undefined;
    console.warn(`[readCache] ${queId}: server did not answer, showing the copy from ${new Date(hit.savedAt).toISOString()}`);
    showingCopy(copyKey(queId, arg), {
      savedAt: hit.savedAt,
      askAgain: async () => {
        const again = await ask();
        if (servesFromCache({ status: again.status })) return 'down';
        if (!again.ok) return 'new'; // a refusal: the page's own re-read meets it
        const answer = await again.json();
        void rememberRead(queId, arg, answer);
        return stableStringify(answer) === stableStringify(hit.data) ? 'same' : 'new';
      }
    });
    return hit.data;
  };

  let res;
  try {
    res = await ask();
  } catch (error) {
    const saved = await fromCache();
    if (saved !== undefined) return saved;
    console.error('Error:', error, queId);
    throw error;
  }

  if (res.status === 401) {
    if (!options.silent && typeof window !== 'undefined') {
      console.warn('Unauthorized (401), redirecting to login...');
      window.location.href = '/login';
    }
    const error = new Error('Unauthorized');
    console.error('Error:', error, queId);
    // Throwing error to stop further processing
    throw error;
  }

  if (servesFromCache({ status: res.status })) {
    const saved = await fromCache();
    if (saved !== undefined) return saved;
  }

  /** @type {any} */
  let da;
  try {
    da = await res.json();
  } catch (error) {
    const saved = await fromCache();
    if (saved !== undefined) return saved;
    console.error('Error:', error, queId);
    throw error;
  }
  console.log('Success:', da);

  if (cacheable && res.ok) {
    // The banner goes when the read it was raised for is answered again —
    // not when some other read is (a page can be half fresh, half saved).
    serverAnswered(copyKey(queId, arg));
    void rememberRead(queId, arg, da);
  }

  return da
}
