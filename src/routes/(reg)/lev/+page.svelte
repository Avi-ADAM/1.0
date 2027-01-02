<script>
  import { projectsStore } from '$lib/stores/levStores';
  import { provideProjectCurrencies } from '$lib/money/context.svelte';
  import { onMount, onDestroy } from 'svelte';
  import { page } from '$app/state';
  import { goto, invalidateAll } from '$app/navigation';
  import { toast } from 'svelte-sonner';
  import Spinner from '$lib/celim/Spinner.svelte';

  // Language stores
  import { lang, langUs, doesLang } from '$lib/stores/lang.js';
  import { locale, t } from '$lib/translations';
  import { sendToSer } from '$lib/send/sendToSer.js';
  import { readNoticePrefs } from '$lib/notices';

  // New architecture imports
  import { finalSwiperArray, mergedFeed, processedWegets } from '$lib/stores/levDerived';
  import { waitsOnOthers } from '$lib/notices/fold';
  import { nav } from '$lib/nav/state.svelte';
  import { clientSurface } from '$lib/translation/clientSurface.svelte';
  import { levGroups, provideLevTranslations } from '$lib/components/lev/levTranslations';
  import { isCardsView, projectFilter, levView, milon } from '$lib/stores/levStores';
  import { initializeLevData, hasValidSnapshot } from '$lib/utils/levDataLoader';
  import { realtimeBus } from '$lib/realtime/bus.svelte';
  import { connectLevRealtime } from '$lib/realtime/adapters/lev';
  import { loadLevSlice } from '$lib/utils/levSliceLoader';
  import {
    sliceKeysForFocus,
    anisForFocus,
    runnableSliceKeys
  } from '$lib/utils/levSliceRegistry';
  import { dataMode, levCopy } from '$lib/stores/levStores';
  import { TROUBLE_AFTER, retryDelay, retryIn, savedWhen } from '$lib/offline/retry';
  import { servedFromCache } from '$lib/offline/readCache';
  import { isOnline } from '$lib/stores/network';
  import { get } from 'svelte/store';
  import {
    nowChatId,
    openChatDock,
    isChatOpen
  } from '$lib/stores/pendMisMes.js';
  import {
    fetchTimers,
    listenForTimerChanges,
    cleanupTimerListener
  } from '$lib/stores/timers';

  // UI Components
  import Coinsui from '$lib/components/lev/newcoinui.svelte';
  import Cardsui from '$lib/components/lev/cards/cards.svelte';
  import Levlist from '$lib/components/lev/list/LevList.svelte';
  import Tooltip from '$lib/celim/tooltip.svelte';
  import {
    siteSharePayablesStore,
    openSiteShareDecisionsStore,
    stipendPayablesStore,
    stipendConfirmationsStore,
    stipendAccrualsStore,
    stipendTransfersStore,
    stipendPutAwayStore
  } from '$lib/stores/levStores';
  import { executeAction } from '$lib/client/actionClient';
  import { shiftWorkStore } from '$lib/utils/levShifts';
  import { fulfillWorkStore, fulfillRuleStore, FULFILL_REALTIME_KEYS } from '$lib/utils/levFulfill';
  import { myApplicationsStore, MY_REQUESTS_FOCUS, isMyCandidacyItem } from '$lib/utils/levMyApplications';

  // Dialog components
  import { DialogOverlay, DialogContent } from 'svelte-accessible-dialog';
  import { fly } from 'svelte/transition';
  import Levchat from '$lib/components/lev/levchat.svelte';
  import LevDemandPanel from '$lib/components/lev/LevDemandPanel.svelte';
  import StakeShareChip from '$lib/components/stake/StakeShareChip.svelte';
  import Hevel from '$lib/components/lev/hevel.svelte';
  import Rikma from '$lib/components/lev/rikma.svelte';
  import Mesima from '$lib/components/lev/mesima.svelte';
  import { userStore } from '$lib/stores/levStores';

  // The heart shows cards from every rikma the member belongs to, each keeping
  // its books in its own currency (PLAN_MULTI_CURRENCY). One lookup for all of
  // them; a card passes its own projectId to <Money>.
  provideProjectCurrencies((pid) =>
    $projectsStore.find((p) => String(p.id) === String(pid))?.attributes?.currencyCode ?? null
  );
  /** @type {{ data: any }} */
  let { data } = $props();

  // UI State
  let loading = $state(true);
  let error = $state(null);
  // Nothing on screen yet and the first try failed: the spinner says it is still at it.
  let slow = $state(false);
  let gone = false;
  let unsubscribeRealtime = null;
  let unsubscribeFulfill = null;
  let timerCleanup = null;

  // Subscribe to finalSwiperArray from new architecture
  let displayItems = $state([]);

  // UGC translation (PLAN_UGC_TRANSLATION §7.2, §20): one cache lookup for the
  // whole feed, shared by every view — rows, coins and cards read it by context.
  provideLevTranslations(
    clientSurface('levCards', () => levGroups($finalSwiperArray), () => $locale)
  );

  // Subscribe to view mode
  let cards = $state(true);

  // What the member hid from her notices (PLAN_SMART_NOTICES §4) — read once,
  // for the list, whose top is the notices. A backend without the collections, or any failure,
  // reads as "nothing hidden".
  /** @type {import('$lib/notices').NoticeDismissal[]} */
  let noticeDismissals = $state([]);

  // Focused view (?focus= deep-link from hub): show only the matching cards —
  // by ani, or for "my requests" (?focus=myapp) the opening cards that are my
  // own candidacies. Kept as a view-level predicate so the background full load
  // can complete the stores without flooding the screen with every card type.
  /** @type {((item: any) => boolean) | null} */
  let focusFilter = $state(null);

  // Reactive subscriptions
  $effect(() => {
    displayItems = focusFilter
      ? $finalSwiperArray.filter((i) => focusFilter(i))
      : $finalSwiperArray;
    cards = $isCardsView;
  });

  /**
   * What the filter panel is allowed to see: the whole feed, before the kind
   * and project filters, but after a `?focus=` deep-link (which is not a filter
   * the member can clear from the panel — it has its own chip).
   *
   * Counting off `displayItems` instead — which is what this did — meant the
   * panel counted the *filtered* feed: pick one kind and every other kind's
   * count fell to zero, its tile left the strip, and there was no way to move
   * from one kind to another. Same for projects: after picking one, one chip.
   */
  let filterSource = $derived(
    focusFilter ? $mergedFeed.filter((i) => focusFilter(i)) : $mergedFeed
  );

  // One pass over the feed instead of the thirty separate `displayItems.filter`
  // scans this markup used to run — fifteen for the cards view and the same
  // fifteen again for the coins view, on every reactive update.
  let aniCounts = $derived.by(() => {
    /** @type {Record<string, number>} */
    const c = {};
    // The kind tiles count within the project the member is looking at — the
    // two filters are orthogonal — so this one *does* honour `projectFilter`.
    for (const item of filterSource) {
      if ($projectFilter !== null && item.projectId !== $projectFilter) continue;
      c[item.ani] = (c[item.ani] ?? 0) + 1;
    }
    return c;
  });

  /**
   * Counts keyed by the milon key each filter tile actually gates, so a tile is
   * offered exactly when it would filter something. Two of these were wired to
   * the wrong `ani` before: `desi` gates `haluk` (it was counting `hachla`), and
   * `hachla` gates the decision kinds (it was counting `hachlatot`, which no
   * processor emits, so the decisions tile could never appear).
   */
  let counts = $derived({
    sugg: aniCounts.meData ?? 0,
    pend: aniCounts.pends ?? 0,
    asks: aniCounts.askedcoin ?? 0,
    welc: aniCounts.walcomen ?? 0,
    betaha: aniCounts.mtaha ?? 0,
    desi: aniCounts.haluk ?? 0,
    fiap: aniCounts.fiapp ?? 0,
    ppmash: aniCounts.pmashes ?? 0,
    pmashs: aniCounts.huca ?? 0,
    pmaap: aniCounts.wegets ?? 0,
    askmap: aniCounts.askedm ?? 0,
    hachla:
      (aniCounts.hachla ?? 0) +
      (aniCounts.stipend ?? 0) +
      (aniCounts.archObject ?? 0),
    sales: aniCounts.sale ?? 0,
    sheirutp: aniCounts.sheirutp ?? 0,
    purchases: aniCounts.buy ?? 0
  });

  // The menu's badge: the count the home page opens with, kept true while I answer here.
  // A monthly resource's cycles are one card in the feed and a vote each, so they come unfolded.
  const VOTES = new Set(anisForFocus('votes'));
  const waiting = $derived(
    [...$mergedFeed.filter((i) => i.ani !== 'wegets'), ...$processedWegets].filter(
      (i) => VOTES.has(i.ani) && !i.already && !waitsOnOthers(i)
    ).length
  );
  $effect(() => {
    if ($dataMode === 'full') nav.waiting = waiting;
  });

  /**
   * Projects represented in the feed, for the project filter — counted before
   * the project filter itself, so the chip you are *not* on is still offered
   * and "all" is always reachable.
   */
  let uniqueProjects = $derived.by(() => {
    const map = new Map();
    for (const item of filterSource) {
      if (!item.projectId || !item.projectName) continue;
      const row = map.get(item.projectId);
      if (row) row.count++;
      else
        map.set(item.projectId, {
          projectId: item.projectId,
          projectName: item.projectName,
          count: 1
        });
    }
    return [...map.values()];
  });

  /**
   * The filter panel drives the page-level stores directly. Shared by the list
   * and the coin views — and by the coin field's centre diamonds, which used to
   * keep a filter map of their own inside `midi.svelte`.
   */
  function filterShowonly(event) {
    if (event?.kind === 'projects') {
      projectFilter.set(event.id);
      return;
    }
    milon.update((m) => {
      const next = { ...m };
      for (const key of Object.keys(next)) next[key] = false;
      next[event.data] = true;
      return next;
    });
  }

  function filterShowall() {
    projectFilter.set(null);
    milon.update((m) => {
      const next = { ...m };
      for (const key of Object.keys(next)) next[key] = true;
      return next;
    });
  }


  function clearFocus() {
    focusFilter = null;
    projectFilter.set(null);
  }

  // Dialog state
  let isOpen = $state(false);
  let mode = $state(0);
  let eizeish = $state();
  let eizep = $state();
  let eizeme = $state();

  // Tooltip state
  let u = $state(get(t)('lev.page.heartScreen'));

  function close() {
    if (mode !== 4) {
      isOpen = false;
    }
  }

  function user(event) {
    isOpen = false;
    eizeish = event.id;
    mode = 1;
    isOpen = true;
  }

  function chat(payload) {
    console.log('[saleClaim][chat] page.chat received', payload);
    if (payload && payload.forumId) {
      // A named talk (a resource on its way) carries its name to the window.
      if (payload.title) openChatDock(payload.forumId, payload.title);
      else nowChatId.set(payload.forumId);
      isChatOpen.set(true);
      console.log('[saleClaim][chat] page.chat set stores', {
        nowChatId: get(nowChatId),
        isChatOpen: get(isChatOpen)
      });
    } else {
      // Fallback for components that don't pass a payload
      isOpen = false;
      mode = 3;
      isOpen = true;
    }
  }

  function proj(event) {
    isOpen = false;
    eizep = event.id;
    mode = 2;
    isOpen = true;
  }

  function mesima(event) {
    isOpen = false;
    eizeme = event.id;
    mode = 5;
    isOpen = true;
  }

  /** What the open window shows has a page of its own. */
  const fullPage = $derived(
    mode == 1 && eizeish
      ? `/user/${eizeish}`
      : mode == 2 && eizep
        ? `/project/${eizep}`
        : mode == 5 && eizeme
          ? `/availableMission/${eizeme}`
          : null
  );

  function hover(event) {
    u = event.id;
  }

  // M4 receiving side: load committed-but-unpaid site-share contributions so they
  // surface as cards in the swiper (replaces the old top-of-page banner).
  async function loadSiteSharePayables() {
    try {
      const res = await executeAction('getSiteSharePayables', {});
      if (res?.success) {
        siteSharePayablesStore.set(res.data?.payables ?? []);
      }
    } catch (e) {
      console.error('[SiteShare] load payables failed:', e);
    }
  }

  // Gate 3 (§3): open (pending) decisions whose split already auto-approved.
  // The pipeline only surfaces a card for those NOT shown as a haluka card.
  async function loadOpenSiteShareDecisions() {
    try {
      const res = await executeAction('getOpenSiteShareDecisions', {});
      if (res?.success) {
        openSiteShareDecisionsStore.set(res.data?.decisions ?? []);
      }
    } catch (e) {
      console.error('[SiteShare] load open decisions failed:', e);
    }
  }

  // Subsistence stipend (PLAN_STIPEND §8): cycles I owe as a funder and money
  // waiting on my "it arrived" as a recipient. Both amounts are derived
  // server-side from approved hours, so the cards never do the math.
  async function loadStipendWork() {
    try {
      const res = await executeAction('getStipendWork', {});
      if (res?.success) {
        stipendPayablesStore.set(res.data?.payables ?? []);
        stipendConfirmationsStore.set(res.data?.confirmations ?? []);
        stipendAccrualsStore.set(res.data?.accruals ?? []);
        stipendTransfersStore.set(res.data?.transfers ?? []);
        stipendPutAwayStore.set(res.data?.putAwayIn ?? []);
      }
    } catch (e) {
      console.error('[Stipend] load work failed:', e);
    }
  }

  // Shifts (PLAN_SHIFTS §7): cycles waiting on my availability, my places in a
  // published draft, and coming shifts nobody covers. All derived server-side.
  async function loadShiftWork() {
    try {
      const res = await executeAction('getShiftWork', {});
      if (res?.success && res.data) shiftWorkStore.set(res.data);
    } catch (e) {
      console.error('[Shifts] load work failed:', e);
    }
  }

  // Order automation (PLAN_SHOP_OPERATIONS §2.2–2.3): the acts the rikma's
  // agreed steps opened for me, or for a role I hold, and the rules waiting for
  // my answer. Members only — the acts carry the buyer's address, so they are
  // read on the server.
  async function loadFulfillWork() {
    try {
      const res = await executeAction('getFulfillmentWork', {});
      if (res?.success && res.data) {
        fulfillWorkStore.set(res.data.items ?? []);
        fulfillRuleStore.set(res.data.proposals ?? []);
      }
    } catch (e) {
      console.error('[Fulfill] load work failed:', e);
    }
  }

  // Where my candidacies stand (who signed, who has not answered, when silence
  // approves) — shown on the opening's own card in its "already applied" state.
  // Read by candidate: most sit in rikmas I am not in yet. Quiet on failure in
  // the ordinary deck (the cards still work without it); said aloud in the
  // hub's "my requests" view, which is about exactly this.
  async function loadMyApplications(loud = false) {
    try {
      const res = await executeAction('getMyApplications', {});
      if (res?.success && res.data) myApplicationsStore.set(res.data.applications ?? []);
      else if (loud) toast.error($t('lev.myapp.loadFailed'));
    } catch (e) {
      console.error('[MyApplications] load failed:', e);
      if (loud) toast.error($t('lev.myapp.loadFailed'));
    }
  }

  function handleCoinLapach(event) {
    // Remove item from display optimistically
    displayItems = displayItems.filter(
      (item) => item.coinlapach !== event.coinlapach
    );

    // The actual data update will come through socket or next refresh
  }

  // Errors of a background refresh must not blank an already-rendered page —
  // only an expired session needs action; the rest is said by the copy notice.
  const handleBackgroundError = (e) => {
    console.warn('[lev] Background full load failed:', e?.message);
    if (e instanceof Error && e.message.includes('Authentication failed')) {
      toast.error('Your session has expired. Please log in again.');
      goto('/login?from=lev');
    }
  };

  // A saved copy that is about to be replaced is worth a word only when it is
  // old enough to mislead. One the server did not replace is asked for again by
  // itself, and is called a problem only once that has failed a few times in a row.
  const OLD_COPY_MS = 10 * 60 * 1000;
  let retrying = $state(false);
  const failures = $derived($levCopy?.failures ?? 0);
  const trouble = $derived(failures >= TROUBLE_AFTER);
  // Closed by hand (on a phone it lies over the card's title). The retries behind
  // it stay quiet; it shows again when "still loading" turns into a problem.
  /** @type {boolean | null} */
  let closedAtTrouble = $state(null);
  $effect(() => {
    if (!$levCopy) closedAtTrouble = null;
  });
  const copyNotice = $derived.by(() => {
    const copy = $levCopy;
    if (!copy || closedAtTrouble === trouble) return '';
    // The site's own strip on top is already saying it.
    if (!$isOnline || $servedFromCache) return '';
    if (copy.savedAt === null) {
      if (trouble) return `${$t('ui.offline.trouble')} ${$t('lev.page.loadIncomplete')}`;
      return copy.failures ? $t('lev.page.stillLoading') : '';
    }
    if (!copy.failures && Date.now() - copy.savedAt < OLD_COPY_MS) return '';
    const { today, when } = savedWhen(copy.savedAt, $locale);
    const state = $t(trouble ? 'ui.offline.trouble' : 'ui.offline.stillLoading');
    return `${state} ${$t(today ? 'ui.offline.shownToday' : 'ui.offline.shownSince', { when })}`;
  });

  async function retryLoad() {
    retrying = true;
    await initializeLevData(page.data.uid, '', data.lang).catch(handleBackgroundError);
    retrying = false;
  }

  $effect(() => {
    if (failures > 0 && page.data.uid) return retryIn(failures, retryLoad);
  });

  /** @param {number} tries how many have failed so far */
  const beforeNextTry = (tries) => {
    slow = true;
    return new Promise((resolve) => setTimeout(resolve, retryDelay(tries)));
  };

  /**
   * Put the first cards on screen. Throws when it could not.
   * @param {string | null} focusAni
   * @param {string | null} focusProject
   */
  async function firstLoad(focusAni, focusProject) {
    if (focusAni === MY_REQUESTS_FOCUS) {
      // My candidacies are the opening cards of query 83 (asks / askms) —
      // no slice serves them, so this view waits for the main load.
      if (get(dataMode) === 'full') {
        initializeLevData(page.data.uid, '', data.lang).catch(handleBackgroundError);
      } else {
        await initializeLevData(page.data.uid, '', data.lang);
      }
      loading = false;
    } else if (focusAni && get(dataMode) !== 'full') {
      // Quantum (fast) path: load only the requested slice(s), then kick off
      // the full query 83 in the background so the page becomes complete
      // quietly. Skipped when full data is already in memory (client-side
      // nav back from hub) — nothing to speed up.
      const sliceKeys = sliceKeysForFocus(focusAni).filter((k) =>
        runnableSliceKeys().includes(k)
      );

      if (sliceKeys.length > 0) {
        // Load slice(s) first — shows cards immediately with one small request
        await Promise.all(
          sliceKeys.map((key) =>
            loadLevSlice(key, page.data.uid, focusProject ? [focusProject] : null, data.lang)
          )
        );

        loading = false; // show cards right away

        // Full load in background — stores will update reactively when done
        initializeLevData(page.data.uid, '', data.lang).catch(handleBackgroundError);
      } else {
        // Focus type not yet sliceable — fall through to full load
        await initializeLevData(page.data.uid, '', data.lang);
      }
    } else if (get(dataMode) === 'full' || hasValidSnapshot()) {
      // Warm path: full data already in memory (client-side nav back) or a
      // valid localStorage snapshot exists. initializeLevData restores the
      // snapshot synchronously before its network fetch, so the page can
      // render immediately and the fresh query 83 streams in behind it.
      const refresh = initializeLevData(page.data.uid, '', data.lang);
      loading = false;
      refresh.catch(handleBackgroundError);
    } else {
      // Cold path (no snapshot, no focus): the load itself comes in parts
      // and fills the stores as they land — the first one paints the page.
      const stop = dataMode.subscribe((mode) => {
        if (mode !== 'none') loading = false;
      });
      try {
        await initializeLevData(page.data.uid, '', data.lang);
      } catch (e) {
        // Cards are already up: the notice says some are missing. Only a page
        // with nothing on it becomes an error page.
        if (get(dataMode) === 'none') throw e;
        handleBackgroundError(e);
      } finally {
        stop();
      }
    }
  }

  onMount(async () => {
    console.log('=== LEV PAGE MOUNTED (NEW ARCHITECTURE) ===');

    // Sync language stores
    lang.set(data.lang);
    locale.set(data.lang);
    langUs.set(data.lang);
    doesLang.set(true);

    // A network blip while checking the session is not a sign-out (QA C-4):
    // check again before saying anything.
    for (let tries = 1; !page.data.uid && page.data.identityUnreachable && tries < TROUBLE_AFTER; tries++) {
      await beforeNextTry(tries);
      if (gone) return;
      const back = await fetch('/api/whoami').then((r) => r.ok, () => false);
      if (back) await invalidateAll();
      if (gone) return;
    }

    // Check authentication (uid is provided by server if session is valid)
    if (!page.data.uid) {
      // Still not checked: say so and offer a retry instead of throwing the
      // member to /login.
      if (page.data.identityUnreachable) {
        error = $t('common.sessionCheckFailed');
        loading = false;
        return;
      }
      goto('/login?from=lev');
      return;
    }

    // Read deep-link params set by hub chips
    const focusAni = page.url.searchParams.get('focus');
    const focusProject = page.url.searchParams.get('project');

    // Apply the focused view regardless of how the data gets loaded — the
    // whole point of the deep-link is seeing only the requested cards.
    if (focusAni === MY_REQUESTS_FOCUS) {
      focusFilter = isMyCandidacyItem;
    } else if (focusAni) {
      const anis = anisForFocus(focusAni);
      if (anis.length > 0) {
        const set = new Set(anis);
        focusFilter = (i) => set.has(i.ani);
      }
      if (focusProject) {
        projectFilter.set(focusProject);
      }
    }

    // Side channels that don't depend on the lev dataset — start them right
    // away instead of after the (potentially long) data load. The timers store
    // and socket upserts populate reactively whenever they arrive.
    sendToSer({ idL: page.data.uid }, '423myNoticePrefs', 0, 0, false, fetch)
      .then((res) => {
        if (!res?.errors?.length) noticeDismissals = readNoticePrefs(res).dismissals;
      })
      .catch(() => {});
    fetchTimers(page.data.uid, fetch).catch((e) =>
      console.warn('[lev] fetchTimers failed:', e?.message)
    );
    timerCleanup = listenForTimerChanges(page.data.uid, fetch);
    // Scopes an action declared (`realtime`) re-read the slices they touch.
    unsubscribeRealtime = connectLevRealtime(realtimeBus, page.data.uid, data.lang);
    // The fulfil cards are their own server read: a rule proposed, an act
    // opened, taken or passed on anywhere in my rikmas re-reads them.
    unsubscribeFulfill = realtimeBus.subscribe(['project:*'], (batch) => {
      if (batch.resync || batch.changes.some((c) => FULFILL_REALTIME_KEYS.has(c.actionKey))) loadFulfillWork();
    });
    loadSiteSharePayables();
    loadOpenSiteShareDecisions();
    loadStipendWork();
    loadShiftWork();
    loadFulfillWork();
    loadMyApplications(focusAni === MY_REQUESTS_FOCUS);

    for (let tries = 1; ; tries++) {
      try {
        await firstLoad(focusAni, focusProject);
        loading = false;
        console.log('✅ LEV PAGE INITIALIZED SUCCESSFULLY');
        return;
      } catch (e) {
        console.error('❌ Failed to initialize lev page:', e);

        // Handle authentication errors
        if (e instanceof Error && e.message.includes('Authentication failed')) {
          toast.error('Your session has expired. Please log in again.');
          await goto('/login?from=lev');
          return;
        }
        if (tries >= TROUBLE_AFTER) {
          error = $t('ui.offline.trouble'); // the technical reason is in the console
          loading = false; // the error is behind the spinner otherwise
          return;
        }
      }
      await beforeNextTry(tries);
      if (gone) return;
    }
  });

  onDestroy(() => {
    gone = true;
    unsubscribeRealtime?.();
    unsubscribeFulfill?.();
    // Clean up timer listener
    if (timerCleanup) {
      timerCleanup();
    }
    cleanupTimerListener();
    console.log('🧹 LEV PAGE CLEANUP COMPLETE');
  });

</script>

<svelte:head>
  <title>{$t('nav.room.lev')} · 1💗1</title>
</svelte:head>

{#if loading}
  <div class="loading-container">
    <Spinner size="lg" />
    {#if slow}<p role="status">{$t('ui.offline.stillLoading')}</p>{/if}
  </div>
{:else if error}
  <div class="error-container">
    <p>{error}</p>
    <button type="button" onclick={() => location.reload()}>{$t('common.retry')}</button>
  </div>
{:else}
  <!-- Dialog Overlay -->
  <DialogOverlay class="overlay" {isOpen} onDismiss={close}>
    <div transition:fly={{ y: 450, opacity: 0.5, duration: 1000 }}>
      <DialogContent aria-label="form" class="user">
        <div
          class="grid items-center justify-center text-center bg-gradient-to-br from-black via-slate-900 via-slate-800 via-slate-600 to-slate-400"
        >
          <button
            style="margin: 0 auto;"
            onclick={close}
            class="hover:bg-barbi text-barbi hover:text-gold font-bold rounded-full"
            title={$t('common.close')}
            aria-label={$t('common.close')}
          >
            <svg
              style="width:24px;height:24px;z-index:999;"
              viewBox="0 0 24 24"
            >
              <path
                fill="currentColor"
                d="M8.27,3L3,8.27V15.73L8.27,21H15.73L21,15.73V8.27L15.73,3M8.41,7L12,10.59L15.59,7L17,8.41L13.41,12L17,15.59L15.59,17L12,13.41L8.41,17L7,15.59L10.59,12L7,8.41"
              />
            </svg>
          </button>
          {#if fullPage}
            <a class="full-page" href={fullPage}>
              {$t('nav.ui.fullPage')}
              <span class="inline-block ltr:-scale-x-100" aria-hidden="true">←</span>
            </a>
          {/if}
          {#if mode == 1}
            <span>
              <Hevel userId={eizeish} onProj={proj} />
            </span>
          {:else if mode == 2}
            <Rikma projectId={eizep} onUser={user} onMesima={mesima} />
          {:else if mode == 3}
            <Levchat />
          {:else if mode == 4}
            <Spinner size="lg" />
          {:else if mode == 5}
            <Mesima missionId={eizeme} onProject={proj} />
          {/if}
        </div>
      </DialogContent>
    </div>
  </DialogOverlay>

  <div class="chips">
    <!-- Focused-view chip: visible while a ?focus= deep-link filter is active -->
    {#if focusFilter}
      <div class="focus-chip">
        <span>{$t('lev.page.focusChip')}</span>
        <button type="button" onclick={clearFocus}>
          {$t('lev.page.showAll')}
        </button>
      </div>
    {/if}
    {#if copyNotice}
      <!-- What is on screen is not the server's current answer: say since when -->
      <div class="focus-chip" role="status">
        {#if !trouble || retrying}<span class="loading-dot"></span>{/if}
        <span>{copyNotice}</span>
        {#if trouble}
          <button type="button" onclick={retryLoad} disabled={retrying}>
            {$t('common.retry')}
          </button>
        {/if}
        <button
          type="button"
          class="chip-close"
          aria-label={$t('common.close')}
          onclick={() => (closedAtTrouble = trouble)}>✕</button
        >
      </div>
    {:else if !focusFilter && !$levCopy && $dataMode !== 'full'}
      <!-- Progressive load in progress: the first cards are on screen, the rest
           is still streaming in behind them -->
      <div class="focus-chip" role="status">
        <span class="loading-dot"></span>
        <span>{$t('lev.page.stillLoading')}</span>
      </div>
    {/if}
    <StakeShareChip />
  </div>
  
  <!-- Main Content -->
  <Tooltip title={u} ispic={true}>
    {#if $levView === 'list'}
      <Levlist
        dismissals={noticeDismissals}
        low={false}
        arr1={displayItems}
        milon={$milon}
        askedarr={[]}
        declineddarr={[]}
        onHover={hover}
        onUser={user}
        onProj={proj}
        onChat={chat}
        onStart={handleCoinLapach}
        onShowonly={filterShowonly}
        onShowall={filterShowall}
        onView={(v) => levView.set(v)}
        {uniqueProjects}
        {counts}
      />
    {:else if cards}
      <div class="cards-ui">
        <Cardsui
          low={false}
          onHover={hover}
          onView={(v) => levView.set(v)}
          onUser={user}
          onProj={proj}
          onChat={chat}
          onStart={handleCoinLapach}
          arr1={displayItems}
          askedarr={[]}
          declineddarr={[]}
          sug={counts.sugg}
          pen={counts.pend}
          ask={counts.asks}
          wel={counts.welc}
          beta={counts.betaha}
          des={counts.desi}
          fia={counts.fiap}
          pmash={counts.ppmash}
          mashs={counts.pmashs}
          maap={counts.pmaap}
          askma={counts.askmap}
          hachlot={counts.hachla}
          saless={counts.sales}
          sheirutps={counts.sheirutp}
          purchasesn={counts.purchases}
        />
      </div>
    {:else}
      <Coinsui
        onHover={hover}
        onView={(v) => levView.set(v)}
        low={false}
        milon={$milon}
        onShowonly={filterShowonly}
        onShowall={filterShowall}
        {uniqueProjects}
        {counts}
        onMesima={mesima}
        onUser={user}
        onProj={proj}
        onChat={chat}
        onStart={handleCoinLapach}
        adder={[]}
        arr1={displayItems}
        askedarr={[]}
        declineddarr={[]}
        halu={counts.desi}
        askma={counts.askmap}
        maap={counts.pmaap}
        mashs={counts.pmashs}
        pmashd={counts.ppmash}
        fia={counts.fiap}
        beta={counts.betaha}
        pen={counts.pend}
        sug={counts.sugg}
        wel={counts.welc}
        ask={counts.asks}
        saless={counts.sales}
        sheirutps={counts.sheirutp}
        purchasesn={counts.purchases}
        nam={$userStore?.username || page.data.username}
        picLink={$userStore?.profilePic || ''}
        total={''}
      />
    {/if}
  </Tooltip>

  <!-- The maagad's discovery map, one tap away from the heart
       (PLAN_HUB_LEV_DEMAND_SYNC) -->
  <LevDemandPanel />
{/if}

<style>
  .full-page {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    min-height: 2.5rem;
    margin: 0.25rem 1rem 0;
    color: var(--gold);
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 0.25em;
  }
  .chips {
    position: fixed;
    /* Below the cards/coins switch, which owns top:1rem center (z-[1000]) */
    top: 4.5rem;
    inset-inline: calc(1rem + var(--nav-w)) 1rem;
    z-index: 40;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
    pointer-events: none; /* the strip is wide, only the chips are pressed */
  }
  .focus-chip {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.3rem 0.9rem;
    border-radius: 9999px;
    background: rgba(15, 23, 42, 0.85);
    border: 1px solid rgba(179, 135, 40, 0.6);
    color: #fff;
    font-size: 0.75rem;
    backdrop-filter: blur(6px);
  }
  .loading-dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 9999px;
    background: #ff00ae;
    animation: loading-dot-pulse 1.2s ease-in-out infinite;
  }

  @keyframes loading-dot-pulse {
    0%,
    100% {
      opacity: 0.35;
      transform: scale(0.8);
    }
    50% {
      opacity: 1;
      transform: scale(1.1);
    }
  }

  .focus-chip button {
    border: none;
    border-radius: 9999px;
    padding: 0.15rem 0.6rem;
    background: rgba(179, 135, 40, 0.85);
    color: #fff;
    font-size: 0.7rem;
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
  }
  .focus-chip .chip-close {
    background: none;
    padding: 0.15rem 0.3rem;
  }
  .focus-chip button:disabled {
    opacity: 0.6;
    cursor: default;
  }

  .loading-container {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 1rem;
    height: 100vh;
    color: #fde68a;
  }

  .error-container {
    display: flex;
    justify-content: center;
    align-items: center;
    flex-direction: column;
    gap: 1rem;
    height: 100vh;
    padding-inline: 1rem;
    text-align: center;
    color: #fde68a;
  }
  .error-container button {
    border: none;
    border-radius: 9999px;
    padding: 0.5rem 1.4rem;
    background: #b38728;
    color: #fff;
    font-weight: 600;
    cursor: pointer;
  }

  :global([data-svelte-dialog-content].user) {
    width: 90vw;
    z-index: 1000;
    padding: 0px;
    margin-top: 10px;
    margin-bottom: 10px;
  }

  :global([data-svelte-dialog-overlay].overlay) {
    z-index: 1000;
  }

  @media (min-width: 568px) {
    :global([data-svelte-dialog-content].user) {
      width: 80vw;
      margin-top: 10px;
      margin-bottom: 10px;
      z-index: 1000;
    }

    :global([data-svelte-dialog-overlay].overlay) {
      z-index: 1000;
      height: 100vh;
    }
  }

  .cards-ui {
    max-height: 100vh;
    max-width: 100vw;
    overflow: hidden;
  }
</style>
