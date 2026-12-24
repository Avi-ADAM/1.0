<script lang="ts">
  /**
   * A living wish as everyone with the link sees it (docs/inprogress/PLAN_LIVING_WISH.md):
   * what is missing first, then what is known. The owner has the same page with
   * the answers that came and the tools to take them in, inside the wish's own page
   * once there is one (`wish`).
   */
  import { onMount, tick, untrack } from 'svelte';
  import { afterNavigate, replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import { goToPath } from '$lib/func/goToPath';
  import { t, locale } from '$lib/translations';
  import { toast } from 'svelte-sonner';
  import { track } from '$lib/analytics/track.js';
  import { formatMoney, intlLocale } from '$lib/money/format.js';
  import { missingParts, narrowed, type OpenedPlan } from '$lib/wishPlan/view.js';
  import type { PlanRange } from '$lib/wishPlan/types.js';
  import type { PlanOp } from '$lib/wishPlan/ops.js';
  import { planCall, readHash, recallManage, rememberManage, type Prefill } from '$lib/wishPlan/client.js';
  import PlanGap from './PlanGap.svelte';
  import AskSomeone from './AskSomeone.svelte';

  interface Props {
    plan: OpenedPlan;
    signedIn: boolean;
    me?: string;
    /** `?gap=` — the one thing this visitor was asked about. */
    gap?: string | null;
    /** The wish whose page this is part of. That page has the title and the text, and, once
     *  published, the list with its offers: here the rows then come folded. */
    wish?: 'draft' | 'live';
    /** The owner changed the plan here; `closed` = ended its link. */
    onchange?: (closed: boolean) => void;
  }
  let { plan: opened, signedIn, me = '', gap = null, wish, onchange }: Props = $props();

  // The page owns the plan from here: every answer and edit returns the new one.
  let plan = $state.raw(untrack(() => opened));
  let manage = $state<string | null>(null);
  let prefill = $state.raw<Prefill | null>(null);
  /** The hash is read in the browser only; the gaps are drawn again once it is. */
  let ready = $state(false);
  let busy = $state(false);
  let askAll = $state(false);
  let adding = $state<'' | 'wishQuestions' | 'wishMissions' | 'wishResources'>('');
  let newLabel = $state('');
  let restOpen = $state(false);
  let newWhy = $state('');

  const v = $derived(plan.view);
  const owner = $derived(plan.role === 'owner');
  const path = $derived(`/plan/${plan.key}`);
  const openQuestions = $derived(v.questions.filter((q) => !q.answer));
  const known = $derived(v.questions.filter((q) => q.answer));
  const inPlan = $derived(v.rows.filter((r) => !r.option || !v.choice || r.option === v.choice));
  const needed = $derived(inPlan.filter((r) => r.must));
  const extras = $derived(inPlan.filter((r) => !r.must));
  /** Rows somebody offered something on, for a wish that shows its list by itself. */
  const offered = $derived(inPlan.filter((r) => r.waiting));
  const quiet = $derived(inPlan.filter((r) => !r.waiting));

  const money = (n: number) => formatMoney(n, v.currency, $locale, { fraction: 'whole' });
  const range = (r: PlanRange) => (r.low === r.high ? money(r.low) : `${money(r.low)}\u00a0–\u00a0${money(r.high)}`);
  const day = (iso: string) => new Date(iso).toLocaleDateString(intlLocale($locale), { day: 'numeric', month: 'long', year: 'numeric' });
  const missing = $derived(missingParts(v, $t));

  const signup = $derived(`/hascama?intent=concierge&next=${encodeURIComponent(path)}`);
  const login = $derived(`/login?from=${encodeURIComponent(path)}`);

  // Once the router settled: it places the scroll itself on arrival, and only then
  // may the address be rewritten.
  let arrived = false;
  afterNavigate(async () => {
    if (arrived) return;
    arrived = true;
    if (wish) {
      ready = true;
      // From the message about an answer. The row may be folded, where no scroll reaches it.
      const at = /^#(gap-\w+)$/.exec(location.hash)?.[1];
      if (!at) return;
      restOpen = true;
      await tick();
      document.getElementById(at)?.scrollIntoView({ block: 'center' });
      return;
    }
    const fromLink = readHash(location.hash);
    if (location.hash) replaceState(location.pathname + location.search, page.state);
    if (fromLink.manage) rememberManage(plan.key, fromLink.manage);
    manage = fromLink.manage ?? recallManage(plan.key);
    prefill = fromLink.prefill;
    ready = true;
    track('plan_open', { gap: !!gap, guest: !signedIn });

    if (manage && plan.role !== 'owner') {
      const r = await planCall({ op: 'open', k: plan.key, m: manage });
      // Kept in an account meanwhile, or expired: the key opens nothing any more.
      if (r.ok && r.plan.role === 'owner') plan = r.plan;
      else if (r.ok) rememberManage(plan.key, (manage = null));
    }
    if (gap) {
      await tick();
      document.getElementById(`gap-${gap}`)?.scrollIntoView({ block: 'center' });
    }
  });

  // The wish's page read it again: its own edits, or someone's answer.
  $effect(() => {
    const next = opened;
    untrack(() => {
      if (wish && !busy && next.key === plan.key && next.version >= plan.version) plan = next;
    });
  });

  onMount(() => {
    // Back from the message they sent, or from another tab: what changed meanwhile.
    const again = async () => {
      if (document.visibilityState !== 'visible' || busy) return;
      const r = await planCall({ op: 'open', k: plan.key, m: manage });
      if (r.ok && r.plan.version > plan.version) plan = r.plan;
    };
    document.addEventListener('visibilitychange', again);
    return () => document.removeEventListener('visibilitychange', again);
  });

  const why = (reason?: string) => (['text', 'name', 'contact', 'full', 'gone', 'limited'].includes(reason ?? '') ? reason! : 'failed');

  async function offer(key: string, o: { kind: string; text: string; name: string; contact: string; website: string }): Promise<string | null> {
    busy = true;
    const r = await planCall({ op: 'answer', k: plan.key, gap: key, lang: $locale, ...o });
    busy = false;
    if (!r.ok) return why(r.reason);
    if (r.view) plan = { ...plan, view: r.view, version: plan.version + 1 };
    track('plan_answer', { gap: o.kind === 'answer' ? 'answer' : 'hands', guest: !signedIn });
    return null;
  }

  async function run(ops: PlanOp[]): Promise<boolean> {
    busy = true;
    const wasReady = v.ready;
    const r = await planCall({ op: 'edit', k: plan.key, m: manage, ops, expectedVersion: plan.version });
    busy = false;
    if (!r.ok) {
      toast.error($t('wishPlan.err.failed'));
      return false;
    }
    plan = r.plan;
    if (r.conflict) {
      toast.info($t('wishPlan.owner.conflict'));
      return false;
    }
    if (plan.view.ready && !wasReady) track('plan_ready');
    if (r.applied > 0) onchange?.(false);
    return r.applied > 0;
  }

  async function add(e: SubmitEvent) {
    e.preventDefault();
    if (!adding) return;
    if (await run([{ op: 'add', group: adding, label: newLabel, why: newWhy, spec: { importance: 'must' } }])) {
      newLabel = '';
      newWhy = '';
      adding = '';
    }
  }

  async function keep() {
    busy = true;
    const r = await planCall({ op: 'keep', k: plan.key, m: manage });
    busy = false;
    if (!r.ok) return void toast.error($t('wishPlan.err.failed'));
    plan = r.plan;
    rememberManage(plan.key, (manage = null));
    toast.success($t('wishPlan.owner.kept'));
  }

  async function toWish() {
    busy = true;
    const r = await planCall({ op: 'wish', k: plan.key, lang: $locale });
    busy = false;
    if (r.ok) await goToPath(r.path);
    else toast.error($t(r.reason === 'choose' ? 'wishPlan.owner.chooseFirst' : r.reason === 'nothing' ? 'wishPlan.owner.nothingLeft' : 'wishPlan.err.failed'));
  }

  async function close() {
    if (!confirm($t(wish ? 'wishPlan.inWish.closeSure' : 'wishPlan.owner.closeSure'))) return;
    const r = await planCall({ op: 'close', k: plan.key, m: manage });
    if (r.ok && wish) onchange?.(true);
    else if (r.ok) await goToPath('/plan/new');
    else toast.error($t('wishPlan.err.failed'));
  }
</script>

{#snippet gapList(items: typeof v.rows | typeof v.questions)}
  <ul class="gaps">
    {#each items as g (`${g.key}${ready}`)}
      <PlanGap
        gap={g}
        {owner}
        {signedIn}
        {me}
        title={v.title}
        {path}
        currency={v.currency}
        focused={gap === g.key}
        {prefill}
        {busy}
        onoffer={(o) => offer(g.key, o)}
        onops={run}
      />
    {/each}
  </ul>
{/snippet}

{#if wish}
  <header>
    <h2>{$t('wishPlan.inWish.title')}</h2>
    <p class="lead">{$t('wishPlan.inWish.lead')}</p>
  </header>
{:else}
  <header>
    <p class="kicker">{$t('wishPlan.page.kicker')}</p>
    <h1 dir="auto">{v.title}</h1>
    {#if v.place || v.goBy}
      <p class="where">
        {#if v.place}<span dir="auto">{v.place}</span>{/if}
        {#if v.goBy}<span>{$t('wishPlan.page.by', { date: day(v.goBy) })}</span>{/if}
      </p>
    {/if}
  </header>
{/if}

{#if owner && plan.keepBy}
  <aside class="keep">
    <h2>{$t('wishPlan.owner.keepTitle')}</h2>
    <p>{$t('wishPlan.owner.keepBody', { date: day(plan.keepBy) })}</p>
    <div class="row">
      {#if signedIn}
        <button type="button" class="btn small" disabled={busy} onclick={keep}>{$t('wishPlan.owner.keep')}</button>
      {:else}
        <a class="btn small" href={signup}>{$t('wishPlan.owner.signup')}</a>
        <a href={login}>{$t('wishPlan.owner.login')}</a>
      {/if}
    </div>
  </aside>
{/if}

<section class="status" aria-label={$t('wishPlan.missing.title')}>
  {#if v.ready}
    <p class="big ok">{$t('wishPlan.missing.none')}</p>
  {:else if missing.length}
    <p class="lead">{$t('wishPlan.missing.title')}</p>
    <ul class="big">
      {#each missing as m (m)}<li>{m}</li>{/each}
    </ul>
  {/if}
  <div class="money">
    {#if v.range}
      <p class="sum"><bdi>{range(v.range)}</bdi></p>
      {#if narrowed(v) && v.first}<p class="meta">{$t('wishPlan.page.first', { range: range(v.first) })}</p>{/if}
      <p class="meta">
        {$t('wishPlan.page.estimate')}
        {#if v.unpriced}{v.unpriced === 1 ? $t('wishPlan.page.unpriced1') : $t('wishPlan.page.unpriced', { count: v.unpriced })}{/if}
      </p>
    {:else if v.rows.length}
      <p class="meta">{$t('wishPlan.page.noRange')}</p>
    {/if}
  </div>
  <div class="row">
    <button type="button" class={['btn small', { quiet: !wish }]} aria-expanded={askAll} onclick={() => (askAll = !askAll)}>{$t('wishPlan.owner.share')}</button>
  </div>
  {#if askAll}<AskSomeone {path} title={v.title} onclose={() => (askAll = false)} />{/if}
</section>

{#if v.summary && !wish}<p class="summary" dir="auto">{v.summary}</p>{/if}

{#if v.sketch}
  <figure>
    <img src={v.sketch.src} alt={v.sketch.caption || v.title} />
    <figcaption>
      {#if v.sketch.caption}<p dir="auto">{v.sketch.caption}</p>{/if}
      <p>{$t('wishPlan.page.sketch')}</p>
    </figcaption>
  </figure>
{/if}

{#if v.options.length}
  <section>
    <h2>{$t('wishPlan.options.title')}</h2>
    <ul class="options">
      {#each v.options as o (o.name)}
        <li class={{ chosen: o.name === v.choice, dim: !!v.choice && o.name !== v.choice }}>
          <div>
            <h3 dir="auto">{o.name}</h3>
            {#if o.note}<p dir="auto">{o.note}</p>{/if}
            {#if o.name === v.choice}<p class="meta">{$t('wishPlan.options.chosen')}</p>{/if}
          </div>
          <div class="side">
            {#if o.range}<p class="price"><bdi>{range(o.range)}</bdi></p>{/if}
            {#if owner}
              <button type="button" class="link-btn" disabled={busy} onclick={() => run([{ op: 'choose', option: o.name === v.choice ? null : o.name }])}>
                {$t(o.name === v.choice ? 'wishPlan.options.unchoose' : 'wishPlan.options.choose')}
              </button>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}

{#if openQuestions.length}
  <section>
    <h2>{$t('wishPlan.questions.title')}</h2>
    {@render gapList(openQuestions)}
  </section>
{/if}

{#if wish === 'live'}
  {#if offered.length}
    <section>
      <h2>{$t('wishPlan.owner.offers')}</h2>
      {@render gapList(offered)}
    </section>
  {/if}
  {#if quiet.length}
    <details class="rest" bind:open={restOpen}>
      <summary>{$t('wishPlan.inWish.rest')}</summary>
      {@render gapList(quiet)}
    </details>
  {/if}
{:else}
  {#if needed.length}
    <section>
      <h2>{$t('wishPlan.rows.title')}</h2>
      {@render gapList(needed)}
    </section>
  {/if}

  {#if extras.length}
    <section>
      <h2>{$t('wishPlan.rows.extras')}</h2>
      {@render gapList(extras)}
    </section>
  {/if}
{/if}

{#if known.length}
  <section>
    <h2>{$t('wishPlan.questions.answered')}</h2>
    {@render gapList(known)}
  </section>
{/if}

{#if owner}
  <section class="tools">
    <h2>{$t('wishPlan.owner.addTitle')}</h2>
    <div class="row">
      <button type="button" class="btn small quiet" aria-expanded={adding === 'wishQuestions'} onclick={() => (adding = 'wishQuestions')}>{$t('wishPlan.owner.addQuestion')}</button>
      <!-- A published wish has its own buttons for these, with hours and prices. -->
      {#if wish !== 'live'}
        <button type="button" class="btn small quiet" aria-expanded={adding === 'wishMissions'} onclick={() => (adding = 'wishMissions')}>{$t('wishPlan.owner.addWork')}</button>
        <button type="button" class="btn small quiet" aria-expanded={adding === 'wishResources'} onclick={() => (adding = 'wishResources')}>{$t('wishPlan.owner.addThing')}</button>
      {/if}
    </div>
    {#if adding}
      <form onsubmit={add}>
        <label><span>{$t(adding === 'wishQuestions' ? 'wishPlan.owner.addQuestion' : adding === 'wishMissions' ? 'wishPlan.owner.addWork' : 'wishPlan.owner.addThing')}</span>
          <input dir="auto" maxlength="200" minlength="2" required bind:value={newLabel} /></label>
        <label><span>{$t('wishPlan.owner.why')}</span><input dir="auto" maxlength="300" bind:value={newWhy} /></label>
        <div class="row">
          <button class="btn small" disabled={busy}>{$t('wishPlan.owner.add')}</button>
          <button type="button" class="link-btn" onclick={() => (adding = '')}>{$t('wishPlan.form.cancel')}</button>
        </div>
      </form>
    {/if}

    {#if v.aside.length}
      <h3>{$t('wishPlan.owner.removed')}</h3>
      <ul class="aside">
        {#each v.aside as a (a.key)}
          <li><span dir="auto">{a.name}</span> <button type="button" class="link-btn" disabled={busy} onclick={() => run([{ op: 'restore', key: a.key }])}>{$t('wishPlan.owner.back')}</button></li>
        {/each}
      </ul>
    {/if}

    {#if signedIn && !plan.keepBy && !wish}
      <h2>{$t('wishPlan.owner.wish')}</h2>
      <p>{$t(plan.wishPath ? 'wishPlan.owner.wishLive' : 'wishPlan.owner.wishBody')}</p>
      <div class="row">
        {#if plan.wishPath}<a class="btn small" href={plan.wishPath}>{$t('wishPlan.owner.wishOpen')}</a>
        {:else}<button type="button" class="btn small" disabled={busy} onclick={toWish}>{$t('wishPlan.owner.wishDo')}</button>{/if}
      </div>
    {/if}
    <button type="button" class="link-btn" onclick={close}>{$t('wishPlan.owner.close')}</button>
  </section>
{:else}
  <section class="tools">
    <h2>{$t('wishPlan.page.ownTitle')}</h2>
    <p>{$t('wishPlan.page.ownBody')}</p>
    <div class="row"><a class="btn small" href="/plan/new">{$t('wishPlan.form.own')}</a></div>
  </section>
{/if}

<!-- Read by the visitor's own agent when they paste the link into it (§5.7). -->
{#if !wish}
  <details class="agent">
    <summary>{$t('wishPlan.agent.title')}</summary>
    <p>{$t('wishPlan.agent.body')}</p>
    <p class="code" dir="ltr">https://www.1lev1.com{path}?gap=KEY#kind=answer|me|someone&amp;text=TEXT</p>
    <ul>
      {#each [...openQuestions, ...inPlan.filter((r) => !r.takenBy && !r.found)] as g (g.key)}<li><code>{g.key}</code> <span dir="auto">{g.name}</span></li>{/each}
    </ul>
  </details>
{/if}

<style>
  p {
    margin: 0;
  }
  .kicker {
    font-weight: 700;
    color: var(--gold);
  }
  .where {
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem 1.2rem;
    margin-top: 0.5rem;
    color: var(--ink-soft);
  }
  section,
  figure {
    margin-top: 2.6rem;
  }
  .status {
    margin-top: 1.6rem;
    padding: 1.2rem 1.3rem 1.3rem;
    border-radius: 20px;
    background: var(--paper);
    border: 1px solid var(--line);
  }
  .lead {
    color: var(--ink-soft);
  }
  .big {
    margin: 0.1rem 0 0;
    padding: 0;
    list-style: none;
    font-size: clamp(1.35rem, 4.5vw, 1.75rem);
    font-weight: 700;
    line-height: 1.35;
    color: var(--rose);
  }
  .big.ok {
    color: var(--leaf);
  }
  .money {
    margin: 0.9rem 0;
  }
  .sum {
    font-size: 1.35rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .meta {
    font-size: 0.94rem;
    color: var(--ink-soft);
  }
  .summary {
    margin-top: 1.6rem;
    white-space: pre-line;
  }
  img {
    display: block;
    width: 100%;
    max-height: 26rem;
    object-fit: contain;
    border-radius: 16px;
    background: #fff;
  }
  figcaption {
    margin-top: 0.5rem;
    font-size: 0.94rem;
    color: var(--ink-soft);
  }
  .gaps,
  .options,
  .aside,
  .agent ul {
    margin: 0.7rem 0 0;
    padding: 0;
    list-style: none;
  }
  .options li {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.4rem 1.2rem;
    padding: 0.9rem 0;
    border-top: 1px solid var(--line);
  }
  .options li > div:first-child {
    flex: 1 1 14rem;
  }
  .options .dim {
    opacity: 0.6;
  }
  .options .chosen h3 {
    color: var(--leaf);
  }
  .side {
    text-align: end;
  }
  .price {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  h3 {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 700;
  }
  .keep {
    margin-top: 1.4rem;
    padding: 1.1rem 1.3rem;
    border-radius: 20px;
    background: var(--wash);
  }
  .keep h2 {
    font-size: 1.15rem;
  }
  .keep .row,
  .tools .row {
    margin-top: 0.8rem;
  }
  .tools {
    padding-top: 1.6rem;
    border-top: 1px solid var(--line);
  }
  .tools form {
    margin-top: 0.9rem;
    padding: 0.4rem 1rem 1rem;
    border-radius: 14px;
    background: var(--wash);
  }
  .tools h2:not(:first-child),
  .tools h3 {
    margin-top: 1.8rem;
  }
  .tools > .link-btn {
    margin-top: 1.4rem;
  }
  .rest {
    margin-top: 1.8rem;
  }
  .rest summary {
    min-height: 44px;
    padding-block: 0.6rem;
    font-weight: 700;
    cursor: pointer;
  }
  .agent {
    margin-top: 2.6rem;
    font-size: 0.94rem;
    color: var(--ink-soft);
  }
  .agent summary {
    min-height: 44px;
    padding-block: 0.6rem;
    cursor: pointer;
  }
  .agent .code {
    margin-top: 0.5rem;
    font-family: ui-monospace, Consolas, monospace;
    font-size: 0.82rem;
    overflow-wrap: anywhere;
  }
</style>
