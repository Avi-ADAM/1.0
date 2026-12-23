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
  import { resourcePeriods, resourceValue, type ResourceTerms } from '$lib/resources/value';

  type Props = {
    terms: ResourceTerms;
    projectId?: string | number | null;
    /** A recurring need: the number is agreed per cycle, and each cycle is approved on its own. */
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
  const value = $derived(recurring ? Number(terms.price) || 0 : resourceValue(terms));
  const per = $derived(
    terms.kindOf === 'perUnit'
      ? $t('lev.cards.dowegeot.perUnit')
      : terms.kindOf === 'monthly'
        ? $t('lev.cards.dowegeot.perMonth')
        : terms.kindOf === 'yearly'
          ? $t('lev.cards.voteCard.perYear')
          : ''
  );
  /** "price × how many", when the value is made of that. */
  const count = $derived(terms.kindOf === 'perUnit' ? Number(terms.units) || 0 : periods);
  const countWords = $derived.by(() => {
    if (count === null) return '';
    const [one, many] =
      terms.kindOf === 'perUnit'
        ? [$t('lev.cards.dowegeot.oneUnit'), $t('lev.cards.dowegeot.units')]
        : terms.kindOf === 'monthly'
          ? [$t('lev.cards.voteCard.oneMonth'), $t('lev.cards.dowegeot.months')]
          : [$t('lev.cards.voteCard.oneYear'), $t('lev.cards.voteCard.years')];
    return count === 1 ? one : `${count.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${many}`;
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
  {#if count !== null}
    <p class="m-0 text-sm text-gray-600 dark:text-gray-300">
      <Money amount={terms.price} {projectId} fraction="full" />
      {per} × {countWords}
    </p>
  {/if}
  <OfferGap {asked} {offered} {per} {giverName} {mine} {projectId} />
</div>
