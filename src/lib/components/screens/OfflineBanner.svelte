<script>
  /**
   * Says so when the browser has no network, and — briefly — when it comes
   * back. The reconnect and the background refresh themselves happen in
   * socketClient (resume) and the realtime bus (resync); this is only the
   * explanation, so a member does not act on a screen they cannot trust.
   *
   * A third state: the network is there but the server did not answer, and a
   * page was given the copy this device saved ($lib/offline/readCache, G1). It
   * asks again by itself; until it has failed a few times in a row that is just
   * "still loading", with the hour the copy is from. Only then is it a problem.
   */
  import { invalidateAll } from '$app/navigation';
  import { t, locale } from '$lib/translations';
  import { isOnline } from '$lib/stores/network';
  import { askCopiesAgain, servedFromCache } from '$lib/offline/readCache';
  import { SW_PAGE } from '$lib/offline/swBridge';
  import { TROUBLE_AFTER, retryIn, savedWhen } from '$lib/offline/retry';
  import { realtimeBus } from '$lib/realtime/bus.svelte';

  const trouble = $derived(($servedFromCache?.failures ?? 0) >= TROUBLE_AFTER);
  const saved = $derived($servedFromCache && savedWhen($servedFromCache.savedAt, $locale));

  let asking = $state(false);
  async function askAgain() {
    if (asking) return;
    asking = true;
    const news = await askCopiesAgain();
    asking = false;
    // The server is back with something else than what is shown: refresh the page.
    if (news.includes(SW_PAGE)) await invalidateAll();
    if (news.length > 0) await realtimeBus.resync();
  }

  // Every failure sets the store anew, and with it the next wait.
  $effect(() => {
    if ($servedFromCache) return retryIn($servedFromCache.failures, askAgain);
  });

  let showBack = $state(false);

  // Driven by the store's subscription, not an $effect: the flag and the timer
  // are not reactive reads, so nothing re-runs and cancels the "back" timer.
  $effect(() => {
    let wasOffline = false;
    let backTimer;
    const off = isOnline.subscribe((on) => {
      clearTimeout(backTimer);
      if (!on) {
        wasOffline = true;
        showBack = false;
      } else if (wasOffline) {
        wasOffline = false;
        showBack = true;
        backTimer = setTimeout(() => (showBack = false), 4000);
      }
    });
    return () => {
      off();
      clearTimeout(backTimer);
    };
  });
</script>

{#if !$isOnline}
  <div
    class="sticky top-0 z-50 border-b border-gold bg-black/85 px-4 py-2 text-center"
    role="status"
    aria-live="polite"
  >
    <p class="text-barbi text-sm sm:text-base font-bold">
      {$t('ui.offline.title')}
      <span class="text-gold font-normal">{$t('ui.offline.body')}</span>
    </p>
  </div>
{:else if saved}
  <div
    class="sticky top-0 z-50 border-b border-gold bg-black/85 px-4 py-2 text-center"
    role="status"
    aria-live="polite"
  >
    <p class="text-gold text-sm sm:text-base">
      <span class="font-bold">{$t(trouble ? 'ui.offline.trouble' : 'ui.offline.stillLoading')}</span>
      {$t(saved.today ? 'ui.offline.shownToday' : 'ui.offline.shownSince', { when: saved.when })}
      {#if trouble}
        <button
          type="button"
          class="ms-2 rounded-full bg-gold px-3 py-0.5 font-bold text-black disabled:opacity-60"
          onclick={askAgain}
          disabled={asking}>{$t('common.retry')}</button
        >
      {/if}
    </p>
  </div>
{:else if showBack}
  <div
    class="sticky top-0 z-50 border-b border-gold bg-black/85 px-4 py-2 text-center"
    role="status"
    aria-live="polite"
  >
    <p class="text-gold text-sm sm:text-base">{$t('ui.offline.back')}</p>
  </div>
{/if}
