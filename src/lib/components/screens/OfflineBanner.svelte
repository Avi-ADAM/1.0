<script>
  /**
   * Says so when the browser has no network, and — briefly — when it comes
   * back. The reconnect and the background refresh themselves happen in
   * socketClient (resume) and the realtime bus (resync); this is only the
   * explanation, so a member does not act on a screen they cannot trust.
   *
   * A third state: the network is there but the server is not, and a page was
   * given the copy this device saved ($lib/offline/readCache, G1) — say from
   * when, so a member knows how old what they read is.
   */
  import { t, locale } from '$lib/translations';
  import { isOnline } from '$lib/stores/network';
  import { servedFromCache } from '$lib/offline/readCache';

  const savedWhen = $derived.by(() => {
    const at = $servedFromCache?.savedAt;
    if (!at) return '';
    try {
      return new Intl.DateTimeFormat($locale || undefined, {
        dateStyle: 'short',
        timeStyle: 'short'
      }).format(new Date(at));
    } catch {
      return new Date(at).toLocaleString();
    }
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
{:else if $servedFromCache}
  <div
    class="sticky top-0 z-50 border-b border-gold bg-black/85 px-4 py-2 text-center"
    role="status"
    aria-live="polite"
  >
    <p class="text-barbi text-sm sm:text-base font-bold">
      {$t('ui.offline.cachedTitle')}
      <span class="text-gold font-normal">{$t('ui.offline.cachedBody', { when: savedWhen })}</span>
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
