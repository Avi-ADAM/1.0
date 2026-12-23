/**
 * @typedef {import('$lib/types/strapiTypes').StrapiResponse} StrapiResponse
 * @typedef {import('$lib/types/strapiTypes').StrapiEntity} StrapiEntity
 * @typedef {import('$lib/types/strapiTypes').StrapiCollection} StrapiCollection
 */

import { goto } from '$app/navigation';
import { LEV_PARTS, mergeLevParts } from './levParts.js';

// GraphQL query builders for lev page
// Native builders are now static in qids.js (83 and 84) to improve security.

/**
 * Fetch main user data from the Strapi GraphQL API via the secure /api/send endpoint.
 * This endpoint uses HTTP-only cookies for authentication, protecting the JWT from the client.
 * 
 * @param {string} baseUrl - Ignored (uses server-side endpoint)
 * @param {string} token - Ignored (uses HTTP-only cookie)
 * @param {string | number} idL - The user ID to fetch data for (validated against cookie ID on server)
 * @param {string} lang - Language code for localized content
 * @returns {Promise<import('$lib/types/strapiTypes').StrapiResponse<{ usersPermissionsUser: import('$lib/types/strapiTypes').StrapiEntity<any> }>>} The GraphQL response
 */
export async function fetchMainUserData(baseUrl, token, idL, lang) {
  console.log('fetchMainUserData (secure) called with:', { idL, lang });

  try {
    const response = await fetch('/api/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        data: {
          queId: '83levMainUserQuery',
          arg: { idL, lang }
        }
      })
    });

    console.log('API response status:', response.status, response.statusText);
    if (!response.ok) {
      if (response.status === 401) {
        goto('/login?from=lev');
      }

      try {
        const errorData = await response.json();
        console.error('GraphQL Error Detail:', JSON.stringify(errorData, null, 2));
      } catch (e) {
        console.error('Could not parse error response body');
      }

      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    console.log('my result', result);
    return result;
  } catch (error) {
    console.error('Error in fetchMainUserData:', error);
    throw error;
  }
}

/** One part of the heart's data, asked for once. */
async function askLevPart(/** @type {string} */ qid, /** @type {string | number} */ idL) {
  const response = await fetch('/api/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: { queId: qid, arg: { idL } } })
  });
  if (!response.ok) {
    if (response.status === 401) goto('/login?from=lev');
    throw Object.assign(new Error(`HTTP error! status: ${response.status}`), {
      status: response.status
    });
  }
  return response.json();
}

/**
 * Everything the heart shows, asked for in parts side by side ($lib/utils/levParts)
 * and handed back as one answer of `83levMainUserQuery`.
 *
 * All or nothing: a part that fails is asked for once more, and if it fails
 * again this rejects — an answer with a part missing would read as "you have
 * no sales". A 4xx is an answer, not a hiccup, and is not asked again.
 *
 * `onPart` gets what has arrived so far, merged, each time another part lands —
 * for a page that has nothing on screen yet.
 *
 * @param {string | number} idL - The user ID (replaced with the cookie user on the server)
 * @param {string} lang
 * @param {(soFar: import('./levParts.js').LevAnswer) => void} [onPart]
 * @returns {Promise<any>} The same shape `fetchMainUserData` returns
 */
export async function fetchLevParts(idL, lang, onPart) {
  const qids = Object.keys(LEV_PARTS);
  /** @type {Record<string, import('./levParts.js').LevAnswer>} */
  const answers = {};
  let missing = qids.length;
  // Closed once this gives up: a part landing later must not paint over what
  // the caller has moved on to.
  let open = true;
  try {
    await Promise.all(
      qids.map(async (qid) => {
        answers[qid] = await askLevPart(qid, idL).catch((err) => {
          if (err?.status >= 400 && err.status < 500) throw err;
          console.warn(`[fetchLevParts] ${qid} failed, asking once more:`, err?.message);
          return askLevPart(qid, idL);
        });
        missing -= 1;
        if (open && missing > 0) onPart?.(mergeLevParts(answers));
      })
    );
  } catch (err) {
    open = false;
    // 400 = "Unknown queId": this page is newer than the server that answered,
    // for the minute a deploy takes to replace both web containers.
    if (/** @type {any} */ (err)?.status === 400) return fetchMainUserData('', '', idL, lang);
    throw err;
  }
  return mergeLevParts(answers);
}

/**
 * Fetch open missions data via the secure /api/send endpoint.
 * 
 * @param {string} baseUrl - Ignored
 * @param {string} token - Ignored
 * @param {Array<string | number>} keysSorted - Array of mission IDs to fetch
 * @param {string} lang - Language code
 * @returns {Promise<import('$lib/types/strapiTypes').StrapiResponse<{ openMissions: import('$lib/types/strapiTypes').StrapiCollection<any> }>>}
 */
export async function fetchOpenMissions(baseUrl, token, keysSorted, lang) {
  try {
    const response = await fetch('/api/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        data: {
          queId: '84levOpenMissionsQuery',
          arg: { ids: keysSorted, lang }
        }
      })
    });

    console.log('API response status (OpenMissions):', response.status, response.statusText);
    if (!response.ok) {
      try {
        const errorData = await response.json();
        console.error('GraphQL Error Detail (OpenMissions):', JSON.stringify(errorData, null, 2));
      } catch (e) {
        console.error('Could not parse error response body for OpenMissions');
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  } catch (error) {
    console.error('Error in fetchOpenMissions:', error);
    throw error;
  }
}

/**
 * Fetch the current user's precomputed match-suggestions (mission kind) from
 * the match-suggestion collection — the clean replacement for pulling every
 * open mission per skill/role and scoring client-side. The server replaces
 * idL with the cookie user id, so only the caller's own rows are returned.
 *
 * @param {string | number} idL - The user ID (validated against cookie on server)
 * @returns {Promise<any>} Raw GraphQL response with matchSuggestions
 */
export async function fetchMatchSuggestions(idL) {
  try {
    const response = await fetch('/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: {
          queId: '209levMatchSuggestions',
          arg: { idL }
        }
      })
    });

    if (!response.ok) {
      if (response.status === 401) {
        goto('/login?from=lev');
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  } catch (error) {
    console.error('Error in fetchMatchSuggestions:', error);
    throw error;
  }
}

/**
 * Fetch the current user's precomputed resource match-suggestions (huca) from
 * the match-suggestion collection.
 *
 * @param {string | number} idL - The user ID (validated against cookie on server)
 * @returns {Promise<any>} Raw GraphQL response with matchSuggestions (kind resource)
 */
export async function fetchResourceMatchSuggestions(idL) {
  try {
    const response = await fetch('/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: {
          queId: '212levResourceMatchSuggestions',
          arg: { idL }
        }
      })
    });

    if (!response.ok) {
      if (response.status === 401) {
        goto('/login?from=lev');
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  } catch (error) {
    console.error('Error in fetchResourceMatchSuggestions:', error);
    throw error;
  }
}

/**
 * The ids of the wish proposals the current user has hidden on her own wishes (C-10).
 * Best-effort by design: a backend that does not have the `hidden_by_wisher` field yet
 * answers with an error, which callers read as "nothing is hidden".
 *
 * @param {string | number} idL - The user ID (replaced with the cookie user on the server)
 * @returns {Promise<string[]>}
 */
export async function fetchHiddenWishProposalIds(idL) {
  try {
    const response = await fetch('/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: { queId: '394hiddenWishProposals', arg: { idL } } })
    });
    if (!response.ok) return [];
    const res = await response.json();
    return (res?.data?.ratsonProposals?.data ?? []).map((/** @type {any} */ p) => String(p.id));
  } catch {
    return [];
  }
}

/**
 * Fetch a single quantum slice of lev data.
 *
 * Uses the mini-userData envelope pattern: every slice query returns
 * usersPermissionsUser → projects_1s(filters:{id:{in:$pids}}) → one collection.
 * The existing extractors run unchanged on the response.
 *
 * @param {string} qid - Static query id registered in qids.js (e.g. '87levSliceSheirutp')
 * @param {string|number} idL - The user ID
 * @param {Array<string|number>|null} pids - Project IDs to filter to, or null for all projects
 * @param {string} lang - Language code
 * @returns {Promise<any>} Raw GraphQL response
 */
export async function fetchLevSlice(qid, idL, pids, lang) {
  try {
    const response = await fetch('/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: {
          queId: qid,
          arg: { idL, pids: pids ?? null, lang }
        }
      })
    });

    if (!response.ok) {
      if (response.status === 401) {
        goto('/login?from=lev');
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  } catch (error) {
    console.error(`Error in fetchLevSlice (${qid}):`, error);
    throw error;
  }
}

/**
 * Fetch specific mission data for the /myacts page
 * 
 * @param {string | number} idL - The user ID
 * @returns {Promise<any>}
 */
export async function fetchMyActs(idL) {
  try {
    const response = await fetch('/api/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        data: {
          queId: '90myActsQuery',
          arg: { idL }
        }
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  } catch (error) {
    console.error('Error in fetchMyActs:', error);
    throw error;
  }
}
