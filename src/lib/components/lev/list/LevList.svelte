<script>
  /**
   * LevList — the heart as a fast overview.
   *
   * The swiper mounts every card at once: forty full card components, each 400
   * to 1000 lines of markup, live in the DOM whether or not you can see them.
   * This view mounts none of them. It renders one cheap condensed row per item
   * and mounts a single <LevCard> only when the user opens one, so the cost of
   * scrolling the heart no longer scales with how much is waiting there.
   *
   * The expanded card itself — the overlay, its five ways out, and the history
   * entry that makes the Android back gesture behave — is `../LevSheet.svelte`,
   * shared with the coin field so the two cheap views cannot drift apart.
   *
   * It is also the notices view: the two were the same items, so they are one
   * list now (docs/inprogress/PLAN_INNER_PAGES.md P2). What waits for me reads
   * as its sentence (`NoticeRow`), split into "only you can", "closes without
   * you" and "offered to you"; what I hold with nothing to sign stays a row; what waits on others is
   * folded at the bottom. The bands come from `levQueue` / `splitByBand`, the
   * same functions the hub orders by.
   */
  import { t, isRtl } from '$lib/translations';
  import LevRow from './LevRow.svelte';
  import LevEmpty from '../LevEmpty.svelte';
  import LevSheet from '../LevSheet.svelte';
  import { isCardVisible, rowContent } from '../cards/cardKinds.js';
  import TranslatedNote from '$lib/components/ui/TranslatedNote.svelte';
  import { levTranslations, rowTextSources } from '../levTranslations';
  import { deckPosition, rememberCard } from '../cards/deckPosition.svelte.js';
  import Filter from '../cards/filter.svelte';
  import FilterIcon from '$lib/celim/icons/filterIcon.svelte';
  import LevViewSwitch from '../LevViewSwitch.svelte';
  import NoticeRow from '$lib/components/notices/NoticeRow.svelte';
  import { applyDismissals, groupNotices, levQueue, splitByBand } from '$lib/notices';
  import '../cards/stylec.css';

  /**
   * @typedef {Object} Props
   * @property {any[]} [arr1] - the display items (already milon/project filtered upstream)
   * @property {any} [milon] - card-type visibility map
   * @property {boolean} [low]
   * @property {any[]} [askedarr]
   * @property {any[]} [declineddarr]
   * @property {(payload: any) => void} [onHover]
   * @property {(payload: any) => void} [onProj]
   * @property {(payload: any) => void} [onUser]
   * @property {(payload: any) => void} [onChat]
   * @property {(payload: any) => void} [onStart] - a card finished with itself
   * @property {(payload: any) => void} [onShowonly] - filter panel selection
   * @property {() => void} [onShowall] - clear filters
   * @property {(view: 'list' | 'cards' | 'coins') => void} [onView] - leave the list
   * @property {import('$lib/notices').NoticeDismissal[]} [dismissals] - what the member hid
   * @property {any[]} [uniqueProjects]
   * @property {Record<string, number>} [counts] - per-milon-key counts for the filter panel
   */

  /** @type {Props} */
  let {
    arr1 = [],
    milon = {},
    low = false,
    askedarr = [],
    declineddarr = [],
    onHover,
    onProj,
    onUser,
    onChat,
    onStart,
    onShowonly,
    onShowall,
    onView,
    uniqueProjects = [],
    counts = {},
    dismissals = []
  } = $props();

  let rows = $derived(arr1.filter((item) => isCardVisible(item, milon)));

  // UGC translation (§7.2, §9.1): one provenance line for the whole field,
  // about its first real translation — a note per item would drown it.
  const levTr = levTranslations();
  let listNoteHit = $derived.by(() => {
    if (!levTr) return undefined;
    const sources = rows.flatMap((it) => {
      const c = rowContent(it);
      return rowTextSources(c.title, c.subtitle);
    });
    return levTr.firstReal(...sources);
  });

  // ── the queue ────────────────────────────────────────────────────────────
  // What she hid or restored in this visit, by key — kept apart from the
  // derived list, which the feed re-emits on every socket message and clock tick.
  /** @type {Record<string, boolean>} */
  let overrides = $state({});
  let showHidden = $state(false);
  let showOthers = $state(false);
  let queue = $derived(levQueue(rows));
  let notices = $derived(
    groupNotices(
      applyDismissals(queue.notices, dismissals).map((n) =>
        n.key in overrides ? { ...n, hidden: overrides[n.key] } : n
      )
    )
  );
  let bands = $derived(splitByBand(notices.filter((n) => !n.hidden)));
  let hiddenNotices = $derived(notices.filter((n) => n.hidden));
  let visibleCount = $derived(
    bands.mine.length + bands.silence.length + bands.offer.length + queue.doing.length + queue.others.length
  );

  /** @param {import('$lib/notices').Notice} n @param {boolean} hidden */
  function markNotice(n, hidden) {
    const next = { ...overrides };
    for (const key of n.groupKeys ?? [n.key]) next[key] = hidden;
    overrides = next;
  }

  /** "Expand" on the heart opens the item's own card, in place. */
  /** @param {import('$lib/notices').Notice} n */
  function expandNotice(n) {
    if (n.expand.kind !== 'lev') return;
    const want = n.expand.coinlapach;
    const item = rows.find((r) => String(r.coinlapach) === want);
    if (item) openRow(item);
  }

  // The open card is tracked by id, not by object: the feed hands out a fresh
  // array on every socket message and clock-driven re-emit, so holding the item
  // itself would pin a stale copy. Looking it up each time also means the
  // overlay closes by itself if the item leaves the feed.
  let openId = $state(null);
  let openItem = $derived(
    openId === null ? null : (rows.find((r) => r.coinlapach === openId) ?? null)
  );

  let filterKind = $state(false);
  let filterProjects = $state(false);

  /**
   * Where the member is, so switching view does not lose it.
   *
   * `deckPosition` was the deck's own memory of which card it was parked on;
   * it is the heart's now. Opening a row marks the item, and arriving in this
   * view scrolls that item into sight — so list → cards → coins and back keeps
   * you on the same object instead of dropping you at the top three times.
   */
  let scroller = $state();
  let restored = false;
  $effect(() => {
    const el = scroller;
    const wanted = deckPosition.id;
    if (!el || restored || !wanted || rows.length === 0) return;
    restored = true;
    // The item sits in one of the bands, or folded under "waiting on others".
    if (queue.others.some((r) => String(r.coinlapach) === wanted)) showOthers = true;
    queueMicrotask(() => {
      const child = el.querySelector(`[data-coin="${CSS.escape(wanted)}"]`);
      if (child instanceof HTMLElement) child.scrollIntoView({ behavior: 'auto', block: 'center' });
    });
  });

  /** @param {any} item */
  function openRow(item) {
    rememberCard(item.coinlapach);
    openId = item.coinlapach;
  }

  // A card that reports itself done (voted, accepted, dismissed) has left the
  // feed; drop the overlay with it rather than waiting for the lookup to miss.
  function cardFinished(payload) {
    openId = null;
    onStart?.(payload);
  }

  function pickFilter(payload) {
    filterKind = false;
    filterProjects = false;
    onShowonly?.(payload);
  }
  function clearFilter() {
    filterKind = false;
    filterProjects = false;
    onShowall?.();
  }
</script>

<div class="lev-list-root" dir={$isRtl ? 'rtl' : 'ltr'}>
  <header class="bar">
    <span class="count"
      >{$t('lev.list.count', { count: visibleCount })}</span
    >

    <div class="bar-actions">
      <button
        type="button"
        class="icon"
        aria-label={$t('lev.cards.nav.filter')}
        onclick={() => (filterKind ? clearFilter() : (filterKind = true))}
      >
        <FilterIcon filterType="cardType" isX={filterKind} />
      </button>

      {#if uniqueProjects.length >= 2}
        <button
          type="button"
          class="icon"
          aria-label={$t('lev.cards.nav.filter')}
          onclick={() =>
            filterProjects ? clearFilter() : (filterProjects = true)}
        >
          <FilterIcon isX={filterProjects} />
        </button>
      {/if}

      <LevViewSwitch
        compact
        value="list"
        onChange={(v) => onView?.(v)}
      />
    </div>
  </header>

  {#if filterKind}
    <div class="filter-strip">
      <Filter
        filterKind="kind"
        edgeToEdge
        onShowonly={pickFilter}
        onShowall={clearFilter}
        sug={counts.sugg ?? 0}
        pen={counts.pend ?? 0}
        ask={counts.asks ?? 0}
        wel={counts.welc ?? 0}
        beta={counts.betaha ?? 0}
        des={counts.desi ?? 0}
        fia={counts.fiap ?? 0}
        pmash={counts.ppmash ?? 0}
        mashs={counts.pmashs ?? 0}
        maap={counts.pmaap ?? 0}
        askma={counts.askmap ?? 0}
        hachlot={counts.hachla ?? 0}
        sheirutps={counts.sheirutp ?? 0}
        purchasesn={counts.purchases ?? 0}
      />
    </div>
  {:else if filterProjects}
    <div class="filter-strip">
      <Filter
        filterKind="projects"
        allIds={uniqueProjects}
        edgeToEdge
        onShowonly={pickFilter}
        onShowall={clearFilter}
      />
    </div>
  {/if}

  {#if rows.length === 0}
    <LevEmpty compact />
  {:else}
    <!-- One provenance line for the list, not one per row (§9.1). -->
    <TranslatedNote hit={listNoteHit} />
    <div class="scroller" bind:this={scroller}>
      {#snippet noticeBand(/** @type {any[]} */ list, /** @type {string} */ band)}
        {#if list.length > 0}
          <section class="band" aria-labelledby="lev-band-{band}">
            <h2 class="band-title" id="lev-band-{band}">{$t(`lev.list.band.${band}`)}</h2>
            <p class="band-hint">{$t(`lev.list.band.${band}Hint`)}</p>
            {#each list as notice (notice.key)}
              <div data-coin={notice.expand.kind === 'lev' ? notice.expand.coinlapach : undefined}>
                <NoticeRow {notice} onexpand={expandNotice} onhidden={(n) => markNotice(n, true)} />
              </div>
            {/each}
          </section>
        {/if}
      {/snippet}

      {#snippet rowCells(/** @type {any[]} */ list)}
        {#each list as item (item.coinlapach)}
          <div class="cell" data-coin={item.coinlapach}>
            <LevRow {item} onOpen={() => openRow(item)} {onProj} {onChat} />
          </div>
        {/each}
      {/snippet}

      {@render noticeBand(bands.mine, 'mine')}
      {@render noticeBand(bands.silence, 'silence')}
      {@render noticeBand(bands.offer, 'offer')}

      {#if queue.doing.length > 0}
        <section class="band" aria-labelledby="lev-band-doing">
          <h2 class="band-title" id="lev-band-doing">{$t('lev.list.band.doing')}</h2>
          {@render rowCells(queue.doing)}
        </section>
      {/if}

      {#if queue.others.length > 0}
        <button type="button" class="fold-toggle" aria-expanded={showOthers} onclick={() => (showOthers = !showOthers)}>
          {$t('lev.list.band.others', { count: queue.others.length })}
        </button>
        {#if showOthers}
          {@render rowCells(queue.others)}
        {/if}
      {/if}

      {#if hiddenNotices.length > 0}
        <button type="button" class="fold-toggle" aria-expanded={showHidden} onclick={() => (showHidden = !showHidden)}>
          {$t('notices.ui.showHidden', { count: hiddenNotices.length })}
        </button>
        {#if showHidden}
          {#each hiddenNotices as notice (notice.key)}
            <NoticeRow {notice} onrestored={(n) => markNotice(n, false)} />
          {/each}
        {/if}
      {/if}
    </div>
  {/if}
</div>

{#if openItem}
  <LevSheet
    item={openItem}
    {milon}
    {low}
    {askedarr}
    {declineddarr}
    onClose={() => (openId = null)}
    onFinished={cardFinished}
    {onHover}
    {onProj}
    {onUser}
    {onChat}
  />
{/if}

<style>
  .lev-list-root {
    /* The user's ask: about a third of a phone screen per card, clamped so it
       neither collapses on a short viewport nor becomes a full-page card on a
       tall one. */
    /* The floor is set by what the row must always show — the header strip,
       one line of title, the chips and the bottom line — not by taste. */
    --lev-row-h: clamp(190px, 30vh, 240px);
    height: 100dvh;
    display: flex;
    flex-direction: column;
    background: #fdfcf4;
  }
  :global(html.dark) .lev-list-root {
    background: #0a0904;
  }

  .bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid rgba(0, 0, 0, 0.08);
  }
  :global(html.dark) .bar {
    border-bottom-color: rgba(255, 255, 255, 0.1);
  }

  .count {
    font-size: 0.8rem;
    font-weight: 600;
    color: #6b7280;
  }
  :global(html.dark) .count {
    color: #9ca3af;
  }

  .bar-actions {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }

  .icon {
    width: 2.25rem;
    height: 2.25rem;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 9999px;
    color: #4b5563;
  }
  :global(html.dark) .icon {
    color: #d1d5db;
  }

  .filter-strip {
    flex: none;
    padding: 0.25rem 0.5rem 0.5rem;
    border-bottom: 1px solid rgba(0, 0, 0, 0.08);
  }

  .scroller {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    padding: 0.6rem;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    /* No scroll-snap: the point of this view is to flick through it. */
  }

  .cell {
    /* The browser skips layout, style and paint for rows outside the viewport
       and reserves exactly one row's height for them, so a long heart scrolls
       at the same cost as a short one without a hand-written virtualiser. */
    content-visibility: auto;
    contain-intrinsic-size: auto var(--lev-row-h);
    flex: none;
  }

  /* A band: its title, one line on what silence does there, then its items.
     Notices take the height their sentence needs — no fixed row box. */
  .band {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .band + .band {
    margin-top: 0.4rem;
  }
  .band-title {
    margin: 0;
    font-size: 0.85rem;
    font-weight: 700;
    color: #374151;
  }
  :global(html.dark) .band-title {
    color: #e5e7eb;
  }
  .band-hint {
    margin: -0.35rem 0 0;
    font-size: 0.75rem;
    color: #6b7280;
  }
  :global(html.dark) .band-hint {
    color: #9ca3af;
  }
  .fold-toggle {
    align-self: flex-start;
    min-height: 36px;
    padding: 4px 6px;
    border: 0;
    background: none;
    font: inherit;
    font-size: 13px;
    color: #6b7280;
    text-decoration: underline;
    cursor: pointer;
  }


</style>
