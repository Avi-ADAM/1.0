/**
 * Data loader for lev page
 * Handles initialization, snapshot management, and data population
 * 
 * This module provides functions to:
 * - Initialize lev data from snapshot or GraphQL
 * - Restore stores from snapshot
 * - Populate stores from GraphQL response
 * - Save current state to snapshot
 * 
 * **Validates: Requirements 4.1, 4.2, 4.3, 4.4**
 */

import { get } from 'svelte/store';
import {
  userStore,
  projectsStore,
  pendsStore,
  mtahaStore,
  fiappStore,
  askedStore,
  askedResourcesStore,
  resourceSuggestionsStore,
  suggestionsStore,
  pmashesStore,
  wegetsStore,
  halukasStore,
  welcomeStore,
  transfersStore,
  decisionsStore,
  sheirutpStore,
  salesStore,
  purchasesStore,
  wishOffersStore,
  saveSnapshot,
  loadSnapshot,
  clearSnapshot,
  getSnapshotVersion,
  dataMode,
  levCopy,
  loadedScopes,
  type SnapshotData,
  type UserData
} from '$lib/stores/levStores';
import { projects } from '$lib/stores/projectStore.js';
import {
  extractPends,
  extractMtaha,
  extractFiapp,
  extractAsked,
  extractAskedResources,
  extractResourceSuggestions,
  extractSuggestions,
  buildSuggestionsFromMatchRecords,
  buildResourceSuggestionsFromMatchRecords,
  extractProjects,
  extractPmashes,
  extractWegets,
  extractHalukas,
  extractWelcome,
  extractTransfers,
  extractDecisions,
  extractProductRequests,
  extractSales,
  extractPurchases,
  extractWishOffers
} from './levDataExtractors';
import {
  fetchLevParts,
  fetchMatchSuggestions,
  fetchResourceMatchSuggestions,
  fetchHiddenWishProposalIds
} from './levGraphQLQueries';
import { executeAction } from '$lib/client/actionClient';
import { resolvePlatformIdentity } from '$lib/stores/platformStore';
import { readLastRefresh, shouldRefreshSuggestions, writeLastRefresh } from './suggestionRefresh';
import { nameFieldsOf } from '$lib/translation/displayName.js';

// Single in-flight full load, keyed by user id — lets concurrent callers
// (hub prefetch, lev page, focus-path background refresh) share one load.
let inFlightLoad: { key: string; promise: Promise<void> } | null = null;

// When the stores last held the server's own answer (this visit).
let lastFreshAt: number | null = null;

// Full loads in a row that did not complete — see levCopy.failures.
let failuresInARow = 0;

/**
 * Initialize lev data from snapshot or fetch fresh data from server
 * 
 * This function implements the following flow:
 * 1. Try to load from localStorage snapshot first (fast initial render)
 * 2. If snapshot exists and is valid, restore stores from it
 * 3. Fetch fresh data from GraphQL server in background
 * 4. Update stores with fresh data
 * 5. Save new snapshot for next load
 * 
 * @param userId - The user ID to fetch data for
 * @param token - JWT authentication token
 * @param lang - Language code ('he', 'en', 'ar')
 * @returns Promise that resolves when initialization is complete
 * @throws Error if GraphQL fetch fails or authentication is invalid
 * 
 * @example
 * ```typescript
 * try {
 *   await initializeLevData('123', 'jwt-token', 'he');
 *   console.log('Lev data initialized');
 * } catch (error) {
 *   console.error('Failed to initialize:', error);
 *   toast.error('Failed to load data');
 * }
 * ```
 */
export function initializeLevData(
  userId: string,
  token: string,
  lang: string
): Promise<void> {
  // Dedupe concurrent full loads (e.g. the hub prefetch racing the lev page's
  // own load): the load is expensive — share the in-flight promise instead of
  // firing it twice against the backend.
  if (inFlightLoad && inFlightLoad.key === String(userId)) {
    console.log('⏳ [levDataLoader] Full load already in flight, reusing it');
    return inFlightLoad.promise;
  }

  const promise = doInitializeLevData(userId, token, lang).finally(() => {
    if (inFlightLoad?.promise === promise) {
      inFlightLoad = null;
    }
  });
  inFlightLoad = { key: String(userId), promise };
  return promise;
}

async function doInitializeLevData(
  userId: string,
  token: string,
  lang: string
): Promise<void> {
  console.log('🚀 [levDataLoader] Initializing lev data', { userId, lang });

  // Resolve the platform (1💗1) identity once for the proposal card's site-share
  // row — logo/name/public link. Fire-and-forget: never blocks the feed and the
  // card degrades to no platform row if it fails.
  resolvePlatformIdentity();

  // Step 1: Try to load from snapshot first
  const snapshot = loadSnapshot();

  if (failuresInARow > 0 && get(dataMode) === 'full') {
    // Asking again: the copy is already up, with whatever the member did since.
    // Restoring it once more would bring back a card they have just answered.
    console.log('🔁 [levDataLoader] Trying again behind the copy on screen');
  } else if (snapshot && snapshot.version === getSnapshotVersion()) {
    console.log('📦 [levDataLoader] Valid snapshot found, restoring stores');
    try {
      restoreFromSnapshot(snapshot);
      levCopy.set({ savedAt: snapshot.timestamp, failures: failuresInARow });
      console.log('✅ [levDataLoader] Stores restored from snapshot');
    } catch (error) {
      console.error('❌ [levDataLoader] Failed to restore from snapshot:', error);
      clearSnapshot();
    }
  } else {
    console.log('ℹ️ [levDataLoader] No valid snapshot, will fetch fresh data');
  }

  // Step 2: Fetch fresh data from server — in parts, side by side. With nothing
  // on screen yet (a new device), each part is shown as it lands; otherwise the
  // saved copy stays up until the whole answer is here.
  console.log('🌐 [levDataLoader] Fetching fresh data from GraphQL');
  const nothingShown = get(dataMode) === 'none';
  try {
    const freshData = await fetchLevParts(userId, lang, nothingShown ? showSoFar(userId) : undefined);

    // Check for GraphQL errors
    const gqlErrors = (freshData as any).errors;
    if (gqlErrors) {
      console.error('❌ [levDataLoader] GraphQL errors:', gqlErrors);
      throw new Error(`GraphQL error: ${gqlErrors[0]?.message || 'Unknown error'}`);
    }

    if (!freshData.data?.usersPermissionsUser?.data) {
      console.error('❌ [levDataLoader] No user data in response');
      throw new Error('No user data received from server');
    }

    console.log('✅ [levDataLoader] Fresh data received, populating stores');

    // Step 3: Update all stores with fresh data
    populateStores(freshData, userId);

    // Mark stores as fully loaded — must be set BEFORE saveCurrentSnapshot,
    // whose guard refuses to persist anything other than a full dataset.
    dataMode.set('full');
    lastFreshAt = Date.now();
    failuresInARow = 0;
    levCopy.set(null);

    // Step 3.5 + 4 run in the background: mission suggestions come from the
    // precomputed match-suggestion collection (qid 209) — a clean pull of
    // ready-made, server-scored rows with full card details, instead of the
    // old client-side matching over every open mission per skill/role. Must
    // not delay first render — the cards update reactively when it lands. The
    // snapshot is saved afterwards so the persisted copy carries the result.
    void (async () => {
      await loadSuggestionsFromMatchRecords(
        freshData.data.usersPermissionsUser.data,
        userId
      );
      await dropHiddenWishOffers(userId);

      console.log('💾 [levDataLoader] Saving new snapshot');
      saveCurrentSnapshot();
    })();

    console.log('✅ [levDataLoader] Initialization complete');
  } catch (error) {
    console.error('❌ [levDataLoader] Failed to fetch fresh data:', error);

    // Check if it's an authentication error
    if (error instanceof Error) {
      if (error.message.includes('401') || error.message.includes('403') || error.message.includes('Unauthorized')) {
        clearSnapshot(); // Remove stale cached data so it's not shown on next visit
        throw new Error('Authentication failed. Please log in again.');
      }
    }

    // Say so on the page: what it shows is older than it looks, or incomplete.
    failuresInARow += 1;
    if (get(dataMode) !== 'none') {
      const savedAt = get(dataMode) === 'full' ? (snapshot?.timestamp ?? lastFreshAt) : null;
      levCopy.set({ savedAt, failures: failuresInARow });
    }

    // If we have snapshot data, we can continue with cached data
    if (snapshot) {
      console.warn('⚠️ [levDataLoader] Using cached data due to fetch failure');
      return;
    }

    // No snapshot and fetch failed - this is a critical error
    throw error;
  }
}

/**
 * Show a cold load as its parts arrive. The first one worth showing is the base
 * part (without it no rikma has a name); `dataMode` stays 'partial', so nothing
 * of this is ever saved as "everything". A failure here costs only the preview.
 */
function showSoFar(userId: string): (soFar: any) => void {
  return (soFar) => {
    if (soFar?.errors || !soFar?.data?.usersPermissionsUser?.data) return;
    try {
      populateStores(soFar, userId);
      dataMode.update((mode) => (mode === 'full' ? 'full' : 'partial'));
    } catch (err) {
      console.warn('[levDataLoader] Could not show the parts so far', err);
    }
  };
}

/**
 * Check whether a restorable snapshot exists in localStorage.
 *
 * Lets the page decide synchronously (before kicking off the network load)
 * whether it can render immediately from cached data — initializeLevData
 * performs the actual restore.
 */
export function hasValidSnapshot(): boolean {
  try {
    const snapshot = loadSnapshot();
    return !!snapshot && snapshot.version === getSnapshotVersion();
  } catch {
    return false;
  }
}

/**
 * Restore all stores from a snapshot
 * 
 * This function takes a snapshot object and restores all raw stores
 * to their saved state. Derived stores will automatically recompute.
 * 
 * @param snapshot - The snapshot data to restore from
 * 
 * @example
 * ```typescript
 * const snapshot = loadSnapshot();
 * if (snapshot) {
 *   restoreFromSnapshot(snapshot);
 * }
 * ```
 * 
 * **Validates: Requirements 4.1, 4.2**
 */
export function restoreFromSnapshot(snapshot: SnapshotData): void {
  console.log('📦 [levDataLoader] Restoring stores from snapshot');

  try {
    // Restore all raw stores
    userStore.set(snapshot.data.user);
    projectsStore.set(snapshot.data.projects);
    // Sync legacy project store
    projects.set(snapshot.data.projects);

    pendsStore.set(snapshot.data.pends);
    mtahaStore.set(snapshot.data.mtaha);
    fiappStore.set(snapshot.data.fiapp);
    askedStore.set(snapshot.data.asked);
    askedResourcesStore.set(snapshot.data.askedResources);
    resourceSuggestionsStore.set(snapshot.data.resourceSuggestions);
    suggestionsStore.set(snapshot.data.suggestions);
    pmashesStore.set(snapshot.data.pmashes);
    wegetsStore.set(snapshot.data.wegets);
    halukasStore.set(snapshot.data.halukas);
    welcomeStore.set(snapshot.data.welcome);
    transfersStore.set(snapshot.data.transfers);
    decisionsStore.set(snapshot.data.decisions);
    sheirutpStore.set(snapshot.data.sheirutp || []);
    salesStore.set(snapshot.data.sales || []);
    purchasesStore.set(snapshot.data.purchases || []);
    wishOffersStore.set(snapshot.data.wishOffers || []);

    // A restored snapshot represents a full dataset — safe to snapshot again later
    dataMode.set('full');
    loadedScopes.set({});

    console.log('✅ [levDataLoader] All stores restored from snapshot');
  } catch (error) {
    console.error('❌ [levDataLoader] Error restoring from snapshot:', error);
    throw error;
  }
}

/**
 * Populate stores from GraphQL response
 * 
 * This function extracts data from the raw GraphQL response and
 * populates all raw stores. It uses the extraction functions from
 * levDataExtractors.ts to transform the data.
 * 
 * @param data - Raw GraphQL response data
 * @param userId - The user ID (for user store)
 * 
 * @example
 * ```typescript
 * const graphqlData = await fetchMainUserData(url, token, userId, lang);
 * populateStores(graphqlData, userId);
 * ```
 * 
 * **Validates: Requirements 1.1, 1.4, 4.3**
 */
export function populateStores(data: any, userId: string): void {
  console.log('📥 [levDataLoader] Populating stores from GraphQL data');

  try {
    const userData = data.data.usersPermissionsUser.data;

    if (!userData) {
      throw new Error('No user data in GraphQL response');
    }

    // Extract and set user data
    const user: UserData = {
      id: userData.id,
      ...nameFieldsOf(userData.attributes), username: userData.attributes.username || '',
      email: userData.attributes.email || '',
      profilePic: userData.attributes.profilePic?.data?.attributes?.url,
      lang: userData.attributes.lang || 'he',
      total: userData.attributes.hervachti || 0
    };
    userStore.set(user);
    console.log('✅ [levDataLoader] User data set');

    // Extract and set projects
    const projectsData = extractProjects(userData);
    projectsStore.set(projectsData);
    // Sync legacy project store for projectHelpers.js
    projects.set(projectsData);
    console.log(`✅ [levDataLoader] Projects set (${projectsData.length} projects)`);

    // Extract and set pends
    const pends = extractPends(userData);
    pendsStore.set(pends);
    console.log(`✅ [levDataLoader] Pends set (${pends.length} items)`);

    // Extract and set mtaha
    const mtaha = extractMtaha(userData);
    mtahaStore.set(mtaha);
    console.log(`✅ [levDataLoader] Mtaha set (${mtaha.length} items)`);

    // Extract and set fiapp
    const fiapp = extractFiapp(userData);
    fiappStore.set(fiapp);
    console.log(`✅ [levDataLoader] Fiapp set (${fiapp.length} items)`);

    // Extract and set asked
    const asked = extractAsked(userData);
    askedStore.set(asked);
    console.log(`✅ [levDataLoader] Asked set (${asked.length} items)`);

    // Extract and set asked resources (askms)
    const askedResources = extractAskedResources(userData);
    askedResourcesStore.set(askedResources);
    console.log(`✅ [levDataLoader] Asked resources set (${askedResources.length} items)`);

    // Extract and set resource suggestions (huca)
    // Suggestions really come from the match-suggestion records, a few seconds
    // after this (loadSuggestionsFromMatchRecords). Query 83 almost never has
    // any, so an empty answer here must not wipe the ones the snapshot showed —
    // the heart would lose every "offered to you" item until the records land.
    const resourceSuggestions = extractResourceSuggestions(userData);
    if (resourceSuggestions.length > 0 || get(resourceSuggestionsStore).length === 0) {
      resourceSuggestionsStore.set(resourceSuggestions);
    }
    console.log(`✅ [levDataLoader] Resource suggestions set (${resourceSuggestions.length} items)`);

    // Extract and set suggestions
    const suggestions = extractSuggestions(userData);
    if (suggestions.length > 0 || get(suggestionsStore).length === 0) {
      suggestionsStore.set(suggestions);
    }
    console.log(`✅ [levDataLoader] Suggestions set (${suggestions.length} items)`);

    // Extract and set pmashes
    const pmashes = extractPmashes(userData);
    pmashesStore.set(pmashes);
    console.log(`✅ [levDataLoader] Pmashes set (${pmashes.length} items)`);

    // Extract and set wegets
    const wegets = extractWegets(userData);
    wegetsStore.set(wegets);
    console.log(`✅ [levDataLoader] Wegets set (${wegets.length} items)`);

    // Extract and set halukas
    const halukas = extractHalukas(userData);
    halukasStore.set(halukas);
    console.log(`✅ [levDataLoader] Halukas set (${halukas.length} items)`);

    // Extract and set welcome
    const welcome = extractWelcome(userData);
    welcomeStore.set(welcome);
    console.log(`✅ [levDataLoader] Welcome set (${welcome.length} items)`);

    // Extract and set transfers
    const transfers = extractTransfers(userData);
    transfersStore.set(transfers);
    console.log(`✅ [levDataLoader] Transfers set (${transfers.length} items)`);

    // Extract and set decisions
    const decisions = extractDecisions(userData);
    decisionsStore.set(decisions);
    console.log(`✅ [levDataLoader] Decisions set (${decisions.length} items)`);

    // Extract and set sheirutp (product requests)
    const sheirutp = extractProductRequests(userData);
    sheirutpStore.set(sheirutp);
    console.log(`✅ [levDataLoader] Sheirutpends set (${sheirutp.length} items)`);

    // Extract and set sales (approved sales for seller side)
    const salesData = extractSales(userData);
    salesStore.set(salesData);
    console.log(`✅ [levDataLoader] Sales set (${salesData.length} items)`);

    // Extract and set purchases (approved sales for buyer side)
    const purchaseData = extractPurchases(userData);
    purchasesStore.set(purchaseData);
    console.log(`✅ [levDataLoader] Purchases set (${purchaseData.length} items)`);

    // Extract and set wish offers (community volunteer offers on my wishes)
    const wishOffers = extractWishOffers(userData);
    wishOffersStore.set(wishOffers);
    console.log(`✅ [levDataLoader] Wish offers set (${wishOffers.length} items)`);

    console.log('✅ [levDataLoader] All stores populated successfully');
  } catch (error) {
    console.error('❌ [levDataLoader] Error populating stores:', error);
    throw error;
  }
}

/**
 * Save current state to snapshot
 * 
 * This function reads the current state of all stores and saves
 * them to localStorage as a snapshot for fast loading on next visit.
 * 
 * @example
 * ```typescript
 * // After updating stores with fresh data
 * saveCurrentSnapshot();
 * ```
 * 
 * **Validates: Requirements 4.3, 4.4**
 */
export function saveCurrentSnapshot(): void {
  // Guard: never snapshot a partial session — a snapshot saved from a slice-only
  // load would make returning /lev visitors see incomplete data as "everything".
  if (get(dataMode) !== 'full') {
    console.log('⏭️ [levDataLoader] Skipping snapshot - dataMode is not full');
    return;
  }

  console.log('💾 [levDataLoader] Saving current snapshot');

  try {
    const snapshot: SnapshotData = {
      version: getSnapshotVersion(),
      timestamp: Date.now(),
      data: {
        user: get(userStore),
        projects: get(projectsStore),
        pends: get(pendsStore),
        mtaha: get(mtahaStore),
        fiapp: get(fiappStore),
        asked: get(askedStore),
        askedResources: get(askedResourcesStore),
        suggestions: get(suggestionsStore),
        pmashes: get(pmashesStore),
        wegets: get(wegetsStore),
        halukas: get(halukasStore),
        welcome: get(welcomeStore),
        transfers: get(transfersStore),
        decisions: get(decisionsStore),
        resourceSuggestions: get(resourceSuggestionsStore),
        sheirutp: get(sheirutpStore),
        sales: get(salesStore),
        purchases: get(purchasesStore),
        wishOffers: get(wishOffersStore)
      }
    };

    saveSnapshot(snapshot);
    console.log('✅ [levDataLoader] Snapshot saved successfully');
  } catch (error) {
    console.error('❌ [levDataLoader] Error saving snapshot:', error);
    // Don't throw - saving snapshot is not critical
  }
}

/**
 * Clear all stores and snapshot
 * Useful for logout or data reset scenarios
 * 
 * @example
 * ```typescript
 * // On logout
 * clearAllData();
 * ```
 */
export function clearAllData(): void {
  console.log('🗑️ [levDataLoader] Clearing all data');

  // Clear all stores
  userStore.set(null);
  projectsStore.set([]);
  pendsStore.set([]);
  mtahaStore.set([]);
  fiappStore.set([]);
  askedStore.set([]);
  askedResourcesStore.set([]);
  resourceSuggestionsStore.set([]);
  suggestionsStore.set([]);
  pmashesStore.set([]);
  wegetsStore.set([]);
  halukasStore.set([]);
  welcomeStore.set([]);
  transfersStore.set([]);
  decisionsStore.set([]);
  sheirutpStore.set([]);
  salesStore.set([]);
  purchasesStore.set([]);
  wishOffersStore.set([]);

  // Clear snapshot and reset loading state
  clearSnapshot();
  dataMode.set('none');
  levCopy.set(null);
  lastFreshAt = null;
  failuresInARow = 0;
  loadedScopes.set({});

  console.log('✅ [levDataLoader] All data cleared');
}

/**
 * Load mission + resource suggestions from the precomputed match-suggestion
 * collection (qids 209 / 212) and set both stores, then — when
 * `shouldRefreshSuggestions` says it is due — rescan via the
 * refreshMySuggestions action and re-pull if it created anything.
 *
 * Falls back to whatever populateStores already put in the stores on any
 * failure — never throws.
 */
async function dropHiddenWishOffers(userId: string | number) {
  // The wisher hid these (C-10) — they stay out of her heart. Read on its own so the main
  // user query never carries a field the backend may not have yet; never throws.
  try {
    const hidden = new Set(await fetchHiddenWishProposalIds(userId));
    if (hidden.size === 0) return;
    wishOffersStore.update((curr) => curr.filter((o) => !hidden.has(String(o.id))));
  } catch (err) {
    console.warn('⚠️ [levDataLoader] Could not read hidden wish offers', err);
  }
}

async function loadSuggestionsFromMatchRecords(userData: any, userId: string | number) {
  let missionRecords: any[] = [];
  let resourceRecords: any[] = [];
  let missionFetchOk = false;
  let resourceFetchOk = false;

  const pullBoth = async () => {
    const [missionRes, resourceRes] = await Promise.allSettled([
      fetchMatchSuggestions(userId),
      fetchResourceMatchSuggestions(userId)
    ]);
    if (missionRes.status === 'fulfilled') {
      missionRecords = missionRes.value?.data?.matchSuggestions?.data ?? [];
      missionFetchOk = true;
    }
    if (resourceRes.status === 'fulfilled') {
      resourceRecords = resourceRes.value?.data?.matchSuggestions?.data ?? [];
      resourceFetchOk = true;
    }
  };

  const publish = () => {
    if (missionFetchOk) {
      const suggestions = buildSuggestionsFromMatchRecords(missionRecords, userData);
      suggestionsStore.set(suggestions);
      console.log(`✅ [levDataLoader] Suggestions loaded from match records (${suggestions.length} items)`);
    }
    if (resourceFetchOk) {
      const resourceSuggestions = buildResourceSuggestionsFromMatchRecords(resourceRecords, userData);
      resourceSuggestionsStore.set(resourceSuggestions);
      console.log(`✅ [levDataLoader] Resource suggestions loaded from match records (${resourceSuggestions.length} items)`);
    }
  };

  try {
    await pullBoth();
    publish();

    // Rescan open missions/resources for this user — at once while nothing is
    // stored, otherwise at most every few hours — so a mission whose
    // 'missionCreated' fan-out failed still reaches the people it fits.
    const hasCaps =
      (userData?.attributes?.skills?.data?.length || 0) > 0 ||
      (userData?.attributes?.tafkidims?.data?.length || 0) > 0 ||
      (userData?.attributes?.sps?.data?.length || 0) > 0;
    const nowMs = Date.now();
    const refreshDue =
      missionFetchOk &&
      resourceFetchOk &&
      shouldRefreshSuggestions({
        hasCaps,
        hasRecords: missionRecords.length > 0 || resourceRecords.length > 0,
        lastRunMs: readLastRefresh(userId),
        nowMs
      });

    if (refreshDue) {
      console.log('🌐 [levDataLoader] Refreshing match suggestions');
      try {
        const refresh = await executeAction('refreshMySuggestions', {});
        if (refresh?.success) writeLastRefresh(userId, nowMs);
        const created =
          (refresh?.data?.createdMissions || 0) + (refresh?.data?.createdResources || 0);
        if (refresh?.success && created > 0) {
          await pullBoth();
          publish();
        }
      } catch (err) {
        console.warn('⚠️ [levDataLoader] Suggestion refresh failed', err);
      }
    }
  } catch (err) {
    console.warn('⚠️ [levDataLoader] Failed to load match suggestions - keeping fallback', err);
  }
}
