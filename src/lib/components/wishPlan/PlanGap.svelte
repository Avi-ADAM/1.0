<script lang="ts">
  /**
   * One question or one row of a living wish, with what a visitor can do about it
   * and — for its owner — what people offered and the row's own figures.
   * Everything said here is an offer until the owner puts it in.
   */
  import { untrack } from 'svelte';
  import { t, locale } from '$lib/translations';
  import { formatMoney } from '$lib/money/format.js';
  import type { PlanOp } from '$lib/wishPlan/ops.js';
  import type { OfferView, QuestionView, RowView } from '$lib/wishPlan/view.js';
  import type { Prefill } from '$lib/wishPlan/client.js';
  import AskSomeone from './AskSomeone.svelte';

  interface Offered {
    kind: 'answer' | 'me' | 'someone';
    text: string;
    name: string;
    contact: string;
    website: string;
  }
  interface Props {
    gap: RowView | QuestionView;
    owner: boolean;
    signedIn: boolean;
    /** The visitor's own first name, when they are signed in. */
    me?: string;
    title: string;
    path: string;
    currency: string;
    /** The link opened on this gap. */
    focused?: boolean;
    prefill?: Prefill | null;
    busy: boolean;
    /** Resolves to an error key, or null when it was taken in. */
    onoffer: (o: Offered) => Promise<string | null>;
    onops: (ops: PlanOp[]) => Promise<boolean>;
  }
  let { gap, owner, signedIn, me = '', title, path, currency, focused = false, prefill = null, busy, onoffer, onops }: Props = $props();

  const row = $derived('takenBy' in gap ? gap : null);
  const question = $derived('answer' in gap ? gap : null);
  const filled = $derived(!!row?.takenBy || !!row?.found || !!question?.answer);
  const money = (n: number) => formatMoney(n, currency, $locale, { fraction: 'whole' });
  const price = $derived(!row || row.low === null || row.high === null ? '' : row.low === row.high ? money(row.low) : `${money(row.low)}\u00a0–\u00a0${money(row.high)}`);

  let open = $state<'' | Offered['kind'] | 'ask' | 'edit'>(
    // Someone sent this person here for this one thing: the form is already open.
    untrack(() => (focused && !owner && !filled ? (prefill?.kind ?? (question ? 'answer' : '')) : ''))
  );
  let text = $state(untrack(() => (focused && prefill ? prefill.text : '')));
  let name = $state(untrack(() => me));
  let contact = $state('');
  let website = $state('');
  let error = $state('');
  let sent = $state(false);

  let low = $state<number | null>(null);
  let high = $state<number | null>(null);
  let label = $state('');

  function show(what: typeof open) {
    open = open === what ? '' : what;
    error = '';
    if (what === 'edit') {
      label = gap.name;
      low = row?.low ?? null;
      high = row?.high ?? null;
    }
  }

  async function send(e: SubmitEvent) {
    e.preventDefault();
    if (open !== 'answer' && open !== 'me' && open !== 'someone') return;
    if (owner) {
      const op: PlanOp = question ? { op: 'answer', key: gap.key, text, by: name } : { op: 'assign', key: gap.key, name };
      if (await onops([op])) {
        open = '';
        text = '';
      }
      return;
    }
    const failed = await onoffer({ kind: open, text, name, contact, website });
    error = failed ? $t(`wishPlan.err.${failed}`) : '';
    if (!failed) {
      sent = true;
      open = '';
      text = '';
    }
  }

  async function saveEdit(e: SubmitEvent) {
    e.preventDefault();
    const ops: PlanOp[] = [];
    if (label.trim() && label.trim() !== gap.name) ops.push({ op: 'rename', key: gap.key, label });
    const num = (v: number | null) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
    // The figure is now the owner's word, not the agent's guess.
    if (row && (num(low) !== row.low || num(high) !== row.high)) ops.push({ op: 'setSpec', key: gap.key, spec: { low: num(low), high: num(high), basis: 'said', sourceUrl: null } });
    if (!ops.length || (await onops(ops))) open = '';
  }

  const settle = (o: OfferView, to: 'in' | 'aside' | 'new') => onops([{ op: 'settle', id: o.id, to }]);
</script>

<li class={['gap', { filled, focused }]} id={`gap-${gap.key}`}>
  <div class="head">
    <h3 dir="auto">{gap.name}</h3>
    {#if price}<p class="price"><bdi>{price}</bdi></p>{/if}
  </div>

  {#if question?.answer}
    <p class="answer" dir="auto">{question.answer.text}</p>
    <p class="meta">{question.answer.by ? `${question.answer.by} · ` : ''}{$t(`wishPlan.basis.${question.answer.basis}`)}</p>
  {/if}
  {#if row?.takenBy}<p class="answer">{$t('wishPlan.gap.taken', { name: row.takenBy })}</p>
  {:else if row?.found}<p class="answer">{$t('wishPlan.gap.found')}</p>{/if}

  {#if gap.note}<p class="note" dir="auto">{gap.note}</p>{/if}

  {#if question && !question.answer}
    <ul class="facts">
      {#if question.who}<li>{$t('wishPlan.gap.who', { who: question.who })}</li>{/if}
      {#if question.how}<li>{$t('wishPlan.gap.how', { how: question.how })}</li>{/if}
      {#if question.answeredBy}<li>{$t('wishPlan.gap.answeredBy', { name: question.answeredBy })}</li>{/if}
      {#if question.blocks.length}<li>{$t('wishPlan.gap.blocks', { names: question.blocks.join(', ') })}</li>{/if}
    </ul>
  {/if}
  {#if row}
    <ul class="chips">
      {#if row.who === 'licensed' || row.who === 'skilled'}<li class={{ strong: row.who === 'licensed' }}>{$t(`wishPlan.who.${row.who}`)}</li>{/if}
      {#if row.hours}<li>{$t('wishPlan.gap.hours', { count: row.hours })}</li>{/if}
      {#if row.quantity}<li>{$t('wishPlan.gap.quantity', { count: row.quantity })}</li>{/if}
      {#if row.basis}
        <li>
          {#if row.sourceUrl}<a href={row.sourceUrl} target="_blank" rel="noopener noreferrer nofollow ugc">{$t(`wishPlan.basis.${row.basis}`)}</a>
          {:else}{$t(`wishPlan.basis.${row.basis}`)}{/if}
        </li>
      {/if}
      {#if row.waitsFor.length}<li>{$t('wishPlan.gap.waits')}</li>{/if}
    </ul>
  {/if}

  {#if gap.waiting && !owner}
    <p class="meta">{gap.waiting === 1 ? $t('wishPlan.gap.waiting1') : $t('wishPlan.gap.waitingMany', { count: gap.waiting })}</p>
  {/if}

  {#if owner && gap.offers?.length}
    <ul class="offers" aria-label={$t('wishPlan.owner.offers')}>
      {#each gap.offers as o (o.id)}
        <li class={{ dim: o.status === 'aside' }}>
          <p>
            <strong dir="auto">{o.name}</strong>
            {#if o.kind !== 'answer'}<span class="meta">{$t(`wishPlan.act.${o.kind}`)}</span>{/if}
          </p>
          {#if o.text}<p dir="auto">{o.text}</p>{/if}
          {#if o.contact}<p class="contact"><bdi>{o.contact}</bdi></p>{/if}
          <div class="row">
            {#if o.status === 'in'}
              <span class="meta">{$t('wishPlan.owner.inPlan')}</span>
              <button type="button" class="link-btn" disabled={busy} onclick={() => settle(o, 'new')}>{$t('wishPlan.owner.takeOut')}</button>
            {:else}
              <button type="button" class="btn small" disabled={busy} onclick={() => settle(o, 'in')}>{$t('wishPlan.owner.putIn')}</button>
              <button type="button" class="link-btn" disabled={busy} onclick={() => settle(o, o.status === 'aside' ? 'new' : 'aside')}>
                {o.status === 'aside' ? $t('wishPlan.owner.back') : $t('wishPlan.owner.aside')}
              </button>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
  {/if}

  {#if sent}
    <p class="thanks" role="status">{$t('wishPlan.form.sent')} <a href="/plan/new">{$t('wishPlan.form.own')}</a></p>
  {/if}

  <div class="row acts">
    {#if !filled}
      {#if question}
        <button type="button" class="btn small" aria-expanded={open === 'answer'} onclick={() => show('answer')}>{$t('wishPlan.act.answer')}</button>
      {:else}
        <button type="button" class="btn small" aria-expanded={open === 'me'} onclick={() => show('me')}>{$t(owner ? 'wishPlan.owner.assign' : 'wishPlan.act.me')}</button>
        {#if !owner}
          <button type="button" class="btn small quiet" aria-expanded={open === 'someone'} onclick={() => show('someone')}>{$t('wishPlan.act.someone')}</button>
        {/if}
      {/if}
      <button type="button" class="btn small quiet" aria-expanded={open === 'ask'} onclick={() => show('ask')}>{$t('wishPlan.act.ask')}</button>
    {/if}
    {#if owner}
      {#if row?.takenBy || question?.answer}
        <button
          type="button"
          class="link-btn"
          disabled={busy}
          onclick={() => onops([question ? { op: 'answer', key: gap.key, text: '' } : { op: 'assign', key: gap.key, name: '' }])}
        >
          {$t(question ? 'wishPlan.owner.clearAnswer' : 'wishPlan.owner.clearTaken')}
        </button>
      {/if}
      <button type="button" class="link-btn" aria-expanded={open === 'edit'} onclick={() => show('edit')}>{$t('wishPlan.owner.edit')}</button>
    {/if}
  </div>

  {#if open === 'ask'}
    <AskSomeone {path} {title} gap={{ key: gap.key, name: gap.name, question: !!question }} onclose={() => (open = '')} />
  {:else if open === 'edit'}
    <form onsubmit={saveEdit}>
      {#if row?.answered}<p class="meta">{$t('wishPlan.gap.answered')}</p>
      {:else}<label><span>{$t('wishPlan.owner.name')}</span><input dir="auto" maxlength="200" bind:value={label} /></label>{/if}
      {#if row}
        <div class="two">
          <label><span>{$t('wishPlan.owner.low')}</span><input type="number" min="0" inputmode="decimal" bind:value={low} /></label>
          <label><span>{$t('wishPlan.owner.high')}</span><input type="number" min="0" inputmode="decimal" bind:value={high} /></label>
        </div>
      {/if}
      <div class="row">
        <button class="btn small" disabled={busy}>{$t('wishPlan.owner.save')}</button>
        {#if !row?.answered}<button type="button" class="link-btn" disabled={busy} onclick={() => onops([{ op: 'drop', key: gap.key }])}>{$t('wishPlan.owner.remove')}</button>{/if}
        <button type="button" class="link-btn" onclick={() => (open = '')}>{$t('wishPlan.form.cancel')}</button>
      </div>
    </form>
  {:else if open}
    <form onsubmit={send}>
      {#if !owner && row?.who === 'licensed'}<p class="warn">{$t('wishPlan.form.licensed')}</p>{/if}
      {#if !(owner && row)}
        <label>
          <span>{$t(`wishPlan.form.${open}Label`)}</span>
          <textarea rows="2" dir="auto" maxlength="600" required={open !== 'me'} bind:value={text}></textarea>
        </label>
      {/if}
      <div class="two">
        <label><span>{$t('wishPlan.form.name')}</span><input dir="auto" autocomplete="given-name" maxlength="40" required bind:value={name} /></label>
        {#if !owner && open !== 'answer'}
          <label>
            <span>{$t('wishPlan.form.contact')}</span>
            <input dir="auto" maxlength="120" required={!signedIn} aria-describedby={`c-${gap.key}`} bind:value={contact} />
          </label>
        {/if}
      </div>
      {#if !owner && open !== 'answer'}<p class="meta" id={`c-${gap.key}`}>{$t('wishPlan.form.contactNote')}</p>{/if}
      <!-- Left empty by people; filled by the scripts that fill everything. -->
      <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" bind:value={website} />
      {#if error}<p class="warn" role="alert">{error}</p>{/if}
      <div class="row">
        <button class="btn small" disabled={busy}>{$t(owner ? 'wishPlan.owner.save' : 'wishPlan.form.send')}</button>
        <button type="button" class="link-btn" onclick={() => (open = '')}>{$t('wishPlan.form.cancel')}</button>
      </div>
    </form>
  {/if}
</li>

<style>
  .gap {
    padding: 1.1rem 0;
    border-top: 1px solid var(--line);
    scroll-margin-top: 5rem;
  }
  .gap.focused {
    margin-inline: -0.9rem;
    padding-inline: 0.9rem;
    border-top-color: transparent;
    border-radius: 16px;
    background: var(--paper);
    box-shadow: 0 0 0 2px var(--rose);
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.2rem 1rem;
  }
  h3 {
    flex: 1 1 14rem;
    margin: 0;
    background: none;
    font-size: 1.12rem;
    font-weight: 700;
    line-height: 1.35;
  }
  p {
    margin: 0;
  }
  .price {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .answer {
    margin-top: 0.3rem;
    font-weight: 600;
    color: var(--leaf);
  }
  .note {
    margin-top: 0.3rem;
    color: var(--ink-soft);
  }
  .meta {
    font-size: 0.92rem;
    color: var(--ink-soft);
  }
  .facts,
  .chips,
  .offers {
    margin: 0.45rem 0 0;
    padding: 0;
    list-style: none;
    font-size: 0.95rem;
    color: var(--ink-soft);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.15rem 0.9rem;
  }
  .chips .strong {
    font-weight: 700;
    color: var(--rose);
  }
  .offers {
    display: grid;
    gap: 0.6rem;
    color: var(--ink);
  }
  .offers li {
    padding: 0.75rem 0.9rem;
    border-radius: 12px;
    background: var(--wash);
  }
  .offers .dim {
    opacity: 0.75;
  }
  .contact {
    overflow-wrap: anywhere;
    user-select: all;
  }
  .acts {
    margin-top: 0.75rem;
  }
  form {
    margin-top: 0.9rem;
    padding: 0.9rem 1rem 1rem;
    border-radius: 14px;
    background: var(--wash);
  }
  .two {
    display: grid;
    gap: 0 0.9rem;
  }
  @media (min-width: 520px) {
    .two {
      grid-template-columns: 1fr 1fr;
    }
  }
  .thanks {
    margin-top: 0.7rem;
    font-weight: 600;
    color: var(--leaf);
  }
  .warn {
    margin: 0.3rem 0 0.5rem;
    color: var(--rose);
    font-weight: 600;
  }
  .hp {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }
</style>
