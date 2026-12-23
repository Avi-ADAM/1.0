<!--
  OfferGap — who offered what, when the giver and the rikma named different numbers for
  a resource. Says nothing when they named the same one, or when only one of them did.
-->
<script lang="ts">
  import { t } from '$lib/translations';
  import Money from '$lib/components/money/Money.svelte';

  type Props = {
    asked?: number | null;
    offered?: number | null;
    /** What the numbers are for, when they are not the whole: "per unit", "per month". */
    per?: string;
    giverName?: string | null;
    mine?: boolean;
    projectId?: string | number | null;
    /** The second number is what was agreed in the end, not the rikma's opening offer. */
    agreed?: boolean;
  };
  let {
    asked = null,
    offered = null,
    per = '',
    giverName = null,
    mine = false,
    projectId = null,
    agreed = false
  }: Props = $props();
</script>

{#if asked != null && offered != null && Number(asked) !== Number(offered)}
  <p class="m-0 flex flex-wrap gap-x-3 text-sm text-gray-700 dark:text-gray-300">
    <span>
      {mine
        ? $t('lev.agreed.askedMine')
        : giverName
          ? $t('lev.agreed.asked', { name: giverName })
          : $t('lev.agreed.askedAnon')}
      <strong><Money amount={asked} {projectId} fraction="full" /></strong>
      {per}
    </span>
    <span>
      {$t(agreed ? 'lev.agreed.settled' : 'lev.agreed.offered')}
      <strong><Money amount={offered} {projectId} fraction="full" /></strong>
      {per}
    </span>
  </p>
{/if}
