<script>
  /**
   * MonthTrend — the hours of the last twelve months, a colour per rikma. Every
   * bar is the way to its month.
   */
  import { t } from '$lib/translations';

  /**
   * @typedef {Object} Props
   * @property {{ month: string, hours: number, byRikma: Record<string, number> }[]} trend
   * @property {string} month - the one on screen
   * @property {string[]} order - rikmas in the order of their colours
   * @property {(rikmaId: string) => string} colorOf
   * @property {(rikmaId: string) => string} nameOf
   * @property {import('./format.js').MonthFormat} fmt
   * @property {(month: string) => void} onMonth
   */

  /** @type {Props} */
  let { trend, month, order, colorOf, nameOf, fmt, onMonth } = $props();

  let peak = $derived(Math.max(1, ...trend.map((m) => m.hours)));
  let bars = $derived(
    trend.map((m) => ({
      ...m,
      parts: order.filter((id) => m.byRikma[id]).map((id) => ({ id, hours: m.byRikma[id] })),
      label: [
        `${fmt.month(m.month)}: ${$t('me.month.hoursShort', { hours: fmt.hours(m.hours) })}`,
        ...order.filter((id) => m.byRikma[id]).map((id) => `${nameOf(id)} ${fmt.hours(m.byRikma[id])}`)
      ].join('\n')
    }))
  );
</script>

<div class="trend">
  {#each bars as bar (bar.month)}
    <button
      type="button"
      class={['bar', { on: bar.month === month }]}
      aria-label={bar.label}
      aria-pressed={bar.month === month}
      title={bar.label}
      onclick={() => onMonth(bar.month)}
    >
      <span class="figure">{bar.hours ? fmt.count(Math.round(bar.hours)) : ''}</span>
      <span class="plot">
        <span class="stack" style:height="{(bar.hours / peak) * 100}%">
          {#each bar.parts as part (part.id)}
            <span style:flex-grow={part.hours} style:background={colorOf(part.id)}></span>
          {/each}
        </span>
      </span>
      <span class="name">{fmt.monthNarrow(bar.month)}</span>
    </button>
  {/each}
</div>

<style>
  .trend {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 2px;
  }
  .bar {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 0;
    padding: 4px 0;
    border-radius: 8px;
    color: var(--surface-muted);
    font-size: 0.6875rem;
    line-height: 1.4;
  }
  .bar:hover {
    background: var(--surface-2);
  }
  .bar:focus-visible {
    outline: 2px solid var(--surface-accent);
  }
  .figure {
    height: 1rem;
    font-variant-numeric: tabular-nums;
  }
  .plot {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    width: 100%;
    height: 7rem;
    border-bottom: 1px solid var(--surface-line);
  }
  .stack {
    width: min(70%, 24px);
    display: flex;
    flex-direction: column-reverse;
    gap: 2px;
    border-radius: 4px 4px 0 0;
    overflow: hidden;
  }
  .stack > span {
    flex: 1 1 0;
    min-height: 1px;
  }
  .name {
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
  }
  .on {
    color: var(--surface-ink);
    font-weight: 700;
  }
  .on .plot {
    border-bottom: 2px solid var(--surface-accent);
  }
</style>
