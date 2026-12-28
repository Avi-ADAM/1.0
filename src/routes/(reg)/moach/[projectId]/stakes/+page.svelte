<script>
  /**
   * The rikma's partnerships tab (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md K3).
   *
   * Both sides of every stake: rikmas holding a share in this one, rikmas this
   * one holds a share in, and each open proposal with the version on the table
   * and its signers grouped by the rikma they sign through (§2.4). The choices
   * are the house's: approve, or put a different version on the table — never
   * a "no". Proposing starts from this rikma, as the one that brings the
   * resource; nothing is recorded under its name until the decision matures.
   */
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import { toast } from 'svelte-sonner';
  import { t, locale } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import { nameOf } from '$lib/translation/memberName';
  import { useFormatMoney } from '$lib/money/context.svelte';
  import Spinner from '$lib/celim/Spinner.svelte';
  import StakeShares from '$lib/components/stake/StakeShares.svelte';
  import { useRealtime } from '$lib/realtime/bus.svelte';
  import { batchTouchesRikma } from '$lib/realtime/routing';
  import { isTimed, kindChoices } from '$lib/resources/kinds';
  import { normalizeStakeTerms, stakeTermsProblem, stakeValue } from '$lib/stake/terms';
  import { SURFACE, WELL, TITLE, BODY, MUTED, FAINT, LABEL, INPUT, ACCENT, BTN_PRIMARY, BTN_GHOST } from '$lib/components/stipend/ui.js';

  let projectId = $derived(page.params.projectId);
  let myId = $derived(String(page.data.uid ?? ''));
  const fmtMoney = useFormatMoney();

  let loading = $state(true);
  let stakes = $state([]);
  let myRikmas = $state([]);
  let busy = $state(false);

  async function load() {
    try {
      const res = await executeAction('getRikmaStakes', { projectId });
      if (res?.success) {
        stakes = res.data?.stakes ?? [];
        myRikmas = res.data?.myRikmas ?? [];
      } else toast.error($t('stake.errors.generic'));
    } catch (e) {
      console.error('[stakes tab] load failed:', e);
      toast.error($t('stake.errors.generic'));
    } finally {
      loading = false;
    }
  }
  onMount(load);
  useRealtime(['project:*', 'decision:*:*'], (b) => {
    if (batchTouchesRikma(b, projectId)) load();
  });

  const open = $derived(stakes.filter((s) => s.status === 'proposed' && s.proposal));
  const hosted = $derived(stakes.filter((s) => s.side === 'hosted' && s.status !== 'proposed'));
  const held = $derived(stakes.filter((s) => s.side === 'held' && s.status !== 'proposed'));

  const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString($locale) : '');

  function errorText(res) {
    const msg = res?.error?.message ?? '';
    return msg.startsWith('stake.errors.') ? $t(msg) : $t('stake.errors.generic');
  }

  // ── terms form (propose + counter share it) ─────────────────────────────
  const emptyTerms = () => ({ name: '', descrip: '', kindOf: 'total', price: '', hm: '', start: '', end: '', why: '' });

  /** By the unit, and by the day (three rooms a night). */
  const asksHowMany = (k) => k === 'perUnit' || k === 'daily';
  /** The form asks how many only there, so a number left from another kind does not count. */
  const formTerms = (f) =>
    normalizeStakeTerms({ ...f, price: Number(f.price), hm: asksHowMany(f.kindOf) && f.hm !== '' ? Number(f.hm) : null });
  function termsProblemKey(f) {
    const p = stakeTermsProblem(formTerms(f));
    return p ? `stake.errors.${p}` : null;
  }
  const previewValue = (f) => stakeValue(formTerms(f));
  const needsPeriod = isTimed;
  const termsParams = (f) => ({
    name: f.name.trim(),
    descrip: f.descrip.trim() || undefined,
    kindOf: f.kindOf,
    price: Number(f.price),
    hm: asksHowMany(f.kindOf) && f.hm !== '' ? Number(f.hm) : undefined,
    start: needsPeriod(f.kindOf) && f.start ? new Date(f.start).toISOString() : undefined,
    end: needsPeriod(f.kindOf) && f.end ? new Date(f.end).toISOString() : undefined,
    why: f.why.trim() || undefined
  });

  // ── propose ─────────────────────────────────────────────────────────────
  let proposing = $state(false);
  let form = $state(emptyTerms());
  let hostChoice = $state('');
  let hostOther = $state('');

  /** A rikma from the picker, or the number in a pasted link (`/project/123`). */
  const hostId = $derived.by(() => {
    if (hostChoice && hostChoice !== 'other') return hostChoice;
    const nums = String(hostOther).match(/\d+/g);
    return nums ? nums[nums.length - 1] : '';
  });

  async function propose() {
    if (!hostId) return toast.error($t('stake.errors.hostRequired'));
    const problem = termsProblemKey(form);
    if (problem) return toast.error($t(problem));
    busy = true;
    try {
      const res = await executeAction('proposeRikmaStake', {
        hostProjectId: hostId,
        partnerProjectId: projectId,
        ...termsParams(form)
      });
      if (res?.success) {
        toast.success($t('stake.propose.sent'));
        proposing = false;
        form = emptyTerms();
        hostChoice = '';
        hostOther = '';
        await load();
      } else toast.error(errorText(res));
    } finally {
      busy = false;
    }
  }

  // ── sign / counter ──────────────────────────────────────────────────────
  async function sign(s) {
    busy = true;
    try {
      const res = await executeAction('signRikmaStake', { decisionId: s.proposal.decisionId, expectRound: s.proposal.ordern });
      if (res?.success) {
        toast.success($t(res.data?.consensus ? 'stake.appliedToast' : 'stake.signedToast'));
        await load();
      } else toast.error(errorText(res));
    } finally {
      busy = false;
    }
  }

  let counterFor = $state(null);
  let counterForm = $state(emptyTerms());

  function startCounter(s) {
    const r = s.proposal.terms;
    counterFor = s.proposal.decisionId;
    counterForm = {
      name: r.name ?? '',
      descrip: r.descrip ?? '',
      kindOf: r.kindOf ?? 'total',
      price: r.price ?? '',
      hm: r.hm ?? '',
      start: r.start ? String(r.start).slice(0, 10) : '',
      end: r.end ? String(r.end).slice(0, 10) : '',
      why: ''
    };
  }

  async function sendCounter() {
    const problem = termsProblemKey(counterForm);
    if (problem) return toast.error($t(problem));
    busy = true;
    try {
      const res = await executeAction('counterRikmaStake', { decisionId: counterFor, ...termsParams(counterForm) });
      if (res?.success) {
        toast.success($t('stake.counteredToast'));
        counterFor = null;
        await load();
      } else toast.error(errorText(res));
    } finally {
      busy = false;
    }
  }

  /** Signers in tiles (§2.4): the host's own members, then one group per rikma they sign through. */
  function groupsOf(s) {
    const out = new Map();
    for (const signer of s.proposal.signers) {
      const key = signer.via ?? `host:${s.host.id}`;
      if (!out.has(key)) {
        const name = signer.via == null ? s.host.name : signer.via === s.partner.id ? s.partner.name : null;
        out.set(key, { key, name, people: [] });
      }
      out.get(key).people.push(signer);
    }
    return [...out.values()];
  }
</script>

{#snippet termsFields(f)}
  <label class="block">
    <span class={LABEL}>{$t('stake.propose.name')}</span>
    <input class="{INPUT} mt-1 w-full" bind:value={f.name} placeholder={$t('stake.propose.namePlaceholder')} />
  </label>
  <label class="block">
    <span class={LABEL}>{$t('stake.propose.descrip')}</span>
    <textarea class="{INPUT} mt-1 w-full" rows="2" bind:value={f.descrip}></textarea>
  </label>
  <div class="grid gap-3 sm:grid-cols-2">
    <label class="block">
      <span class={LABEL}>{$t('stake.propose.kindOf')}</span>
      <select class="{INPUT} mt-1 w-full" bind:value={f.kindOf}>
        {#each kindChoices(f.kindOf) as k (k)}
          <option value={k}>{$t(`stake.kind.${k}`)}</option>
        {/each}
      </select>
    </label>
    <label class="block">
      <span class={LABEL}>{$t('stake.propose.price')}</span>
      <input class="{INPUT} mt-1 w-full" type="number" min="0" step="any" bind:value={f.price} />
    </label>
    {#if asksHowMany(f.kindOf)}
      <label class="block">
        <span class={LABEL}>{$t('stake.propose.hm')}</span>
        <input class="{INPUT} mt-1 w-full" type="number" min="0" step="any" bind:value={f.hm} />
      </label>
    {/if}
    {#if needsPeriod(f.kindOf)}
      <label class="block">
        <span class={LABEL}>{$t('stake.propose.start')}</span>
        <input class="{INPUT} mt-1 w-full" type="date" bind:value={f.start} />
      </label>
      <label class="block">
        <span class={LABEL}>{$t('stake.propose.end')}</span>
        <input class="{INPUT} mt-1 w-full" type="date" bind:value={f.end} />
      </label>
    {/if}
  </div>
  <label class="block">
    <span class={LABEL}>{$t('stake.propose.why')}</span>
    <textarea class="{INPUT} mt-1 w-full" rows="2" bind:value={f.why}></textarea>
  </label>
  {#if previewValue(f) > 0}
    <p class="{WELL} {BODY} px-3 py-2 text-sm">{$t('stake.value', { amount: fmtMoney(previewValue(f)) })}</p>
  {/if}
{/snippet}

{#snippet stakeRow(s, other)}
  <li class="{WELL} flex flex-wrap items-center justify-between gap-2 px-4 py-3">
    <a class="{TITLE} hover:underline" href={`/project/${other.id}`}>{other.name}</a>
    <span class={MUTED}>
      {$t(`stake.status.${s.status}`)}
      {#if s.startedAt}· {$t('stake.since', { date: fmtDate(s.startedAt) })}{/if}
    </span>
  </li>
{/snippet}

<div class="mx-auto max-w-3xl space-y-5 px-4 py-6">
  <header class="{SURFACE} space-y-2 p-5">
    <h1 class="{TITLE} text-xl">{$t('stake.title')}</h1>
    <p class="{BODY} text-sm">{$t('stake.intro')}</p>
    <p class={FAINT}>{$t('stake.legal')}</p>
  </header>

  <!-- What the rikmas we hold a share in split with us (K4): waits for a holder, or for the holder's word. -->
  {#key projectId}<StakeShares {projectId} />{/key}

  {#if loading}
    <div class="flex justify-center py-10"><Spinner size="md" /></div>
  {:else}
    {#if open.length}
      <section class="space-y-3">
        <h2 class="{TITLE} px-1">{$t('stake.proposals')}</h2>
        {#each open as s (s.stakeId)}
          {@const p = s.proposal}
          <article class="{SURFACE} space-y-4 p-5">
            <div class="space-y-1">
              <p class="{TITLE} text-lg">{s.partner.name} → {s.host.name}</p>
              <p class="{BODY} font-semibold">{p.terms.name}</p>
              {#if p.terms.descrip}<p class="{MUTED} whitespace-pre-line" dir="auto">{p.terms.descrip}</p>{/if}
              <p class="{ACCENT} text-sm font-bold">
                {$t(`stake.kind.${p.terms.kindOf}`)} · {$t('stake.value', { amount: fmtMoney(p.value) })}
              </p>
              <p class={FAINT}>
                {$t('stake.round', { count: p.ordern })}
                {#if p.deadline && !p.waitsFor.length}· {$t('stake.deadline', { date: fmtDate(p.deadline) })}{/if}
              </p>
              {#each p.waitsFor as name (name)}
                <p class="{BODY} text-sm">{$t('stake.needsYes', { name })}</p>
              {/each}
            </div>

            <div class="space-y-2">
              <p class={LABEL}>{$t('stake.signers')}</p>
              {#each groupsOf(s) as g (g.key)}
                {@const done = g.people.filter((x) => x.signed).length}
                <details class="{WELL} px-3 py-2">
                  <summary class="{BODY} cursor-pointer text-sm">
                    <span class="font-bold">{g.name ? $t('stake.membersOf', { name: g.name }) : $t('stake.viaChain')}</span>
                    ·
                    {done === g.people.length
                      ? $t('stake.groupAll', { total: g.people.length })
                      : $t('stake.groupSummary', { signed: done, total: g.people.length })}
                  </summary>
                  <ul class="mt-2 space-y-1">
                    {#each g.people as person (person.userId)}
                      <li class="flex items-center justify-between gap-2 text-sm">
                        <span class={BODY} dir="auto">
                          {$nameOf(person)}{#if person.userId === myId} ({$t('stake.you')}){/if}
                        </span>
                        <span class={person.signed ? ACCENT : FAINT}>{person.signed ? $t('stake.signed') : $t('stake.waiting')}</span>
                      </li>
                    {/each}
                  </ul>
                </details>
              {/each}
            </div>

            {#if !p.iSign}
              <p class={MUTED}>{$t('stake.notSigner')}</p>
            {:else if counterFor === p.decisionId}
              <div class="space-y-3">
                {@render termsFields(counterForm)}
                <div class="flex flex-wrap gap-2">
                  <button class="{BTN_PRIMARY} px-4 py-2" disabled={busy} onclick={sendCounter}>{$t('stake.actions.sendCounter')}</button>
                  <button class="{BTN_GHOST} px-4 py-2" disabled={busy} onclick={() => (counterFor = null)}>{$t('stake.propose.cancel')}</button>
                </div>
              </div>
            {:else}
              <div class="space-y-2">
                {#if p.iSigned}
                  <p class={MUTED}>{$t('stake.alreadySigned')}</p>
                {/if}
                <div class="flex flex-wrap gap-2">
                  {#if !p.iSigned}
                    <button class="{BTN_PRIMARY} px-4 py-2" disabled={busy} onclick={() => sign(s)}>{$t('stake.actions.sign')}</button>
                  {/if}
                  <button class="{BTN_GHOST} px-4 py-2" disabled={busy} onclick={() => startCounter(s)}>{$t('stake.actions.counter')}</button>
                </div>
                <p class={FAINT}>{$t('stake.chatSoon')}</p>
              </div>
            {/if}
          </article>
        {/each}
      </section>
    {/if}

    <section class="{SURFACE} space-y-3 p-5">
      <h2 class={TITLE}>{$t('stake.heldInUs')}</h2>
      {#if hosted.length}
        <ul class="space-y-2">
          {#each hosted as s (s.stakeId)}{@render stakeRow(s, s.partner)}{/each}
        </ul>
      {:else}
        <p class={MUTED}>{$t('stake.none')}</p>
      {/if}
    </section>

    <section class="{SURFACE} space-y-3 p-5">
      <h2 class={TITLE}>{$t('stake.weHold')}</h2>
      {#if held.length}
        <ul class="space-y-2">
          {#each held as s (s.stakeId)}{@render stakeRow(s, s.host)}{/each}
        </ul>
      {:else}
        <p class={MUTED}>{$t('stake.none')}</p>
      {/if}
    </section>

    <section class="{SURFACE} space-y-3 p-5">
      {#if !proposing}
        <button class="{BTN_GHOST} w-full px-4 py-3 text-start font-bold" onclick={() => (proposing = true)}>{$t('stake.propose.open')}</button>
      {:else}
        <h2 class={TITLE}>{$t('stake.propose.title')}</h2>
        <p class={MUTED}>{$t('stake.propose.explain')}</p>
        <label class="block">
          <span class={LABEL}>{$t('stake.propose.host')}</span>
          <select class="{INPUT} mt-1 w-full" bind:value={hostChoice}>
            <option value="">{$t('stake.propose.pickHost')}</option>
            {#each myRikmas as r (r.id)}
              <option value={r.id}>{r.name}</option>
            {/each}
            <option value="other">{$t('stake.propose.otherRikma')}</option>
          </select>
        </label>
        {#if hostChoice === 'other'}
          <input class="{INPUT} w-full" dir="ltr" bind:value={hostOther} placeholder={$t('stake.propose.otherHint')} />
        {/if}
        {@render termsFields(form)}
        <div class="flex flex-wrap gap-2">
          <button class="{BTN_PRIMARY} px-4 py-2" disabled={busy} onclick={propose}>{$t('stake.propose.submit')}</button>
          <button class="{BTN_GHOST} px-4 py-2" disabled={busy} onclick={() => (proposing = false)}>{$t('stake.propose.cancel')}</button>
        </div>
      {/if}
    </section>
  {/if}
</div>
