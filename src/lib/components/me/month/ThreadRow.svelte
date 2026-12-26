<script>
  /**
   * ThreadRow — one resource out of the member's hands: whose it is now, and until
   * when. Or days they closed for themselves, which they can open again here.
   */
  import { t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import { chipKey, sourceKey } from '$lib/resources/bookingView.js';
  import { isBlocked } from '$lib/resources/ledgerView.js';

  /**
   * @typedef {Object} Props
   * @property {import('$lib/resources/bookingView.js').BookingView} booking
   * @property {number} now
   * @property {import('./format.js').MonthFormat} fmt
   * @property {() => void} [onChanged]
   */

  /** @type {Props} */
  let { booking, now, fmt, onChanged } = $props();

  let party = $derived(booking.counterparty);
  let blocked = $derived(isBlocked(booking));
  /** Closed days end where the next day begins, so the last of them is a moment earlier. */
  let last = $derived(
    booking.end ? fmt.date(blocked ? new Date(booking.end).getTime() - 1 : booking.end, now) : ''
  );
  let first = $derived(fmt.date(booking.start, now));
  let when = $derived(
    booking.handedOver || (blocked && first === last)
      ? first
      : last
        ? `${first} – ${last}`
        : $t('me.month.since', { date: first })
  );

  let removing = $state(false);
  let failed = $state(false);
  async function unblock() {
    removing = true;
    failed = false;
    const result = await executeAction(
      'cancelResourceBooking',
      { bookingId: booking.id.replace('booking:', '') },
      { showErrorToast: false, skipUpdateStrategy: true }
    ).catch(() => null);
    removing = false;
    if (result?.success && result.data?.cancelled) onChanged?.();
    else failed = true;
  }
</script>

<li class="flex gap-3 py-2.5">
  <span class={['stitch mt-1 shrink-0', { blocked }]} aria-hidden="true"></span>
  <div class="min-w-0 flex-1">
    <div class="flex items-baseline justify-between gap-3">
      <p class="min-w-0 font-semibold text-surfaceInk" dir="auto">
        {booking.spName}{#if !blocked && booking.quantity > 1}&nbsp;<bdi>×{fmt.count(booking.quantity)}</bdi>{/if}
      </p>
      <p class="shrink-0 text-sm text-surfaceMuted">{$t(blocked ? sourceKey(booking.source) : chipKey(booking))}</p>
    </div>
    <p class="text-sm text-surfaceMuted">
      {#if blocked}
        {#if booking.note}<bdi>{booking.note}</bdi> ·{/if}
      {:else if party.kind === 'project' && party.id}
        <a class="hover:underline" href="/moach/{party.id}" dir="auto">{party.name}</a> ·
      {:else}
        <bdi>{party.name || $t(sourceKey(booking.source))}</bdi> ·
      {/if}
      <bdi>{when}</bdi>
    </p>
    {#if blocked && booking.status !== 'done' && onChanged}
      <button type="button" class="unblock" disabled={removing} onclick={unblock}>{$t('me.month.block.remove')}</button>
      {#if failed}<p class="text-sm text-surfaceInk" role="alert">{$t('me.month.block.removeFailed')}</p>{/if}
    {/if}
  </div>
</li>

<style>
  .stitch {
    width: 4px;
    border-radius: 2px;
    background: repeating-linear-gradient(180deg, var(--thread) 0 7px, transparent 7px 10px);
  }
  .stitch.blocked {
    background: repeating-linear-gradient(180deg, var(--surface-muted) 0 3px, transparent 3px 6px);
  }
  .unblock {
    min-height: 2.25rem;
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--surface-accent);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  .unblock:disabled {
    opacity: 0.55;
  }
  .unblock:focus-visible {
    outline: 2px solid var(--surface-accent);
    outline-offset: 2px;
  }
</style>
