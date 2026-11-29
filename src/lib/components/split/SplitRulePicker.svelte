<script>
  /**
   * Pick when a rikma splits its profits (docs/inprogress/PLAN_SPLIT_SCHEDULE.md §2).
   * A controlled picker: `rule` is bound, and always a valid rule
   * (normalizeSplitRule accepts every value it produces).
   */
  import { t, locale } from '$lib/translations';
  import { SPLIT_FREQS } from '$lib/haluka/splitRule';

  /** @type {{ rule: any, name?: string }} */
  let { rule = $bindable({ freq: 'monthly', day: 1 }), name = 'split-rule' } = $props();

  let loc = $derived($locale === 'en' ? 'en-GB' : $locale);
  const weekdayName = (i) => new Date(Date.UTC(2026, 10, 29 + i)).toLocaleDateString(loc, { weekday: 'long', timeZone: 'UTC' });
  const monthName = (m) => new Date(Date.UTC(2024, m - 1, 1)).toLocaleDateString(loc, { month: 'long', timeZone: 'UTC' });
  const daysInMonth = (m) => new Date(Date.UTC(2024, m, 0)).getUTCDate();

  // What each frequency starts from when picked — the last day/month the member chose is kept.
  let weekday = $state(rule?.weekday ?? 0);
  let monthDay = $state(rule?.freq === 'monthly' ? rule.day : 1);
  let month = $state(rule?.month ?? 1);
  let yearDay = $state(rule?.freq === 'yearly' ? rule.day : 1);

  function build(freq) {
    if (freq === 'weekly') return { freq, weekday: Number(weekday) };
    if (freq === 'monthly') return { freq, day: Number(monthDay) };
    if (freq === 'yearly') return { freq, month: Number(month), day: Math.min(Number(yearDay), daysInMonth(Number(month))) };
    return { freq };
  }
  const pick = (freq) => (rule = build(freq));
  const refresh = () => (rule = build(rule?.freq ?? 'monthly'));
</script>

<div class="srp">
  <div class="srp-pills" role="radiogroup" aria-label={$t('moach.splitRule.whenLegend')}>
    {#each SPLIT_FREQS as f (f)}
      <button
        type="button"
        role="radio"
        class="srp-pill"
        class:srp-pill-on={rule?.freq === f}
        aria-checked={rule?.freq === f}
        onclick={() => pick(f)}>{$t(`moach.splitRule.freqShort.${f}`)}</button
      >
    {/each}
  </div>

  {#if rule?.freq === 'weekly'}
    <label class="srp-field">
      <span>{$t('moach.splitRule.onWeekday')}</span>
      <select name="{name}-weekday" bind:value={weekday} onchange={refresh}>
        {#each [0, 1, 2, 3, 4, 5, 6] as d (d)}<option value={d}>{weekdayName(d)}</option>{/each}
      </select>
    </label>
  {:else if rule?.freq === 'monthly'}
    <label class="srp-field">
      <span>{$t('moach.splitRule.onMonthDay')}</span>
      <select name="{name}-day" bind:value={monthDay} onchange={refresh}>
        {#each Array.from({ length: 31 }, (_, i) => i + 1) as d (d)}<option value={d}>{d}</option>{/each}
      </select>
    </label>
    {#if Number(monthDay) > 28}<p class="srp-hint">{$t('moach.splitRule.shortMonth')}</p>{/if}
  {:else if rule?.freq === 'yearly'}
    <div class="srp-row">
      <label class="srp-field">
        <span>{$t('moach.splitRule.onMonth')}</span>
        <select name="{name}-month" bind:value={month} onchange={refresh}>
          {#each Array.from({ length: 12 }, (_, i) => i + 1) as m (m)}<option value={m}>{monthName(m)}</option>{/each}
        </select>
      </label>
      <label class="srp-field">
        <span>{$t('moach.splitRule.onMonthDay')}</span>
        <select name="{name}-yday" bind:value={yearDay} onchange={refresh}>
          {#each Array.from({ length: daysInMonth(Number(month)) }, (_, i) => i + 1) as d (d)}<option value={d}>{d}</option>{/each}
        </select>
      </label>
    </div>
  {:else if rule?.freq === 'onPropose'}
    <p class="srp-hint">{$t('moach.splitRule.onProposeHint')}</p>
  {/if}
</div>

<style>
  .srp {
    display: grid;
    gap: 10px;
  }
  .srp-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .srp-pill {
    padding: 6px 14px;
    border-radius: 999px;
    border: 1px solid var(--surface-line);
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 14px;
  }
  .srp-pill-on {
    border-color: var(--barbi-pink);
    background: var(--barbi-pink);
    color: #fff;
    font-weight: 700;
  }
  .srp-row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  .srp-field {
    display: grid;
    gap: 4px;
    font-size: 14px;
  }
  .srp-field select {
    padding: 6px 10px;
    border-radius: 10px;
    border: 1px solid var(--surface-line);
    background: transparent;
    color: inherit;
    min-width: 140px;
  }
  .srp-hint {
    margin: 0;
    font-size: 13px;
    color: rgb(var(--surface-muted-rgb));
  }
</style>
