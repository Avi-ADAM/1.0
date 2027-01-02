<script>
  /**
   * ShiftRow — one coming shift: when, in which rikma, and whether the member comes or
   * waits in line. The plan's name leads to the rikma's roster, where swaps live.
   */
  import { t, locale } from '$lib/translations';
  import { timeRange } from '$lib/shifts/format';

  /** @type {{ shift: import('$lib/server/shifts/mine').MyShift, day?: string }} `day`: the date in words, in a list that has no heading per day. */
  let { shift, day = '' } = $props();
</script>

<li class="flex gap-3 py-2.5">
  <span class="mark mt-1 shrink-0" aria-hidden="true"></span>
  <div class="min-w-0 flex-1">
    <div class="flex items-baseline justify-between gap-3">
      <p class="font-semibold tabular-nums text-surfaceInk">
        {#if day}{day} · {/if}<bdi>{timeRange(shift.start, shift.end, shift.timeZone, $locale || 'he')}</bdi>
      </p>
      <p class="shrink-0 text-sm text-surfaceMuted">
        {shift.rank === 1 ? $t('shifts.grid.youComing') : $t('shifts.grid.youBackup', { rank: shift.rank })}{#if shift.draft}
          · {$t('shifts.me.draft')}{/if}
      </p>
    </div>
    {#if shift.projectId}
      <p class="text-sm text-surfaceMuted">
        <a class="name-link" href="/moach/{shift.projectId}" dir="auto">{shift.projectName}</a> ·
        <a class="name-link" href="/moach/{shift.projectId}/shifts" dir="auto">{shift.planName || $t('shifts.me.toRoster')}</a>
      </p>
    {/if}
  </div>
</li>

<style>
  /* Hours not worked yet: the outline of a column, as the calendar draws them. */
  .mark {
    width: 6px;
    border: 1.5px dashed var(--surface-muted);
    border-radius: 3px;
  }
</style>
