<script lang="ts">
  /**
   * Price negotiation on a product request — both sides see the same panel
   * (docs/inprogress/PLAN_CONCIERGE_LOCAL_PROVIDERS.md §6). The rules are
   * src/lib/sheirut/quoteState.ts; this only shows them and calls the actions.
   *
   * Seller: an open price asks for a quote; any version the customer put on the
   *   table can be answered with another (approving it is the page's existing
   *   approve button, which the server now allows only when it is theirs to).
   * Customer: the seller's version can be accepted, or answered with another.
   * Either way, the waiting side sees who holds the turn and when silence
   * turns the last version into the deal.
   *
   * A version is price, quantity and dates together (PLAN_NEGOTIATION_EVERYWHERE
   * N5): "yes, but next week" is a counter, not a refusal. `?counter=1` on the
   * page opens the form — the lev card's counter button lands here.
   */
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import Money from '$lib/components/money/Money.svelte';
  import { locale, t } from '$lib/translations';
  import { intlOf } from '$lib/i18n/locales.js';
  import { toast } from 'svelte-sonner';
  import { invalidateAll } from '$app/navigation';
  import { QUOTE_FIELDS, quoteVersions } from '$lib/nego/agreements';
  import VersionCompare from '$lib/components/nego/VersionCompare.svelte';
  import QuoteCounter from './QuoteCounter.svelte';
  import { customerCanAccept, type QuoteState, type QuoteSide } from '$lib/sheirut/quoteState';

  let {
    sheirutpendId,
    side,
    quote,
    silenceAt = null,
    productName = '',
    projectName = ''
  }: {
    sheirutpendId: string;
    side: QuoteSide;
    quote: QuoteState;
    /** When the rikma's clock runs out, if one is running. */
    silenceAt?: string | null;
    productName?: string;
    projectName?: string;
  } = $props();

  let formOpen = $state(false);
  let busy = $state(false);

  // A request's dates are days, kept as midnight UTC.
  const showDay = (iso: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? ''
      : d.toLocaleDateString(intlOf($locale), { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
  };
  const datesLine = (s: string | null, f: string | null) =>
    s || f ? `${showDay(s) || '…'} – ${showDay(f) || '…'}` : '';

  const myTurn = $derived(quote.turn === side && !(side === 'customer' && quote.acceptedByCustomer));
  const canAccept = $derived(side === 'customer' && customerCanAccept(quote));
  const versions = $derived(quoteVersions(quote, who));
  const counterLabel = $derived(
    quote.openPrice && side === 'provider' ? $t('deals.quote.propose') : $t('deals.quote.counter')
  );
  const silent = $derived(silenceAt && quote.rounds.length > 0 && !quote.openPrice ? silenceAt : null);

  const status = $derived.by(() => {
    if (quote.acceptedByCustomer) {
      return side === 'customer' ? $t('deals.quote.youAcceptedWaitRikma') : $t('deals.quote.acceptedWaitRikma');
    }
    if (myTurn) return $t('deals.quote.yourTurn');
    return quote.turn === 'customer' ? $t('deals.quote.waitingCustomer') : $t('deals.quote.waitingProvider');
  });

  function who(roundSide: QuoteSide): string {
    if (roundSide === side) return $t('deals.quote.whoYou');
    return roundSide === 'provider' ? $t('deals.quote.whoShop') : $t('deals.quote.whoCustomer');
  }

  function fmtDate(iso: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString(intlOf($locale), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  onMount(() => {
    if (page.url.searchParams.get('counter') === '1') formOpen = true;
  });

  async function run(actionKey: string, params: Record<string, unknown>, okMsg: string) {
    if (busy) return;
    busy = true;
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionKey, params })
      });
      const out = await res.json();
      if (!out?.success) {
        const msg = typeof out?.error === 'string' ? out.error : out?.error?.message;
        throw new Error(msg || $t('deals.quote.error'));
      }
      toast.success(out?.data?.settled ? $t('deals.quote.settledToast') : okMsg);
      formOpen = false;
      await invalidateAll();
    } catch (err) {
      console.error('[QuotePanel]', actionKey, err);
      toast.error(err instanceof Error ? err.message : $t('deals.quote.error'));
    } finally {
      busy = false;
    }
  }

  const send = (q: { price: number; quant: number; startDate: string | null; finnishDate: string | null; note: string }) =>
    run('quoteSheirutpend', { sheirutpendId, ...q }, $t('deals.quote.sent'));
  const accept = () => run('acceptSheirutQuote', { sheirutpendId }, $t('deals.quote.acceptedToast'));
</script>

<section class="nego-ui quote">
  <div class="head">
    <span class="title">{$t('deals.quote.title')}</span>
    <span class="status" class:mine={myTurn}>{status}</span>
  </div>

  <div class="now">
    {#if quote.openPrice}
      <span class="amount open">{$t('deals.quote.byQuote')}</span>
    {:else}
      <span class="amount"><Money amount={quote.total ?? 0} /></span>
      {#if quote.quant !== 1}
        <span class="calc"><Money amount={quote.price ?? 0} /> × {quote.quant}</span>
      {/if}
    {/if}
    {#if datesLine(quote.startDate, quote.finnishDate)}
      <span class="calc">{datesLine(quote.startDate, quote.finnishDate)}</span>
    {/if}
  </div>

  {#if quote.openPrice}
    <p class="hint">
      {side === 'provider' ? $t('deals.quote.openHintProvider') : $t('deals.quote.openHintCustomer')}
    </p>
  {/if}

  {#if silent}
    <p class="hint">{$t('deals.quote.silence', { date: fmtDate(silent) })}</p>
  {/if}

  <div class="btns">
    {#if canAccept}
      <button class="primary" type="button" onclick={accept} disabled={busy}>{$t('deals.quote.accept')}</button>
    {/if}
    <button class="ghost" type="button" onclick={() => (formOpen = true)} disabled={busy}>{counterLabel}</button>
  </div>

  {#if versions.length > 1}
    <VersionCompare {versions} fields={QUOTE_FIELDS} title={$t('nego.v.versions', { count: versions.length })} />
  {/if}
</section>

{#if formOpen}
  <QuoteCounter
    {versions}
    title={productName || $t('deals.quote.title')}
    kicker={[projectName, counterLabel].filter(Boolean).join(' · ')}
    deadline={silent}
    sending={busy}
    onsend={send}
    onClose={() => (formOpen = false)}
  />
{/if}

<style>
  .quote {
    margin: 0 0 20px;
    padding: 20px;
    border-radius: 18px;
    border: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
    background: var(--surface, #fff);
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .title {
    font-weight: 700;
    font-size: 1.05rem;
  }
  .status {
    font-size: 0.88rem;
    font-weight: 500;
    padding: 4px 12px;
    border-radius: 999px;
    background: var(--surface-2, #f7f5ef);
    color: var(--surface-muted, #6b6156);
  }
  .status.mine {
    background: var(--nego-table);
    color: var(--nego-table-ink);
  }
  .now {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 4px 14px;
  }
  .amount {
    font-size: 1.9rem;
    font-weight: 700;
    line-height: 1.2;
  }
  .amount.open {
    font-size: 1.3rem;
  }
  .calc {
    font-size: 0.95rem;
    color: var(--surface-muted, #6b6156);
  }
  .hint {
    margin: 0;
    font-size: 0.95rem;
    line-height: 1.5;
    color: var(--surface-muted, #6b6156);
  }
  .btns {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
  .btns button {
    min-height: 46px;
    padding: 0 22px;
    border-radius: 13px;
    font-size: 1rem;
    font-weight: 500;
    border: 1px solid transparent;
  }
  .btns button:focus-visible {
    outline: 2px solid var(--surface-accent, #b80069);
    outline-offset: 2px;
  }
  .primary {
    background: var(--surface-accent, #b80069);
    color: var(--surface, #fff);
  }
  .ghost {
    background: transparent;
    border-color: var(--surface-line, rgba(0, 0, 0, 0.1)) !important;
    color: inherit;
  }
  .ghost:hover {
    border-color: var(--surface-accent, #b80069) !important;
  }
  .btns button:disabled {
    opacity: 0.5;
    cursor: default;
  }
</style>
