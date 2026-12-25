// src/lib/stores/levDerived.ts
import { derived, type Readable } from 'svelte/store';
import {
  pendsStore,
  mtahaStore,
  fiappStore,
  askedStore,
  suggestionsStore,
  pmashesStore,
  wegetsStore,
  halukasStore,
  welcomeStore,
  transfersStore,
  resourceSuggestionsStore,
  sheirutpStore,
  salesStore,
  purchasesStore,
  wishOffersStore,
  siteSharePayablesStore,
  openSiteShareDecisionsStore,
  stipendPayablesStore,
  stipendConfirmationsStore,
  stipendAccrualsStore,
  stipendTransfersStore,
  askedResourcesStore,
  decisionsStore,
  projectsStore,
  milon,
  projectFilter
} from './levStores';
import { timers } from './timers';
// applyLocalization reads the reader's language, so the stores that localize
// vocabulary names (pends, asked, suggestions) recompute when it changes.
import { lang } from './lang.js';
// … and when the catalog's map in that language arrives.
import { vocabVersion } from '$lib/translation/vocab.svelte';
import { t } from '$lib/translations';
// Shift cards come from their own server read, gated on SHIFTS (PLAN_SHIFTS §9.4).
import { processedShiftWork } from '$lib/utils/levShifts';
// Order automation cards — their own server read (PLAN_SHOP_OPERATIONS §2.2).
import { processedFulfillWork } from '$lib/utils/levFulfill';
import { foldRecurringCycles } from '$lib/notices/fold';
import {
  processPends,
  processMtaha,
  processFiapp,
  processAsked,
  processAskedResources,
  processResourceSuggestions,
  processSuggestions,
  processPmashes,
  processWegets,
  processHalukas,
  processWelcome,
  processTransfers,
  processDecisions,
  processProductRequests,
  processSales,
  processPurchases,
  processWishOffers,
  processSiteSharePayables,
  processOpenSiteShareDecisions,
  processStipendPayables,
  processStipendConfirmations,
  processStipendAccruals,
  processStipendTransfers,
  mergeAndSort,
  type DisplayItem
} from '$lib/utils/levProcessors';

// ========== Individual Processed Stores ==========

/**
 * Derived store for processed pending missions
 * 
 * Automatically recomputes when pendsStore or projectsStore changes.
 * Returns an array of DisplayItem objects ready for rendering.
 * 
 * @example
 * ```typescript
 * import { processedPends } from '$lib/stores/levDerived';
 * 
 * $effect(() => {
 *   console.log('Pending missions:', $processedPends);
 * });
 * ```
 */
export const processedPends: Readable<DisplayItem[]> = derived(
  [pendsStore, projectsStore, lang, t, vocabVersion],
  ([$pends, $projects, , $t]) => processPends($pends, $projects, $t)
);

/**
 * Derived store for processed missions in progress
 * 
 * Automatically recomputes when mtahaStore, projectsStore, or timers changes.
 * Timer data is pulled from the timers store for real-time updates.
 * Returns an array of DisplayItem objects ready for rendering.
 * 
 * Uses caching to prevent unnecessary re-renders:
 * Only emits new values when the actual data content changes,
 * not just when the timers store reference changes.
 */
export const processedMtaha: Readable<DisplayItem[]> = (() => {
  let previousResult: DisplayItem[] = [];
  let previousTimerSignatures = '';
  
  return derived(
    [mtahaStore, projectsStore, timers],
    ([$mtaha, $projects, $timers], set) => {
      // Build a "signature" of the timer data relevant to mtaha
      // Only zman (elapsed time) and running state matter for display
      const timerSig = $timers
        .map(timer => `${timer.mId}:${timer.running ? 1 : 0}:${Math.floor((timer.zman || 0) / 60000)}`)
        .join('|');
      
      // If mtaha data and timer signatures haven't changed, DO NOT call set!
      // This explicitly prevents Svelte from propagating identical array references (safe_not_equal)
      if (timerSig === previousTimerSignatures && previousResult.length === ($mtaha?.length || 0)) {
        return; // Exit without calling set
      }
      
      previousTimerSignatures = timerSig;
      previousResult = processMtaha($mtaha, $projects, $timers);
      set(previousResult);
    },
    [] // Initial value
  );
})();

/**
 * Derived store for processed approval requests
 * 
 * Automatically recomputes when fiappStore or projectsStore changes.
 * Returns an array of DisplayItem objects ready for rendering.
 */
export const processedFiapp: Readable<DisplayItem[]> = derived(
  [fiappStore, projectsStore],
  ([$fiapp, $projects]) => processFiapp($fiapp, $projects)
);

/**
 * Derived store for processed join/ask requests
 * 
 * Automatically recomputes when askedStore or projectsStore changes.
 * Returns an array of DisplayItem objects ready for rendering.
 */
export const processedAsked: Readable<DisplayItem[]> = derived(
  [askedStore, projectsStore, lang, t, vocabVersion],
  ([$asked, $projects, , $t]) => processAsked($asked, $projects, $t)
);

/**
 * Derived store for processed asked resources (askms)
 * 
 * Automatically recomputes when askedResourcesStore or projectsStore changes.
 * Returns an array of DisplayItem objects ready for rendering.
 */
export const processedAskedResources: Readable<DisplayItem[]> = derived(
  [askedResourcesStore, projectsStore],
  ([$askedResources, $projects]) => processAskedResources($askedResources, $projects)
);

/**
 * Derived store for processed resource suggestions (huca)
 * 
 * Automatically recomputes when resourceSuggestionsStore or projectsStore changes.
 */
export const processedResourceSuggestions: Readable<DisplayItem[]> = derived(
  [resourceSuggestionsStore, projectsStore, t],
  ([$resourceSuggestions, $projects, $t]) =>
    processResourceSuggestions($resourceSuggestions, $projects, $t)
);

/**
 * Derived store for processed suggestions
 * 
 * Automatically recomputes when suggestionsStore or projectsStore changes.
 * Returns an array of DisplayItem objects ready for rendering.
 */
export const processedSuggestions: Readable<DisplayItem[]> = derived(
  [suggestionsStore, projectsStore, lang, t, vocabVersion],
  ([$suggestions, $projects, , $t]) => processSuggestions($suggestions, $projects, $t)
);

/**
 * Derived store for processed pending resources (pmashes)
 * 
 * Automatically recomputes when pmashesStore or projectsStore changes.
 * Returns an array of DisplayItem objects ready for rendering.
 */
export const processedPmashes: Readable<DisplayItem[]> = derived(
  [pmashesStore, projectsStore, t],
  ([$pmashes, $projects, $t]) => processPmashes($pmashes, $projects, $t)
);

/**
 * Derived store for processed resource requests (wegets)
 * 
 * Automatically recomputes when wegetsStore or projectsStore changes.
 * Returns an array of DisplayItem objects ready for rendering.
 */
export const processedWegets: Readable<DisplayItem[]> = derived(
  [wegetsStore, projectsStore],
  ([$wegets, $projects]) => processWegets($wegets, $projects)
);

/**
 * Derived store for processed profit distribution requests (halukas)
 * 
 * Automatically recomputes when halukasStore or projectsStore changes.
 * Returns an array of DisplayItem objects ready for rendering.
 */
export const processedHalukas: Readable<DisplayItem[]> = derived(
  [halukasStore, projectsStore],
  ([$halukas, $projects]) => processHalukas($halukas, $projects)
);

/**
 * Derived store for processed welcome messages
 * 
 * Automatically recomputes when welcomeStore or projectsStore changes.
 * Returns an array of DisplayItem objects ready for rendering.
 */
export const processedWelcome: Readable<DisplayItem[]> = derived(
  [welcomeStore, projectsStore],
  ([$welcome, $projects]) => processWelcome($welcome, $projects)
);

/**
 * Derived store for processed money transfers
 * 
 * Automatically recomputes when transfersStore or projectsStore changes.
 * Returns an array of DisplayItem objects ready for rendering.
 */
export const processedTransfers: Readable<DisplayItem[]> = derived(
  [transfersStore, projectsStore],
  ([$transfers, $projects]) => processTransfers($transfers, $projects)
);

/**
 * Derived store for processed decisions (hachlatot)
 * 
 * Automatically recomputes when decisionsStore or projectsStore changes.
 * Returns an array of DisplayItem objects ready for rendering.
 */
export const processedDecisions: Readable<DisplayItem[]> = derived(
  [decisionsStore, projectsStore, t],
  ([$decisions, $projects, $t]) => processDecisions($decisions, $projects, $t)
);

/**
 * Derived store for processed product requests (sheirutpends)
 * 
 * Automatically recomputes when sheirutpStore or projectsStore changes.
 */
export const processedSheirutp: Readable<DisplayItem[]> = derived(
  [sheirutpStore, projectsStore, t],
  ([$sheirutp, $projects, $t]) => processProductRequests($sheirutp, $projects, $t)
);

/**
 * Derived store for processed sales (sheiruts)
 * 
 * Automatically recomputes when salesStore or projectsStore changes.
 */
export const processedSales: Readable<DisplayItem[]> = derived(
  [salesStore, projectsStore],
  ([$sales, $projects]) => processSales($sales, $projects)
);

/**
 * Derived store for processed purchases (sheiruts where customer)
 */
export const processedPurchases: Readable<DisplayItem[]> = derived(
  [purchasesStore, projectsStore],
  ([$purchases, $projects]) => processPurchases($purchases, $projects)
);

/**
 * Derived store for processed wish offers (community volunteer offers on wishes
 * I own — concierge). Recomputes when wishOffersStore changes.
 */
export const processedWishOffers: Readable<DisplayItem[]> = derived(
  [wishOffersStore, projectsStore],
  ([$wishOffers, $projects]) => processWishOffers($wishOffers, $projects)
);

/**
 * Derived store for processed site-share payables (committed-but-unpaid
 * contributions the member still owes the platform).
 */
export const processedSiteSharePayables: Readable<DisplayItem[]> = derived(
  [siteSharePayablesStore, projectsStore],
  ([$payables, $projects]) => processSiteSharePayables($payables, $projects)
);

/**
 * Open (pending) site-share decisions whose split has no active haluka card.
 * Depends on `processedHalukas` so the card auto-hides the moment that split's
 * haluka card (gate 2) is present — the member then decides there instead.
 */
/**
 * Stipend cycles I owe as a funder, and stipend money awaiting my confirmation
 * as a recipient (PLAN_STIPEND §8). Both are loaded by `getStipendWork`, which
 * derives the amounts from approved hours server-side.
 */
export const processedStipendPayables: Readable<DisplayItem[]> = derived(
  [stipendPayablesStore, projectsStore],
  ([$payables, $projects]) => processStipendPayables($payables, $projects)
);

export const processedStipendConfirmations: Readable<DisplayItem[]> = derived(
  [stipendConfirmationsStore, projectsStore],
  ([$confirmations, $projects]) => processStipendConfirmations($confirmations, $projects)
);

/**
 * What the recipient has earned this cycle and nobody has settled yet. Not a
 * to-do — the next move is the funder's — so it sits in the OTHER band rather
 * than competing with cards that need an answer. It is here at all because the
 * number existed only on the funder's pay card, and the person living on the
 * money had no screen showing it (docs/inprogress/FIXES.md §10).
 */
export const processedStipendAccruals: Readable<DisplayItem[]> = derived(
  [stipendAccrualsStore, projectsStore],
  ([$accruals, $projects]) => processStipendAccruals($accruals, $projects)
);

/**
 * Cycles settled before the money moved: the funder's "I'll transfer it" and
 * the recipient's "tell me where" are the same card, seen from two sides.
 */
export const processedStipendTransfers: Readable<DisplayItem[]> = derived(
  [stipendTransfersStore, projectsStore],
  ([$transfers, $projects]) => processStipendTransfers($transfers, $projects)
);

export const processedOpenSiteShareDecisions: Readable<DisplayItem[]> = derived(
  [openSiteShareDecisionsStore, projectsStore, processedHalukas],
  ([$decisions, $projects, $halukas]) => {
    const activeTosplitIds = new Set(
      $halukas.map((h) => String(h.pendId)).filter(Boolean)
    );
    return processOpenSiteShareDecisions($decisions, $projects, activeTosplitIds);
  }
);

// ========== Final Merged Array ==========

/**
 * Everything the heart holds, merged and sorted, **before any filter**.
 *
 * The filter panel is the reason this is exported separately. Its tiles are
 * offered per kind with a count, and its project chips come from the projects
 * present — and both used to be counted off `finalSwiperArray`, which is
 * already filtered. So picking a kind dropped every *other* kind's count to
 * zero and its tile off the strip (you could clear the filter but never move
 * to another kind), and picking a project left exactly one project chip, with
 * no way back to "all". A filter panel has to see what it is filtering.
 *
 * Sorted by priority (`pl`) so the order matches `finalSwiperArray`'s.
 */
export const mergedFeed: Readable<DisplayItem[]> = derived(
  [
    processedPends,
    processedMtaha,
    processedFiapp,
    processedAsked,
    processedAskedResources,
    processedSuggestions,
    processedResourceSuggestions,
    processedPmashes,
    processedWegets,
    processedHalukas,
    processedWelcome,
    processedTransfers,
    processedDecisions,
    processedSheirutp,
    processedSales,
    processedPurchases,
    processedWishOffers,
    processedSiteSharePayables,
    processedOpenSiteShareDecisions,
    processedStipendPayables,
    processedStipendConfirmations,
    processedStipendAccruals,
    processedStipendTransfers,
    processedShiftWork,
    processedFulfillWork
  ],
  ([
    $pends,
    $mtaha,
    $fiapp,
    $asked,
    $askedResources,
    $suggestions,
    $resourceSuggestions,
    $pmashes,
    $wegets,
    $halukas,
    $welcome,
    $transfers,
    $decisions,
    $sheirutp,
    $sales,
    $purchases,
    $wishOffers,
    $siteSharePayables,
    $openSiteShareDecisions,
    $stipendPayables,
    $stipendConfirmations,
    $stipendAccruals,
    $stipendTransfers,
    $shiftWork,
    $fulfillWork
  ]) => {
    // One card per recurring resource, not one per monthly cycle
    // (`notices/fold.ts`, PLAN_INSIDE_EXPERIENCE I2) — before the filter panel
    // counts, so its counts match the deck.
    return foldRecurringCycles(mergeAndSort(
      $pends,
      $mtaha,
      $fiapp,
      $asked,
      $askedResources,
      $suggestions,
      $resourceSuggestions,
      $pmashes,
      $wegets,
      $halukas,
      $welcome,
      $transfers,
      $decisions,
      $sheirutp,
      $sales,
      $purchases,
      $wishOffers,
      $siteSharePayables,
      $openSiteShareDecisions,
      $stipendPayables,
      $stipendConfirmations,
      $stipendAccruals,
      $stipendTransfers,
      $shiftWork,
      $fulfillWork
    ));
  }
);

/**
 * The main array that combines all processed items, sorted by priority.
 * This replaces the old arr1 array.
 *
 * Automatically recomputes when:
 * - Any of the processed stores change
 * - The milon filter configuration changes
 * - The project filter changes
 *
 * Applies two levels of filtering:
 * 1. Milon filtering - based on item type visibility settings
 * 2. Project filtering - based on selected project (if any)
 *
 * Items are sorted by priority (pl field), with lower numbers appearing first.
 *
 * The three views gate a second time on `isCardVisible` (`cards/cardKinds.js`),
 * which is the heart's one visibility predicate; the switch below predates it
 * and disagrees with it in places. Do not add kinds here — add them there.
 *
 * @example
 * ```typescript
 * import { finalSwiperArray } from '$lib/stores/levDerived';
 *
 * $effect(() => {
 *   console.log('Display items:', $finalSwiperArray);
 * });
 * ```
 */
export const finalSwiperArray: Readable<DisplayItem[]> = derived(
  [mergedFeed, milon, projectFilter],
  ([$merged, $milon, $projectFilter]) => {
    // Step 2: Apply milon filtering (visibility settings)
    let filtered = $merged.filter(item => {
      switch (item.ani) {
        case 'pends':
          return $milon.pend;
        case 'mtaha':
          return $milon.betaha;
        case 'fiapp':
          return $milon.fiap;
        case 'askedcoin':
          return $milon.asks;
        case 'askedm':
          // Logic for askedm similar to askedcoin or new filter?
          // Assuming it falls under 'asks' or 'askmap' if that's what user meant by 'askma'
          // User had 'askmap: true' in MilonConfig in levStores.ts
          return $milon.askmap || true;
        case 'huca':
          return $milon.pmashs;
        case 'meData':
          return $milon.sugg;
        case 'pmashes':
          return $milon.ppmash;
        case 'wegets':
          return $milon.pmaap;
        case 'haluk':
          return $milon.desi;
        case 'walcomen':
          return $milon.welc;
        case 'vidu':
          return true; // Always show transfers
        case 'sheirutp':
          return $milon.sheirutp;
        case 'sales':
          return $milon.sales;
        case 'buy':
          return $milon.purchases;
        case 'wishoffer':
          return true; // Always show: a volunteer offer on my wish awaits my accept/reject
        case 'sitesharepay':
          return true; // Always show: an outstanding payment owed by the member
        case 'sitesharedecide':
          return true; // Always show: an open giving decision on an auto-approved split
        case 'stipendpay':
          return true; // Always show: a stipend cycle this member committed to fund
        case 'stipendconfirm':
          return true; // Always show: money is waiting on my word that it arrived
        case 'stipendtransfer':
          return true; // Always show: a settled cycle whose money has not moved yet
        case 'shiftDeclare':
        case 'shiftDraft':
        case 'shiftHole':
        case 'shiftSwap':
        case 'shiftStarting':
        case 'shiftLog':
        case 'fulfill':
        case 'fulfillRule':
          return true; // Always show: a shift question, a task or a rule addressed to me, with a deadline
        // A stipend proposal is a decision like any other — same filter.
        case 'stipend':
          return $milon.hachla;
        case 'hachla':
        // Archive/edit proposals are decisions too — same filter switch.
        case 'archObject':
          return $milon.hachla;
        default:
          return true; // Show unknown types by default
      }
    });

    // Step 3: Apply project filtering (if a project is selected)
    if ($projectFilter !== null) {
      filtered = filtered.filter(item => item.projectId === $projectFilter);
    }
    // Step 4: Ensure final sort by priority (pl)
    return filtered.sort((a, b) => {
      const priorityA = a.pl ?? 999;
      const priorityB = b.pl ?? 999;
      return priorityA - priorityB;
    });
  }
);

