<script lang="ts">
  /** A number under negotiation: type it, step it, or take one somebody already put on the table. */
  import { t } from '$lib/translations';
  import CurrencySymbol from '$lib/components/money/CurrencySymbol.svelte';
  import { useProjectCurrency } from '$lib/money/context.svelte';
  import NegoField from '$lib/components/nego/NegoField.svelte';
  import BidLine from '$lib/components/nego/BidLine.svelte';
  import { stepFor } from '$lib/nego/bidLine';
  import type { Bid } from '$lib/nego/versions';

  type Props = {
    /** The version on the table. */
    number?: any;
    numberb?: any;
    lebel?: string;
    /** Said after the number: hours, months. */
    unit?: string;
    money?: boolean;
    projectId?: string | number | null;
    /** Every number that was on the table for this term. */
    bids?: Bid[];
    min?: number;
    max?: number;
    step?: number;
    /** Nothing was said yet, so a 0 is an answer too. */
    unsaid?: boolean;
  };
  let {
    number,
    numberb = $bindable(),
    lebel = '',
    unit = '',
    money = false,
    projectId = null,
    bids = [],
    min = 0,
    max = Infinity,
    step,
    unsaid = false
  }: Props = $props();

  const id = $props.id();
  const currencyOf = useProjectCurrency();
  let emptied = $state(false);
  const now = $derived(Number(numberb) || 0);
  const was = $derived(Number(number) || 0);
  const changed = $derived(Math.abs(now - was) >= 0.005 || (unsaid && numberb != null));

  function set(v: number) {
    const next = Math.min(max, Math.max(min, Math.round(v * 100) / 100));
    // Back to the old number is the old value itself, so nothing is sent for it.
    numberb = next === was && !unsaid ? number : next;
    emptied = false;
  }
  function typed(v: number) {
    if (Number.isFinite(v)) set(v);
    else {
      set(min);
      emptied = true;
    }
  }
  /** To the next round figure, not merely further by one step. */
  function move(dir: 1 | -1) {
    const by = step ?? stepFor(now);
    set(dir > 0 ? Math.floor(now / by + 1e-9) * by + by : Math.ceil(now / by - 1e-9) * by - by);
  }
</script>

<NegoField label={lebel} inputId={id} {changed} onundo={() => (numberb = number)}>
  <div class="stepper">
    <button type="button" class="nego-soft" disabled={now <= min} onclick={() => move(-1)} aria-label={$t('nego.v.less')}>−</button>
    <span class="box">
      {#if money}<CurrencySymbol currency={currencyOf(projectId)} class="sign" />{/if}
      <input
        {id}
        type="number"
        inputmode="decimal"
        {min}
        step="any"
        dir="ltr"
        value={emptied ? '' : now}
        oninput={(e) => typed(e.currentTarget.valueAsNumber)}
        onblur={() => (emptied = false)}
      />
      {#if unit}<span class="unit">{unit}</span>{/if}
    </span>
    <button type="button" class="nego-soft" disabled={now >= max} onclick={() => move(1)} aria-label={$t('nego.v.more')}>+</button>
  </div>
  {#if bids.length > 1 || (changed && bids.length)}
    <BidLine {bids} mine={now} {money} {projectId} onpick={set} />
  {/if}
</NegoField>

<style>
  .stepper {
    display: flex;
    align-items: stretch;
    gap: 8px;
    max-width: 340px;
  }
  .stepper .nego-soft {
    flex: none;
    width: 48px;
    min-height: 48px;
    padding: 0;
    font-size: 1.4rem;
    font-weight: 400;
    line-height: 1;
  }
  .stepper .nego-soft:disabled {
    opacity: 0.4;
  }
  .box {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 0 12px;
    border-radius: 11px;
    background: var(--surface, #fff);
    border: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
    color: var(--surface-muted, #6b6156);
  }
  .box:focus-within {
    outline: 2px solid var(--surface-accent, #b80069);
    border-color: transparent;
  }
  input {
    width: 100%;
    min-width: 0;
    height: 46px;
    border: 0;
    outline: 0;
    background: transparent;
    text-align: center;
    font-size: 1.35rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--surface-ink, #2b2620);
    appearance: textfield;
    -moz-appearance: textfield;
  }
  input::-webkit-inner-spin-button,
  input::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  .box :global(.sign) {
    font-size: 1.05rem;
  }
  .unit {
    white-space: nowrap;
    font-size: 0.9rem;
  }
</style>
