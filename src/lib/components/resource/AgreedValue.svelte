<!--
  AgreedValue — the one number an approval stands on: what the rikma records once
  everyone agreed ($lib/resources/value, the same function the books use). When the two
  sides named different numbers it also says who named which, so nobody approves a
  number without knowing where it came from.

  @example <AgreedValue terms={standing} {asked} {offered} giverName="Noa" {projectId} />
-->
<script lang="ts">
  import { t } from '$lib/translations';
  import Money from '$lib/components/money/Money.svelte';
  import OfferGap from './OfferGap.svelte';
  import { cycleValue, resourcePeriods, resourceUnits, resourceValue, type ResourceTerms } from '$lib/resources/value';

  type Props = {
    terms: ResourceTerms;
    projectId?: string | number | null;
    /** A recurring need: what is agreed is one cycle, all its units, and each is approved on its own. */
    recurring?: boolean;
    /** What the giver asked for, and what the rikma offered. */
    asked?: number | null;
    offered?: number | null;
    giverName?: string | null;
    /** The reader is the giver. */
    mine?: boolean;
  };
  let {
    terms,
    projectId = null,
    recurring = false,
    asked = null,
    offered = null,
    giverName = null,
    mine = false
  }: Props = $props();

  const periods = $derived(recurring ? null : resourcePeriods(terms));
  const value = $derived(recurring ? cycleValue(terms) : resourceValue(terms));
  const per = $derived(
    terms.kindOf === 'perUnit'
      ? $t('lev.cards.dowegeot.perUnit')
      : terms.kindOf === 'daily'
        ? $t('lev.cards.common.perDay')
      : terms.kindOf === 'monthly'
        ? $t('lev.cards.dowegeot.perMonth')
        : terms.kindOf === 'yearly'
          ? $t('lev.cards.voteCard.perYear')
          : ''
  );
  const words = (count: number, one: string, many: string) =>
    count === 1 ? one : `${count.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${many}`;
  /** What the price is multiplied by: units, days, months or years, or both. */
  const counts = $derived.by(() => {
    const units = resourceUnits(terms);
    const list: string[] = [];
    if (terms.kindOf === 'perUnit' || units !== 1) {
      list.push(words(units, $t('lev.cards.dowegeot.oneUnit'), $t('lev.cards.dowegeot.units')));
    }
    if (periods !== null) {
      list.push(
        terms.kindOf === 'daily'
          ? words(periods, $t('lev.cards.common.oneDay'), $t('lev.cards.common.days'))
        : terms.kindOf === 'monthly'
          ? words(periods, $t('lev.cards.voteCard.oneMonth'), $t('lev.cards.dowegeot.months'))
          : words(periods, $t('lev.cards.voteCard.oneYear'), $t('lev.cards.voteCard.years'))
      );
    }
    return list;
  });
</script>

<div class="flex flex-col gap-1">
  <p class="m-0 flex flex-wrap items-baseline gap-x-2 text-gray-900 dark:text-white">
    <span class="text-sm font-semibold">{$t(recurring ? 'lev.agreed.perCycle' : 'lev.agreed.title')}</span>
    <span class="text-xl font-extrabold text-barbi dark:text-pink-300">
      <Money amount={value} {projectId} fraction="full" />
      {#if recurring && per}<span class="text-sm font-semibold">{per}</span>{/if}
    </span>
  </p>
  {#if counts.length}
    <p class="m-0 text-sm text-gray-600 dark:text-gray-300">
      <Money amount={terms.price} {projectId} fraction="full" />
      {per} × {counts.join(' × ')}
    </p>
  {/if}
  <OfferGap {asked} {offered} {per} {giverName} {mine} {projectId} />
</div>
