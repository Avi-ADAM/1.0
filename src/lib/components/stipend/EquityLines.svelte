<script>
  import { useFormatMoney } from '$lib/money/context.svelte';
  /**
   * What a stipend payment does to the two contributions, to the agora: whoever
   * confirms it signs both sides, so both are said, the reader's own first.
   */
  import { t } from '$lib/translations';
  import { MUTED } from './ui.js';

  /**
   * @typedef {Object} Props
   * @property {'funder'|'recipient'} side - whose card this is
   * @property {number} credit - ₪ of equity the funder gains
   * @property {number} debit - ₪ of equity the recipient gives up
   * @property {string} [otherName] - the other party
   */

  /** @type {Props} */
  let { side, credit, debit, otherName = '' } = $props();
  const fmtMoney = useFormatMoney();
  const money = (/** @type {number} */ n) => fmtMoney(n, null, { fraction: 'full' });
</script>

{#if credit > 0 || debit > 0}
  <p class="{MUTED} leading-relaxed">
    {#if side === 'recipient'}
      {debit > 0
        ? $t('stipend.cycle.equityRecipient', { count: money(debit) })
        : $t('stipend.cycle.equityRecipientNone')}
      {#if credit > 0 && otherName}{$t('stipend.cycle.equityFunderOther', { name: otherName, count: money(credit) })}{/if}
    {:else}
      {$t('stipend.cycle.equityFunder', { count: money(credit) })}
      {#if debit > 0 && otherName}{$t('stipend.cycle.equityRecipientOther', { name: otherName, count: money(debit) })}{/if}
    {/if}
  </p>
{/if}
