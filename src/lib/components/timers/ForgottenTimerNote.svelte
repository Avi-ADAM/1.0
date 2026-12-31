<script lang="ts">
  /**
   * What a member sees about a timer that has been running for hours: the
   * question before it stops by itself, or — after it did — that the end time
   * is the clock's and not theirs ($lib/timers/forgotten). Nothing otherwise.
   */
  import { toast } from 'svelte-sonner';
  import { t, locale } from '$lib/translations';
  import { page } from '$app/state';
  import { executeAction } from '$lib/client/actionClient';
  import { fetchTimers } from '$lib/stores/timers';
  import { clockOf, isAboutStretch, openSince, pendingStop, wasAutoStopped } from '$lib/timers/forgotten';

  let {
    timer,
    onFix
  }: {
    /** A row of the `timers` store. */
    timer: any;
    /** Take the member to the end time of this stretch. */
    onFix: () => void;
  } = $props();

  const HOUR_MS = 3_600_000;

  const active = $derived(timer?.attributes?.activeTimer?.data ?? null);
  const clock = $derived(clockOf(active?.attributes));
  const intervals = $derived<{ start: string; stop?: string | null }[]>(active?.attributes?.timers ?? []);
  const since = $derived(timer?.running ? openSince(intervals) : null);
  const stopsAt = $derived(since != null && isAboutStretch(clock, since) ? pendingStop(clock) : null);
  const stopped = $derived(timer?.running ? null : (intervals.find((i) => wasAutoStopped(i, clock)) ?? null));

  let busy = $state(false);

  /** `18:00`, with the day when it is not today. */
  function clockTime(at: number) {
    const d = new Date(at);
    const today = d.toDateString() === new Date().toDateString();
    return d.toLocaleString($locale === 'he' ? 'he-IL' : $locale || 'en', {
      ...(today ? {} : { weekday: 'long' }),
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }

  const hoursBetween = (from: number, to: number) => Math.round((to - from) / HOUR_MS);

  async function keepRunning() {
    if (busy || !active?.id) return;
    busy = true;
    try {
      const res = await executeAction('timerKeepRunning', { timerId: String(active.id) }, { skipUpdateStrategy: true });
      if (!res?.success) {
        toast.error($t('timers.forgottenError'));
        return;
      }
      if (res.data?.running) toast.success($t('timers.forgottenKept', { count: res.data.askAgainHours }));
      else toast.info($t('timers.forgottenGone'));
      if (page.data?.uid) await fetchTimers(page.data.uid, fetch, { isRemoteUpdate: true });
    } finally {
      busy = false;
    }
  }
</script>

{#if stopsAt != null && since != null}
  <div class="fn" role="status">
    <p>{$t('timers.forgottenAsk', { hours: hoursBetween(since, Date.now()), time: clockTime(stopsAt) })}</p>
    <div class="fn-actions">
      <button type="button" class="fn-main" onclick={keepRunning} disabled={busy} aria-busy={busy}>
        {$t('timers.forgottenKeep')}
      </button>
      <button type="button" onclick={onFix} disabled={busy}>{$t('timers.forgottenFinished')}</button>
    </div>
  </div>
{:else if stopped?.stop}
  <div class="fn" role="status">
    <p>
      {$t('timers.forgottenStopped', {
        hours: hoursBetween(new Date(stopped.start).getTime(), new Date(stopped.stop).getTime())
      })}
    </p>
    <div class="fn-actions">
      <button type="button" class="fn-main" onclick={onFix}>{$t('timers.forgottenFixEnd')}</button>
    </div>
  </div>
{/if}

<style>
  .fn {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.65rem 0.75rem;
    border: 1px solid rgba(212, 175, 55, 0.55);
    border-radius: 8px;
    background: rgba(212, 175, 55, 0.12);
    font-size: 0.85rem;
    line-height: 1.45;
    text-align: start;
  }
  .fn p {
    margin: 0;
  }
  .fn-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .fn button {
    border: 1px solid currentColor;
    border-radius: 6px;
    background: transparent;
    color: inherit;
    padding: 0.4rem 0.8rem;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
  }
  .fn button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .fn .fn-main {
    background: #d4af37;
    border-color: #d4af37;
    color: #1a1405;
  }
  :global(html.business) .fn {
    background: var(--surface-2);
    border-color: var(--surface-line);
    color: var(--surface-ink);
  }
  :global(html.business) .fn .fn-main {
    background: var(--barbi-pink);
    border-color: var(--barbi-pink);
    color: var(--gold);
  }
</style>
