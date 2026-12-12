<script>
  /**
   * The standing candidacies on one card of the "open for partners" board:
   * `ask`s on an open mission, `askm`s on a needed resource.
   *
   * Collapsed it is one button with the count. Opened it lists who applied, and
   * each one opens the very vote card the votes section shows (`VoteDetail`,
   * the same lev card with its terms, rounds, chat and vote buttons) in a
   * dialog — so the board never grows a second way to vote on a candidacy.
   *
   * The entity is fetched only when its dialog opens, with the same focused
   * qid the vote page loads: the board's own query stays light.
   */
  import { page } from '$app/state';
  import { Portal } from 'bits-ui';
  import { t, locale } from '$lib/translations';
  import { nameOf } from '$lib/translation/memberName';
  import { sendToSer } from '$lib/send/sendToSer.js';
  import Spinner from '$lib/celim/Spinner.svelte';
  import VoteDetail from '$lib/components/moach/VoteDetail.svelte';

  /**
   * @typedef {Object} Props
   * @property {'ask'|'askm'} kind
   * @property {any[]} items - ask / askm nodes `{ id, attributes }`
   * @property {string} projectId
   * @property {string} [objectName] - the mission / resource they applied to
   * @property {'gold'|'mturk'} [accent]
   */

  /** @type {Props} */
  let { kind, items = [], projectId, objectName = '', accent = 'gold' } = $props();

  const QID = { ask: 'getAskForVote', askm: 'getAskmForVote' };

  let expanded = $state(false);
  /** The candidacy whose vote card is open, and what was read for it. */
  let focusId = $state(/** @type {string | null} */ (null));
  let entity = $state(/** @type {any} */ (null));
  let loading = $state(false);
  let failed = $state(false);

  let focusItem = $derived(items.find((i) => String(i.id) === focusId) ?? null);

  function who(item) {
    return item?.attributes?.users_permissions_user?.data?.attributes ?? null;
  }
  function avatar(item) {
    return who(item)?.profilePic?.data?.attributes?.url ?? null;
  }
  function fmtDate(d) {
    if (!d) return null;
    const date = new Date(d);
    return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString($locale || 'he');
  }

  /** Guards a slow answer for one candidacy landing after another was opened. */
  let seq = 0;
  async function openCard(id) {
    const my = ++seq;
    focusId = String(id);
    entity = null;
    failed = false;
    loading = true;
    try {
      const res = /** @type {any} */ (
        await sendToSer({ eid: String(id) }, QID[kind], null, null, false, fetch)
      );
      if (my !== seq) return;
      entity = res?.data?.[kind]?.data ?? null;
      failed = !entity;
    } catch (e) {
      if (my !== seq) return;
      console.error('[CandidacyPanel] load failed', e);
      failed = true;
    } finally {
      if (my === seq) loading = false;
    }
  }

  function closeCard() {
    seq++;
    focusId = null;
    entity = null;
    loading = false;
    failed = false;
  }

  function onKey(e) {
    if (focusId && e.key === 'Escape') closeCard();
  }

  /** @param {HTMLElement} node */
  function focusOnMount(node) {
    node.focus();
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="flex flex-col gap-1.5">
  <button
    type="button"
    class="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors {accent ===
    'mturk'
      ? 'bg-mturk/15 text-mturk hover:bg-mturk/30'
      : 'bg-barbi/25 text-gold hover:bg-barbi/50'}"
    aria-expanded={expanded}
    onclick={() => (expanded = !expanded)}
  >
    <span>🙋 {items.length} {$t('moach.open.candidates')}</span>
    <span class="opacity-80">
      {expanded ? $t('moach.open.candidacyHide') : $t('moach.open.candidacyShow')}
      <span class="inline-block transition-transform" class:rotate-180={expanded}>▾</span>
    </span>
  </button>

  {#if expanded}
    <ul class="flex flex-col gap-1.5">
      {#each items as item (item.id)}
        {@const person = who(item)}
        {@const pic = avatar(item)}
        <li
          class="flex items-center gap-2 rounded-lg border border-slate-600/60 bg-slate-800/70 px-2 py-1.5"
        >
          {#if pic}
            <img src={pic} alt="" class="h-8 w-8 flex-none rounded-full object-cover" />
          {:else}
            <span
              class="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-slate-700 text-sm font-bold text-gold"
              aria-hidden="true">{($nameOf(person) || '?').slice(0, 1)}</span
            >
          {/if}
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold text-slate-100" dir="auto">
              {$nameOf(person) || '—'}
            </p>
            <p class="text-[0.7rem] text-slate-400">
              {#if fmtDate(item.attributes?.createdAt)}
                {$t('moach.open.candidacySince', { date: fmtDate(item.attributes?.createdAt) })}
              {/if}
              {#if kind === 'askm' && item.attributes?.isSelfProposal}
                · {$t('moach.open.candidacySelf')}
              {/if}
            </p>
          </div>
          <button
            type="button"
            class="flex-none rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 transition-colors hover:bg-barbi hover:text-gold {accent ===
            'mturk'
              ? 'bg-mturk'
              : 'bg-gold'}"
            onclick={() => openCard(item.id)}
          >
            {$t('moach.open.candidacyDetails')}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

{#if focusId}
  <!-- Portal to <body>: every board card is its own stacking context
       (backdrop-blur), which would trap a fixed overlay inside it. -->
  <Portal>
    <!-- The dialog is capped at the viewport and scrolls its own body, so the
         header and ✕ stay in reach. Centring a box taller than the overlay
         (the old `items-center` + overlay scroll) pushed its top out of the
         scrollable area — the header and the card's start were unreachable. -->
    <div
      class="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-2 sm:p-4"
      role="presentation"
      onclick={(e) => {
        if (e.target === e.currentTarget) closeCard();
      }}
    >
      <div
        class="candidacy-dialog relative flex max-h-full w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-gold/40 bg-slate-900 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="candidacy-dialog-title"
      >
        <header
          class="flex flex-none items-start justify-between gap-3 border-b border-gold/20 px-4 py-3 text-start"
        >
          <div class="min-w-0 flex-1">
            <h2 id="candidacy-dialog-title" class="truncate text-base font-bold text-gold">
              🙋 {$t('moach.open.candidacyOf', { name: $nameOf(who(focusItem)) || '—' })}
            </h2>
            {#if objectName}
              <p class="truncate text-xs text-slate-400" dir="auto">{objectName}</p>
            {/if}
          </div>
          <div class="flex flex-none items-center gap-2">
            <a
              href="/moach/{projectId}/votes/{kind}/{focusId}"
              class="rounded-lg border border-gold/40 px-2 py-1 text-xs text-gold-l hover:bg-gold/10"
            >
              {$t('moach.open.candidacyPage')} ↗
            </a>
            <button
              type="button"
              use:focusOnMount
              class="rounded-lg border border-gold/40 px-2 py-1 text-xs text-gold hover:bg-gold/10"
              aria-label={$t('moach.open.candidacyClose')}
              onclick={closeCard}
            >
              ✕
            </button>
          </div>
        </header>

        <div class="candidacy-body min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 sm:p-3">
          {#if loading}
            <div class="flex justify-center p-10"><Spinner /></div>
          {:else if failed || !entity}
            <p class="p-6 text-center text-sm text-slate-300">
              {$t('moach.open.candidacyLoadFailed')}
            </p>
          {:else}
            {#key entity.id}
              <VoteDetail
                {kind}
                {entity}
                {projectId}
                projectBase={page.data.projectBase}
                uid={page.data.uid}
                embedded={true}
              />
            {/key}
          {/if}
        </div>
      </div>
    </div>
  </Portal>
{/if}

<style>
  .text-gold-l {
    color: var(--gold-l, #f0c040);
  }

  /* Whole viewport on browsers that know the dynamic unit (mobile toolbars). */
  .candidacy-dialog {
    max-height: calc(100dvh - 1rem);
  }

  /* The lev card is sized for a swiper slide (90% × 90% of the slide, with
     its own inner scroll, and a 60vh floor in VoteDetail). In the dialog it
     fills the width and grows with its content; the dialog body scrolls. */
  .candidacy-body :global(.vote-detail) {
    max-width: none;
    padding-inline: 0;
  }
  .candidacy-body :global(.vote-card-wrap) {
    min-height: 0;
  }
  .candidacy-body :global(.vote-card-wrap > div) {
    width: 100%;
    height: auto;
    max-height: none;
  }
</style>
