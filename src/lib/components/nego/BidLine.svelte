<script lang="ts">
  /**
   * Every number that was on the table for one term, each under whoever said it, and
   * where yours falls between them. Tapping one takes it.
   */
  import { locale, t } from '$lib/translations';
  import { intlOf } from '$lib/i18n/locales.js';
  import { nameOf } from '$lib/translation/memberName';
  import { useFormatMoney, useProjectCurrency } from '$lib/money/context.svelte';
  import { authorOf } from '$lib/nego/people';
  import { spread } from '$lib/nego/bidLine';
  import type { Bid } from '$lib/nego/versions';
  import PersonDot from './PersonDot.svelte';

  type Props = {
    bids: Bid[];
    mine: number;
    money?: boolean;
    projectId?: string | number | null;
    onpick: (value: number) => void;
  };
  let { bids, mine, money = false, projectId = null, onpick }: Props = $props();

  const fmt = useFormatMoney();
  const currencyOf = useProjectCurrency();
  const say = (v: number) =>
    money ? fmt(v, currencyOf(projectId)) : v.toLocaleString(intlOf($locale), { maximumFractionDigits: 2 });
  const near = (a: number, b: number) => Math.abs(a - b) < 0.005;

  // A long negotiation has more numbers than a line can hold: the latest ones stay.
  const shown = $derived([...bids].sort((a, b) => +b.onTable - +a.onTable || b.n - a.n).slice(0, 6));
  const points = $derived.by(() => {
    const all: { value: number; bid: Bid | null }[] = shown.map((bid) => ({ value: bid.value, bid }));
    if (!all.some((p) => near(p.value, mine))) all.push({ value: mine, bid: null });
    all.sort((a, b) => a.value - b.value);
    const at = spread(all.map((p) => p.value));
    return all.map((p, i) => ({ ...p, at: at[i], who: p.bid ? authorOf(p.bid, projectId, $nameOf, $t) : null }));
  });
</script>

<div class="bid-line">
  <span class="track" aria-hidden="true"></span>
  {#each points as p (p.bid ? `v${p.bid.n}` : 'mine')}
    {#if p.bid && p.who}
      <button
        type="button"
        class="bid"
        style="inset-inline-start:{p.at}%"
        aria-pressed={near(p.value, mine)}
        title={p.who.name}
        aria-label={$t(p.bid.onTable ? 'nego.v.takeTable' : 'nego.v.takeBid', { value: say(p.value), name: p.who.name })}
        onclick={() => onpick(p.value)}
      >
        <PersonDot person={p.who} size={30} gold={p.bid.onTable} picked={near(p.value, mine)} />
        <span class="num">{say(p.value)}</span>
      </button>
    {:else}
      <span class="mine" style="inset-inline-start:{p.at}%">
        <span class="pin"></span>
        <span class="num">{say(p.value)}</span>
      </span>
    {/if}
  {/each}
</div>

<style>
  .bid-line {
    position: relative;
    height: 62px;
    margin: 4px 6px 0;
  }
  .track {
    position: absolute;
    inset-inline: 0;
    top: 19px;
    border-top: 2px dashed var(--nego-stitch);
  }
  .bid,
  .mine {
    position: absolute;
    top: 0;
    width: 64px;
    margin-inline-start: -32px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    padding-top: 5px;
    transition: inset-inline-start 0.22s ease;
  }
  .num {
    font-size: 0.8rem;
    line-height: 1.2;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    color: var(--surface-muted, #6b6156);
  }
  .mine .num,
  .bid[aria-pressed='true'] .num {
    font-weight: 700;
    color: var(--surface-accent, #b80069);
  }
  .pin {
    width: 18px;
    height: 18px;
    margin: 6px;
    border-radius: 50%;
    background: var(--surface-accent, #b80069);
    box-shadow: 0 0 0 5px color-mix(in srgb, var(--surface-accent, #b80069) 20%, transparent);
  }
  .bid:hover .num {
    text-decoration: underline;
  }
  .bid:focus-visible {
    outline: 2px solid var(--surface-accent, #b80069);
    outline-offset: 1px;
    border-radius: 12px;
  }
  @media (prefers-reduced-motion: reduce) {
    .bid,
    .mine {
      transition: none;
    }
  }
</style>
