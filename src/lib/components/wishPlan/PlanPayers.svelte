<script lang="ts">
  /**
   * The people who pay for it together (docs/inprogress/PLAN_GROUP_BUYERS.md). Each signs
   * what is bought and the most they would pay, in one act; until all of them did, no
   * supplier is asked. Nobody sees another's ceiling.
   */
  import { tick } from 'svelte';
  import { t, locale } from '$lib/translations';
  import { nameOf } from '$lib/translation/memberName';
  import { formatMoney, intlLocale } from '$lib/money/format.js';
  import type { PayView } from '$lib/wish/payers.js';
  import type { PayMove } from '$lib/wishPlan/client.js';
  import PlanSuppliers from './PlanSuppliers.svelte';

  interface Props {
    pay: PayView;
    currency: string;
    owner: boolean;
    signedIn: boolean;
    signup: string;
    login: string;
    busy: boolean;
    /** The reason it was refused, or null. */
    onstep: (move: PayMove) => Promise<string | null>;
  }
  let { pay, currency, owner, signedIn, signup, login, busy, onstep }: Props = $props();

  const uid = $props.id();
  let asked = $state(false);
  let ceiling = $derived<number | null>(pay.me?.ceiling ?? null);
  let error = $state('');
  let form = $state<HTMLFormElement>();

  /** Someone whose signature is on what it was sees the form at once. */
  const signing = $derived(asked || pay.me?.signed === false);
  const others = $derived((pay.people ?? []).filter((p) => !p.me));
  const alone = $derived(owner && pay.count === 1);

  const money = (n: number) => formatMoney(n, currency, $locale);
  const day = (iso: string) => new Date(iso).toLocaleDateString(intlLocale($locale), { day: 'numeric', month: 'long', year: 'numeric' });
  const when = $derived([pay.terms.from, pay.terms.to].flatMap((d) => (d ? [day(d)] : [])).join(' – '));
  const where = $derived(pay.terms.online ? $t('wishPlan.pay.online') : pay.terms.place);

  const KNOWN = ['ceiling', 'changed', 'full', 'notAlone', 'signed'];
  async function step(move: PayMove) {
    const reason = await onstep(move);
    error = reason ? $t(KNOWN.includes(reason) ? `wishPlan.pay.err.${reason}` : reason === 'limited' ? 'wishPlan.err.limited' : 'wishPlan.err.failed') : '';
    if (!reason) asked = false;
  }
  function sign(e: SubmitEvent) {
    e.preventDefault();
    void step({ step: 'sign', ceiling, version: pay.version });
  }
  async function raise() {
    asked = true;
    await tick();
    form?.scrollIntoView({ block: 'center' });
    form?.querySelector('input')?.focus();
  }
  function leave() {
    if (confirm($t(owner ? 'wishPlan.pay.closeSure' : 'wishPlan.pay.leaveSure'))) void step({ step: 'leave' });
  }
  function without(id: string, name: string) {
    if (confirm($t('wishPlan.pay.withoutSure', { name }))) void step({ step: 'without', id });
  }
</script>

<h2>{$t('wishPlan.pay.title')}</h2>

{#if !pay.count}
  <p>{$t('wishPlan.pay.openLead')}</p>
{:else}
  <p>
    {#if alone}{$t('wishPlan.pay.onlyYou')}
    {:else}{pay.count === 1 ? $t('wishPlan.pay.one') : $t('wishPlan.pay.many', { count: pay.count })} {$t('wishPlan.pay.signedOf', { signed: pay.signed, count: pay.count })}{/if}
  </p>
  {#if pay.ready && pay.count > 1}<p class="ok">{$t(pay.high === null ? 'wishPlan.pay.readyNoPrice' : 'wishPlan.pay.ready')}</p>{/if}
  {#if pay.short && !alone}<p class="warn">{$t('wishPlan.pay.short', { amount: money(pay.short) })}</p>{/if}
  {#if others.length}
    <ul>
      {#each others as p (p.id)}
        <li>
          <strong dir="auto">{$nameOf(p.user)}</strong>
          <span class={p.signed ? 'ok' : 'meta'}>{$t(p.signed ? 'wishPlan.pay.has' : 'wishPlan.pay.waits')}</span>
          {#if owner && !p.signed}
            <button type="button" class="link-btn" aria-label={`${$t('wishPlan.pay.without')}: ${$nameOf(p.user)}`} disabled={busy} onclick={() => without(p.id, $nameOf(p.user))}>{$t('wishPlan.pay.without')}</button>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
  {#if pay.me}
    <p class="meta">
      {$t('wishPlan.pay.yourMax', { amount: money(pay.me.ceiling) })}
      {#if pay.part && !alone}{$t('wishPlan.pay.partYou', { amount: money(pay.part) })}{/if}
    </p>
  {:else if pay.part}
    <p class="meta">{$t('wishPlan.pay.partJoin', { amount: money(pay.part) })}</p>
  {/if}
{/if}

{#if pay.asks?.length}<PlanSuppliers asks={pay.asks} {currency} {busy} {onstep} onraise={raise} />{/if}

{#if signing && !signedIn}
  <p>{$t('wishPlan.pay.account')}</p>
  <div class="row"><a class="btn small" href={signup}>{$t('wishPlan.owner.signup')}</a> <a href={login}>{$t('wishPlan.owner.login')}</a></div>
{:else if signing}
  <form onsubmit={sign} bind:this={form}>
    {#if pay.me && !pay.me.signed}<p class="warn">{$t('wishPlan.pay.changed')}</p>{/if}
    <h3>{$t('wishPlan.pay.what')}</h3>
    <div class="what">
      <p dir="auto"><strong>{pay.terms.name}</strong></p>
      {#if pay.terms.text && pay.terms.text !== pay.terms.name}<p class="text" dir="auto">{pay.terms.text}</p>{/if}
      {#if when}<p>{$t('wishPlan.pay.when')}: {when}</p>{/if}
      {#if where}<p>{$t('wishPlan.pay.where')}: <bdi>{where}</bdi></p>{/if}
      <p>{$t('wishPlan.pay.whatRows')}</p>
    </div>
    <label><span>{$t('wishPlan.pay.max')} ({currency})</span>
      <input type="number" inputmode="decimal" min={owner ? 0 : 1} step="0.01" required aria-describedby="{uid}-hint" bind:value={ceiling} /></label>
    <p class="meta" id="{uid}-hint">{$t(owner ? 'wishPlan.pay.maxHintOwner' : 'wishPlan.pay.maxHint')} {$t('wishPlan.pay.note')}</p>
    {#if error}<p class="warn" role="alert">{error}</p>{/if}
    <div class="row">
      <button class="btn small" disabled={busy}>{$t(pay.count ? 'wishPlan.pay.sign' : 'wishPlan.pay.signOpen')}</button>
      {#if asked}<button type="button" class="link-btn" onclick={() => (asked = false)}>{$t('wishPlan.form.cancel')}</button>{/if}
    </div>
  </form>
{:else}
  {#if error}<p class="warn" role="alert">{error}</p>{/if}
  <div class="row">
    {#if pay.me}
      <button type="button" class="link-btn" onclick={() => (asked = true)}>{$t('wishPlan.pay.edit')}</button>
    {:else}
      <button type="button" class="btn small" aria-expanded="false" onclick={() => (asked = true)}>{$t(pay.count ? 'wishPlan.pay.join' : 'wishPlan.pay.open')}</button>
    {/if}
  </div>
{/if}
{#if pay.me && (!owner || alone)}
  <button type="button" class="link-btn" disabled={busy} onclick={leave}>{$t(owner ? 'wishPlan.pay.close' : 'wishPlan.pay.leave')}</button>
{/if}

<style>
  p {
    margin: 0.4rem 0 0;
  }
  h3 {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 700;
  }
  ul {
    display: grid;
    gap: 0.4rem;
    margin: 0.7rem 0 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.2rem 0.9rem;
  }
  form {
    max-width: 30rem;
    margin-top: 0.9rem;
    padding: 1rem;
    border-radius: 14px;
    background: var(--wash);
  }
  .what {
    margin-bottom: 0.9rem;
    padding-inline-start: 0.9rem;
    border-inline-start: 3px solid var(--line);
  }
  .text {
    max-height: 9rem;
    overflow-y: auto;
    white-space: pre-line;
  }
  .meta {
    font-size: 0.94rem;
    color: var(--ink-soft);
  }
  .ok {
    font-weight: 600;
    color: var(--leaf);
  }
  .warn {
    font-weight: 600;
    color: var(--rose);
  }
  .row {
    margin-top: 0.8rem;
  }
</style>
