<script>
  /**
   * ComingShifts — every shift the member has ahead, from every rikma, by day. From today
   * on, whatever month is open: on the last day of one, what matters is in the next.
   * A day here is the day where the shift is.
   */
  import { t, locale } from '$lib/translations';
  import { dayLabel, localDateKey } from '$lib/shifts/format';
  import ShiftRow from './ShiftRow.svelte';

  /**
   * @type {{
   *   shifts: { mode: import('$lib/server/shifts/mode').ShiftsMode, rows: import('$lib/server/shifts/mine').MyShift[] },
   *   failed: boolean
   * }}
   */
  let { shifts, failed } = $props();

  let days = $derived.by(() => {
    /** @type {Map<string, typeof shifts.rows>} */
    const out = new Map();
    for (const s of shifts.rows) {
      const key = localDateKey(s.start, s.timeZone);
      out.set(key, [...(out.get(key) ?? []), s]);
    }
    return [...out];
  });
  let instead = $derived(
    shifts.mode === 'off'
      ? 'shifts.page.off'
      : failed
        ? 'shifts.page.loadError'
        : shifts.mode === 'shadow'
          ? 'shifts.me.shadow'
          : days.length
            ? ''
            : 'shifts.me.empty'
  );
</script>

{#if instead}
  <p class="py-10 text-center text-surfaceMuted">{$t(instead)}</p>
{:else}
  {#each days as [day, rows] (day)}
    <section class="mb-4">
      <h3 class="border-b border-surfaceLine pb-1 font-bold text-surfaceInk">{dayLabel(day, $locale || 'he')}</h3>
      <ul>
        {#each rows as shift (shift.id)}<ShiftRow {shift} />{/each}
      </ul>
    </section>
  {/each}
{/if}

<style>
  h3 {
    font-family: inherit;
  }
  ul > :global(li + li) {
    border-top: 1px solid var(--surface-line);
  }
</style>
