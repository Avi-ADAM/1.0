<script>
  /**
   * This month's hours above the timers, and the way to the month itself
   * (docs/inprogress/PLAN_TWO_SIDES.md §5.2). The sum is the month page's own
   * ($lib/me/activity). Until it is known, and when it cannot be read, the line
   * is only the way there: never a zero nobody counted.
   */
  import { page } from '$app/state';
  import { t, locale } from '$lib/translations';
  import { sendToSer } from '$lib/send/sendToSer.js';
  import { clock } from '$lib/stores/clock.svelte';
  import { timers } from '$lib/stores/timers';
  import { monthFormat } from '$lib/components/me/month/format.js';
  import { monthKey, monthOf, piecesOf, readWork } from '$lib/me/activity.js';

  /**
   * @typedef {Object} Props
   * @property {boolean} [ready] the page has its timers, so this read comes second
   * @property {boolean} [floating] over the dials, which fill the whole screen
   */

  /** @type {Props} */
  let { ready = true, floating = false } = $props();

  /** @type {import('$lib/me/activity.js').Work | null} */
  let work = $state.raw(null);
  let asked = false;

  let running = $derived($timers.filter((x) => x.running).map((x) => x.mId).join());
  $effect(() => {
    void running;
    if (!ready || !page.data.uid) return;
    // After a start or a stop, once it has been written down.
    const wait = setTimeout(read, asked ? 2500 : 0);
    asked = true;
    return () => clearTimeout(wait);
  });

  async function read() {
    try {
      const res = await sendToSer({ id: String(page.data.uid) }, '37getUserTimers', 0, 0, false, fetch);
      const mine = res?.data?.usersPermissionsUser?.data?.attributes;
      if (mine) work = readWork(mine);
    } catch (e) {
      console.warn('[timers] the month did not load:', e);
    }
  }

  let fmt = $derived(monthFormat($locale));
  let hours = $derived(
    work && monthOf(monthKey(clock.minutes), work, piecesOf(work.sessions, clock.minutes), []).hours
  );
</script>

<a class="month" class:floating href="/me/calendar">
  {hours === null ? $t('nav.room.month') : $t('timers.month', { hours: fmt.hours(hours) })}
  <span class="arrow" aria-hidden="true">←</span>
</a>

<style>
  .month {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    color: var(--surface-accent);
    font-size: 14px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .arrow {
    font-family: system-ui, sans-serif;
  }
  .month:dir(ltr) .arrow {
    transform: scaleX(-1);
  }
  .floating {
    position: fixed;
    inset-block-start: 12px;
    inset-inline-start: calc(var(--nav-w) + 12px);
    padding: 0 18px;
    border: 2px solid #eee8aa;
    border-radius: 999px;
    background: #b80069;
    color: #fff1b8;
    font-size: 17px;
    box-shadow: 0 3px 12px rgba(122, 16, 80, 0.4);
  }
</style>
