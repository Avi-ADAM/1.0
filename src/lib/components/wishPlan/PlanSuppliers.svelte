<script lang="ts">
  /**
   * The suppliers who wait for an answer of the people who pay together
   * (docs/inprogress/PLAN_GROUP_BUYERS.md §3). Any of them answers for all: inside what was
   * signed it goes out at once, and outside it waits here for signatures.
   */
  import { toast } from 'svelte-sonner';
  import { t, locale } from '$lib/translations';
  import { nameOf } from '$lib/translation/memberName';
  import { formatMoney, intlLocale } from '$lib/money/format.js';
  import { MIN_NOTE } from '$lib/wish/proposalRounds.js';
  import type { AskView } from '$lib/wish/payers.js';
  import type { PayMove } from '$lib/wishPlan/client.js';

  interface Props {
    asks: AskView[];
    currency: string;
    busy: boolean;
    /** The reason it was refused, or null. */
    onstep: (move: PayMove) => Promise<string | null>;
    /** Opens the viewer's own amount. */
    onraise: () => void;
  }
  let { asks, currency, busy, onstep, onraise }: Props = $props();

  /** The one whose counter is being written. */
  let writing = $state('');
  let amount = $state<number | null>(null);
  let price = $state<number | null>(null);
  let note = $state('');
  let failed = $state({ id: '', text: '' });

  const money = (n: number) => formatMoney(n, currency, $locale);
  const when = (iso: string) => new Date(iso).toLocaleString(intlLocale($locale), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const terms = (kind: AskView['kind'], n: number | null, p: number | null) =>
    [p === null ? '' : money(p), n ? $t(kind === 'mission' ? 'wishPlan.suppliers.hours' : 'wishPlan.suppliers.quantity', { count: n }) : ''].filter(Boolean).join(' · ');

  function write(a: AskView) {
    writing = a.id;
    amount = a.held?.amount ?? a.amount;
    price = a.held?.price ?? a.price;
    note = a.held?.note ?? '';
    failed = { id: '', text: '' };
  }

  async function answer(a: AskView, move: PayMove) {
    const reason = await onstep(move);
    failed = { id: a.id, text: reason ? $t(reason === 'changed' ? 'wishPlan.suppliers.moved' : reason === 'limited' ? 'wishPlan.err.limited' : 'wishPlan.err.failed') : '' };
    if (reason) return;
    writing = '';
    // Still here: it waits for signatures, and its own line says so.
    if (!asks.some((x) => x.id === a.id)) toast.success($t('wishPlan.suppliers.sent'));
  }

  function counter(e: SubmitEvent, a: AskView) {
    e.preventDefault();
    const same = amount === a.amount && price === a.price;
    if (same) failed = { id: a.id, text: $t('wishPlan.suppliers.same') };
    else void answer(a, { step: 'counter', id: a.id, round: a.round, amount, price, note: note.trim() });
  }
</script>

<h3>{$t('wishPlan.suppliers.title')}</h3>
<ul>
  {#each asks as a (a.id)}
    <li>
      <p class="head">
        <strong dir="auto">{a.name || $t('wishPlan.suppliers.offer')}</strong>
        {#if a.supplier}<span dir="auto">{$nameOf(a.supplier)}</span>{/if}
        <span>{terms(a.kind, a.amount, a.price)}</span>
      </p>
      {#if a.note}<p class="note" dir="auto">{a.note}</p>{/if}
      {#if a.held}
        <p>
          {a.held.do === 'approve' ? $t('wishPlan.suppliers.heldApprove') : $t('wishPlan.suppliers.heldCounter', { terms: terms(a.kind, a.held.amount, a.held.price) })}
          {$t('wishPlan.suppliers.heldWaits')}
        </p>
      {/if}
      {#if a.inside}
        <p class="meta">
          {$t('wishPlan.suppliers.inside')}
          {#if a.until}{$t('wishPlan.suppliers.until', { when: when(a.until) })}{/if}
        </p>
      {:else}
        <p class="warn">
          {a.short ? $t('wishPlan.suppliers.short', { amount: money(a.short) }) : $t('wishPlan.suppliers.unsigned')}
          {#if !a.held}{$t('wishPlan.suppliers.outside')}{/if}
        </p>
      {/if}
      {#if a.part !== null}<p class="meta">{$t('wishPlan.suppliers.part', { amount: money(a.part) })}</p>{/if}
      {#if failed.id === a.id && failed.text}<p class="warn" role="alert">{failed.text}</p>{/if}

      {#if writing === a.id}
        <form onsubmit={(e) => counter(e, a)}>
          <label><span>{$t(a.kind === 'mission' ? 'wishPlan.suppliers.hoursLabel' : 'wishPlan.suppliers.quantityLabel')}</span>
            <input type="number" inputmode="decimal" min="0" step="0.25" bind:value={amount} /></label>
          <label><span>{$t('wishPlan.suppliers.priceLabel')} ({currency})</span>
            <input type="number" inputmode="decimal" min="0" step="0.01" required bind:value={price} /></label>
          <label><span>{$t('wishPlan.suppliers.why')}</span>
            <textarea rows="2" dir="auto" required minlength={MIN_NOTE} maxlength="600" bind:value={note}></textarea></label>
          <div class="row">
            <button class="btn small" disabled={busy}>{$t('wishPlan.suppliers.send')}</button>
            <button type="button" class="link-btn" onclick={() => (writing = '')}>{$t('wishPlan.form.cancel')}</button>
          </div>
        </form>
      {:else}
        <div class="row">
          {#if !a.held}
            <button type="button" class="btn small" disabled={busy} onclick={() => answer(a, { step: 'approve', id: a.id, round: a.round })}>{$t('wishPlan.suppliers.approve')}</button>
          {/if}
          {#if a.short}<button type="button" class={a.held ? 'btn small' : 'link-btn'} onclick={onraise}>{$t('wishPlan.suppliers.raise')}</button>{/if}
          {#if a.canCounter}<button type="button" class="link-btn" disabled={busy} onclick={() => write(a)}>{$t('wishPlan.suppliers.counter')}</button>{/if}
        </div>
      {/if}
    </li>
  {/each}
</ul>

<style>
  h3 {
    margin: 1.4rem 0 0;
    font-size: 1.1rem;
    font-weight: 700;
  }
  p {
    margin: 0.4rem 0 0;
  }
  ul {
    display: grid;
    gap: 0.8rem;
    margin: 0.7rem 0 0;
    padding: 0;
    list-style: none;
  }
  li {
    max-width: 38rem;
    padding: 0.9rem 1rem 1rem;
    border-radius: 14px;
    background: var(--wash);
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    gap: 0.1rem 0.9rem;
    margin: 0;
  }
  .note {
    padding-inline-start: 0.9rem;
    border-inline-start: 3px solid var(--line);
    white-space: pre-line;
  }
  form {
    margin-top: 0.9rem;
  }
  .meta {
    font-size: 0.94rem;
    color: var(--ink-soft);
  }
  .warn {
    font-weight: 600;
    color: var(--rose);
  }
  .row {
    margin-top: 0.8rem;
  }
</style>
