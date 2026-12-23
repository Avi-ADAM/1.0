<!--
  AskChoice — the number a giver sends with their resource, before they send it: their
  own value for it or the rikma's offer, and what will be recorded once the members
  agreed. `value` stays null until they choose; the parent sends
  `askedPrice({ open, sp, value })`, the very number shown here.
-->
<script lang="ts">
  import { t } from '$lib/translations';
  import Money from '$lib/components/money/Money.svelte';
  import AgreedValue from './AgreedValue.svelte';
  import { applicationTerms, askedOver, askedPrice, standingPrice } from '$lib/resources/value';

  type Props = {
    /** The need: easy, price, hm, kindOf, sqadualed, sqadualedf. */
    open: Record<string, any>;
    /** My resource: myp, unit, kindOf. */
    sp?: Record<string, any> | null;
    projectId?: string | number | null;
    recurring?: boolean;
    value?: number | null;
  };
  let { open, sp = null, projectId = null, recurring = false, value = $bindable(null) }: Props = $props();

  const uid = $props.id();
  const offered = $derived(standingPrice(open));
  const own = $derived(askedPrice({ open, sp }));
  const sent = $derived(askedPrice({ open, sp, value }));
  const ask = $derived(askedOver({ open, sp, value: sent }));
  const terms = $derived(applicationTerms({ open, sp, round: ask }));
</script>

<div class="flex flex-col gap-2">
  {#if offered > 0 && own !== offered}
    <fieldset class="m-0 flex flex-col gap-2 border-0 p-0">
      <legend class="pb-1 text-sm font-semibold text-gray-900 dark:text-white">{$t('lev.agreed.choose')}</legend>
      {#each [{ key: 'mine', number: own }, { key: 'offer', number: offered }] as option (option.key)}
        <label
          class="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-gray-300 bg-white px-3 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
        >
          <input
            type="radio"
            name="{uid}-ask"
            checked={sent === option.number}
            onchange={() => (value = option.number)}
            class="h-5 w-5 accent-[#c8155f]"
          />
          <span>{$t(option.key === 'mine' ? 'lev.agreed.chooseMine' : 'lev.agreed.chooseOffer')}</span>
          <strong class="ms-auto"><Money amount={option.number} {projectId} fraction="full" /></strong>
        </label>
      {/each}
    </fieldset>
  {/if}

  <AgreedValue {terms} {projectId} {recurring} />

  {#if ask?.hm}
    <p class="m-0 text-sm text-gray-700 dark:text-gray-300">
      {$t('lev.agreed.fewerUnits', { count: ask.hm, total: Number(open.hm) })}
    </p>
  {/if}
  {#if offered === 0}
    <p class="m-0 text-sm text-gray-700 dark:text-gray-300">{$t('lev.agreed.noOffer')}</p>
  {:else if sent > offered}
    <p class="m-0 text-sm text-gray-700 dark:text-gray-300">{$t('lev.agreed.more')}</p>
  {:else if sent < offered}
    <p class="m-0 text-sm text-gray-700 dark:text-gray-300">{$t('lev.agreed.less')}</p>
  {/if}
</div>
