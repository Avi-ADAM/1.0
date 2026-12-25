<script lang="ts">
  /**
   * One question or one row of a living wish, with what a visitor can do about it
   * and — for whoever edits the plan — the row's own figures, and for its owner what
   * people offered. What a visitor sends is an offer until the owner puts it in; what
   * they write in the row's conversation is read by everyone at once.
   */
  import { untrack } from 'svelte';
  import { t, locale } from '$lib/translations';
  import { formatMoney } from '$lib/money/format.js';
  import type { PlanOp } from '$lib/wishPlan/ops.js';
  import type { OfferView, QuestionView, RowView } from '$lib/wishPlan/view.js';
  import type { Prefill } from '$lib/wishPlan/client.js';
  import type { PlanProposal } from '$lib/wishPlan/types.js';
  import AskSomeone from './AskSomeone.svelte';
  import PlanOffers from './PlanOffers.svelte';
  import PlanTalk from './PlanTalk.svelte';

  const FORMS = ['answer', 'me', 'someone', 'change', 'drop'] as const;
  interface Offered {
    kind: (typeof FORMS)[number];
    text: string;
    name: string;
    contact: string;
    website: string;
    propose?: PlanProposal;
  }
  interface Props {
    gap: RowView | QuestionView;
    /** Changes the rows here: the owner, or someone they chose. */
    edits: boolean;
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
    onsay: (m: { text: string; name: string; website: string }) => Promise<string | null>;
    /** The owner alone takes a message off the page. */
    onunsay?: (id: string) => void;
  }
  let { gap, edits, signedIn, me = '', title, path, currency, focused = false, prefill = null, busy, onoffer, onops, onsay, onunsay }: Props = $props();

  const row = $derived('takenBy' in gap ? gap : null);
  const question = $derived('answer' in gap ? gap : null);
  const filled = $derived(!!row?.takenBy || !!row?.found || !!question?.answer);
  const money = (n: number) => formatMoney(n, currency, $locale, { fraction: 'whole' });
  const price = $derived(!row || row.low === null || row.high === null ? '' : row.low === row.high ? money(row.low) : `${money(row.low)}\u00a0–\u00a0${money(row.high)}`);

  /** What the link asked for, when this row can take it. */
  function asked(): '' | Offered['kind'] | 'talk' {
    if (!focused) return '';
    if (prefill?.kind === 'say') return 'talk';
    if (edits) return '';
    if (prefill?.kind === 'change' || prefill?.kind === 'drop') return prefill.kind;
    if (filled) return '';
    return prefill && prefill.kind !== 'add' ? prefill.kind : question ? 'answer' : '';
  }
  let open = $state<'' | Offered['kind'] | 'ask' | 'edit' | 'talk'>(
    // Someone sent this person here for this one thing: the form is already open.
    untrack(asked)
  );
  let text = $state(untrack(() => (focused && prefill ? prefill.text : '')));
  let name = $state(untrack(() => me));
  let contact = $state('');
  let website = $state('');
  let error = $state('');
  let sent = $state(false);

  let low = $state<number | null>(untrack(() => (focused ? prefill?.low : undefined) ?? row?.low ?? null));
  let high = $state<number | null>(untrack(() => (focused ? prefill?.high : undefined) ?? row?.high ?? null));
  let label = $state(untrack(() => (focused ? prefill?.label : '') || gap.name));

  function show(what: typeof open) {
    open = open === what ? '' : what;
    error = '';
    if (what === 'edit' || what === 'change') {
      label = gap.name;
      low = row?.low ?? null;
      high = row?.high ?? null;
    }
  }
  const num = (v: number | null) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

  async function send(e: SubmitEvent) {
    e.preventDefault();
    const kind = FORMS.find((f) => f === open);
    if (!kind) return;
    if (edits) {
      const op: PlanOp = question ? { op: 'answer', key: gap.key, text, by: name } : { op: 'assign', key: gap.key, name };
      if (await onops([op])) {
        open = '';
        text = '';
      }
      return;
    }
    const propose = kind === 'change' ? { label, low: num(low) ?? undefined, high: num(high) ?? undefined } : undefined;
    const failed = await onoffer({ kind, text, name, contact, website, propose });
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
    // The figure is now the owner's word, not the agent's guess.
    if (row && (num(low) !== row.low || num(high) !== row.high)) ops.push({ op: 'setSpec', key: gap.key, spec: { low: num(low), high: num(high), basis: 'said', sourceUrl: null } });
    if (!ops.length || (await onops(ops))) open = '';
  }

  const settle = (o: OfferView, to: 'in' | 'aside' | 'new') => void onops([{ op: 'settle', id: o.id, to }]);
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

  {#if gap.waiting && !gap.offers}
    <p class="meta">{gap.waiting === 1 ? $t('wishPlan.gap.waiting1') : $t('wishPlan.gap.waitingMany', { count: gap.waiting })}</p>
  {/if}

  {#if gap.offers?.length}
    <PlanOffers offers={gap.offers} label={$t('wishPlan.owner.offers')} {currency} {busy} onsettle={settle} />
  {/if}

  {#if sent}
    <p class="thanks" role="status">{$t('wishPlan.form.sent')} <a href="/plan/new">{$t('wishPlan.form.own')}</a></p>
  {/if}

  <div class="row acts">
    {#if !filled}
      {#if question}
        <button type="button" class="btn small" aria-expanded={open === 'answer'} onclick={() => show('answer')}>{$t('wishPlan.act.answer')}</button>
      {:else}
        <button type="button" class="btn small" aria-expanded={open === 'me'} onclick={() => show('me')}>{$t(edits ? 'wishPlan.owner.assign' : 'wishPlan.act.me')}</button>
        {#if !edits}
          <button type="button" class="btn small quiet" aria-expanded={open === 'someone'} onclick={() => show('someone')}>{$t('wishPlan.act.someone')}</button>
        {/if}
      {/if}
      <button type="button" class="btn small quiet" aria-expanded={open === 'ask'} onclick={() => show('ask')}>{$t('wishPlan.act.ask')}</button>
    {/if}
    <button type="button" class="link-btn" aria-expanded={open === 'talk'} onclick={() => show('talk')}>
      {gap.talk.length ? $t('wishPlan.talk.count', { count: gap.talk.length }) : $t('wishPlan.talk.open')}
    </button>
    {#if edits}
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
    {:else}
      <button type="button" class="link-btn" aria-expanded={open === 'change'} onclick={() => show('change')}>{$t('wishPlan.act.change')}</button>
    {/if}
  </div>

  {#if open === 'ask'}
    <AskSomeone {path} {title} gap={{ key: gap.key, name: gap.name, question: !!question }} onclose={() => (open = '')} />
  {:else if open === 'talk'}
    <PlanTalk talk={gap.talk} {me} draft={prefill?.kind === 'say' && focused ? prefill.text : ''} {busy} {onsay} onremove={onunsay} onclose={() => (open = '')} />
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
      {#if !edits && row?.who === 'licensed' && (open === 'me' || open === 'someone')}<p class="warn">{$t('wishPlan.form.licensed')}</p>{/if}
      {#if open === 'change'}
        {#if row?.answered}<p class="meta">{$t('wishPlan.gap.answered')}</p>
        {:else}<label><span>{$t(question ? 'wishPlan.owner.addQuestion' : 'wishPlan.owner.name')}</span><input dir="auto" maxlength="200" minlength="2" required bind:value={label} /></label>{/if}
        {#if row}
          <div class="two">
            <label><span>{$t('wishPlan.owner.low')}</span><input type="number" min="0" inputmode="decimal" bind:value={low} /></label>
            <label><span>{$t('wishPlan.owner.high')}</span><input type="number" min="0" inputmode="decimal" bind:value={high} /></label>
          </div>
        {/if}
      {/if}
      {#if !(edits && row)}
        <label>
          <span>{$t(`wishPlan.form.${open}Label`)}</span>
          <textarea rows="2" dir="auto" maxlength="600" required={open !== 'me' && open !== 'change'} bind:value={text}></textarea>
        </label>
      {/if}
      <div class="two">
        <label><span>{$t('wishPlan.form.name')}</span><input dir="auto" autocomplete="given-name" maxlength="40" required bind:value={name} /></label>
        {#if !edits && (open === 'me' || open === 'someone')}
          <label>
            <span>{$t('wishPlan.form.contact')}</span>
            <input dir="auto" maxlength="120" required={!signedIn} aria-describedby={`c-${gap.key}`} bind:value={contact} />
          </label>
        {/if}
      </div>
      {#if !edits && (open === 'me' || open === 'someone')}<p class="meta" id={`c-${gap.key}`}>{$t('wishPlan.form.contactNote')}</p>{/if}
      <!-- Left empty by people; filled by the scripts that fill everything. -->
      <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" bind:value={website} />
      {#if error}<p class="warn" role="alert">{error}</p>{/if}
      <div class="row">
        <button class="btn small" disabled={busy}>{$t(edits ? 'wishPlan.owner.save' : 'wishPlan.form.send')}</button>
        {#if open === 'change' && !row?.answered}<button type="button" class="link-btn" onclick={() => (open = 'drop')}>{$t('wishPlan.act.drop')}</button>{/if}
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
  .chips {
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
