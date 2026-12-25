<script>
  /** ThreadRow — one resource out of the member's hands: whose it is now, and until when. */
  import { t } from '$lib/translations';
  import { chipKey, sourceKey } from '$lib/resources/bookingView.js';

  /**
   * @typedef {Object} Props
   * @property {import('$lib/resources/bookingView.js').BookingView} booking
   * @property {number} now
   * @property {import('./format.js').MonthFormat} fmt
   */

  /** @type {Props} */
  let { booking, now, fmt } = $props();

  let party = $derived(booking.counterparty);
  let when = $derived(
    booking.handedOver
      ? fmt.date(booking.start, now)
      : booking.end
        ? `${fmt.date(booking.start, now)} – ${fmt.date(booking.end, now)}`
        : $t('me.month.since', { date: fmt.date(booking.start, now) })
  );
</script>

<li class="flex gap-3 py-2.5">
  <span class="stitch mt-1 shrink-0" aria-hidden="true"></span>
  <div class="min-w-0 flex-1">
    <div class="flex items-baseline justify-between gap-3">
      <p class="min-w-0 font-semibold text-surfaceInk" dir="auto">
        {booking.spName}{#if booking.quantity > 1}&nbsp;<bdi>×{fmt.count(booking.quantity)}</bdi>{/if}
      </p>
      <p class="shrink-0 text-sm text-surfaceMuted">{$t(chipKey(booking))}</p>
    </div>
    <p class="text-sm text-surfaceMuted">
      {#if party.kind === 'project' && party.id}
        <a class="hover:underline" href="/moach/{party.id}" dir="auto">{party.name}</a>
      {:else}
        <bdi>{party.name || $t(sourceKey(booking.source))}</bdi>
      {/if}
      · <bdi>{when}</bdi>
    </p>
  </div>
</li>

<style>
  .stitch {
    width: 4px;
    border-radius: 2px;
    background: repeating-linear-gradient(180deg, var(--thread) 0 7px, transparent 7px 10px);
  }
</style>
