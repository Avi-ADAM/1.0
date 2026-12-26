<script lang="ts">
  import ValueNotice from '$lib/components/valueNotice/ValueNotice.svelte';
  import Money from '$lib/components/money/Money.svelte';
  import { page } from '$app/state';
  import DiscoveryMap from '$lib/components/location/DiscoveryMap.svelte';
  import DiscoveryNav from '$lib/components/discovery/DiscoveryNav.svelte';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import ShareLink from '$lib/components/share/ShareLink.svelte';
  import { LAYER_COLORS, type MapItem, type MapLayer } from '$lib/map/discoveryTypes';
  import { t, isRtl, locale } from '$lib/translations';
  import Head from '$lib/components/seo/Head.svelte';
  import Translated from '$lib/components/ui/Translated.svelte';
  import TranslatedNote from '$lib/components/ui/TranslatedNote.svelte';
  import { pageTranslations } from '$lib/translation/pageTranslations.svelte';
  import { vocabName, vocabState } from '$lib/translation/vocab.svelte';
  import { isBusiness } from '$lib/stores/theme';
  import { onMount, tick } from 'svelte';
  import '$lib/components/discovery/board.css';

  let { data } = $props();

  type MissionCard = (typeof data.missions)[number];

  // ── UGC translation (PLAN_UGC_TRANSLATION §4, §7) ────────────────────────
  //
  // `data.translations` is what the loader's single batched cache read found;
  // a miss is simply absent and `<Translated>` renders the author's own words,
  // which is what this page did before the feature existed. Resolving a row,
  // and warming for an `always` reader, is `pageTranslations`' job.
  const tr = pageTranslations(() => data, () => $locale);
  const hitFor = tr.hitFor;

  // One card, one provenance line: the note belongs to the card rather than to
  // each of its three fields, and a <button> cannot live inside the card's <a>.
  //
  // The first *real* translation, not simply the first row: a card can easily
  // have an identity row for its English title (§2.2 — the reader's own
  // language) beside a genuine translation of its Hebrew excerpt, and picking
  // the identity row would leave the translated excerpt with no provenance
  // line at all. §9.1 does not bend for whichever field happened to be first.
  const cardHit = (m: MissionCard) => tr.firstReal(m.name, m.excerpt, m.projectName);

  let search = $state('');
  let filter = $state<'all' | 'concierge' | 'paid'>('all');
  let skillFilter = $state<string | null>(null);
  let selected = $state<MapItem | null>(null);
  let mapComponent = $state<ReturnType<typeof DiscoveryMap>>();

  // The personal theme shows this page as a bulletin board (board.css), where
  // the map is folded away until asked for; business keeps it open, as always.
  // The theme store does not know the request's theme on the server, so the
  // server render keeps the map (business's first paint is unchanged) and CSS
  // hides it on the board. After hydration the board unmounts it and only
  // mounts it again when opened, so MapLibre never starts in a hidden box.
  let mapOpen = $state(false);
  let hydrated = $state(false);
  onMount(() => (hydrated = true));
  const mapMounted = $derived(!hydrated || $isBusiness || mapOpen);

  /**
   * A skill or role in the reader's language. The cards carry Strapi's English
   * base names (one vocabulary to filter on); Hebrew comes from the loader's
   * map of Strapi localizations, ar/ru/es/fr/zh from the shared catalog.
   */
  const catalogName = $derived.by(() => {
    void vocabState.version;
    const lang = $locale;
    const he = (data.heCatalog ?? {}) as Record<string, string>;
    return (base: string) => (lang === 'he' ? (he[base] ?? base) : vocabName(base, lang));
  });

  /** The most common skills across all open missions — quick-filter chips. */
  const topSkills = $derived.by(() => {
    const counts = new Map<string, number>();
    for (const m of data.missions as MissionCard[]) {
      for (const s of m.skills) counts.set(s, (counts.get(s) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name]) => name);
  });

  const filtered = $derived.by(() => {
    const q = search.trim().toLowerCase();
    return (data.missions as MissionCard[]).filter((m) => {
      if (filter === 'concierge' && !m.concierge) return false;
      if (filter === 'paid' && !m.value) return false;
      if (skillFilter && !m.skills.includes(skillFilter)) return false;
      if (!q) return true;
      const vocab = [...m.skills, ...m.roles];
      return [m.name, m.excerpt, m.projectName, m.hint, ...vocab, ...vocab.map(catalogName)]
        .some((s) => (s ?? '').toLowerCase().includes(q));
    });
  });

  const filteredIds = $derived(new Set(filtered.map((m) => m.id)));

  const mapLayers = $derived.by<MapLayer[]>(() => [
    {
      id: 'missions',
      color: LAYER_COLORS.missions,
      items: (data.mapItems as MapItem[]).filter(
        (i) => i.lat !== null && filteredIds.has(i.id)
      )
    }
  ]);

  const locatedCount = $derived(mapLayers[0].items.length);

  async function pickOnMap(m: MissionCard) {
    if (!mapMounted) {
      mapOpen = true;
      await tick();
    }
    const item = mapLayers[0].items.find((i) => i.id === m.id);
    if (item) {
      selected = item;
      mapComponent?.flyTo(item);
      if (!$isBusiness) document.getElementById('board-map')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function demandHref(m: MissionCard | null): string {
    const base = '/demand?lens=supply';
    return m && m.lat !== null ? `${base}&c=${m.lng},${m.lat},12` : base;
  }

  function fmtDate(d: string | null): string | null {
    if (!d) return null;
    const date = new Date(d);
    return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString($locale || 'he');
  }
</script>

<Head
  url={page.url.href}
  title={$t('discover.missions_title')}
  description={$t('discover.missions_subtitle')}
/>

<div class="directory board" dir={$isRtl ? 'rtl' : 'ltr'}>
  <header class="head">
    <div class="navrow">
      <DiscoveryNav current="missions" isLoggedIn={data.isLoggedIn} />
      <ShareLink
        path="/availableMission"
        title={$t('discover.missions_title')}
        desc={$t('ui.share.missions')}
      />
    </div>
    <div class="title-paper">
      <h1>{$t('discover.missions_title')}</h1>
      <p class="sub">{$t('discover.missions_subtitle')}</p>
    </div>

    <div class="controls">
      <input
        type="search"
        placeholder={$t('discover.missions_search_ph')}
        bind:value={search}
      />
      <div class="filter-chips" role="group" aria-label={$t('discover.missions_title')}>
        <button class:active={filter === 'all'} onclick={() => (filter = 'all')}>
          {$t('discover.filter_all')} <span class="count">{data.missions.length}</span>
        </button>
        <button class:active={filter === 'paid'} onclick={() => (filter = 'paid')}>
          <EntityIcon kind="money" size={14} /> {$t('discover.filter_with_value')}
        </button>
        <button class:active={filter === 'concierge'} onclick={() => (filter = 'concierge')}>
          <EntityIcon kind="wish" size={14} /> {$t('discover.filter_concierge')}
        </button>
      </div>
      {#if locatedCount > 0}
        <button
          type="button"
          class="board-map-toggle"
          aria-expanded={mapOpen}
          aria-controls="board-map"
          onclick={() => (mapOpen = !mapOpen)}
        >
          <EntityIcon kind="map" size={15} />
          {mapOpen ? $t('discover.board_map_close') : $t('discover.board_map_open')}
        </button>
      {/if}
    </div>

    {#if topSkills.length}
      <div class="skill-chips">
        {#each topSkills as s (s)}
          <button
            class="skill"
            class:active={skillFilter === s}
            onclick={() => (skillFilter = skillFilter === s ? null : s)}
          >
            {catalogName(s)}
          </button>
        {/each}
      </div>
    {/if}
  </header>

  {#if locatedCount > 0 && mapMounted}
    <div class="map-wrap" class:open={mapOpen} id="board-map">
      <DiscoveryMap
        bind:this={mapComponent}
        layers={mapLayers}
        visibleLayerIds={['missions']}
        height="min(44vh, 380px)"
        onSelect={(item) => (selected = item)}
      />
      {#if selected}
        <aside class="selected-card" aria-live="polite">
          <div class="card-head">
            <EntityIcon kind="mission" size={17} />
            <strong>{selected.title}</strong>
            <button class="close" onclick={() => (selected = null)} aria-label="✕">✕</button>
          </div>
          {#if selected.hint}
            <p class="hint"><EntityIcon kind="place" size={13} /> {selected.hint}</p>
          {/if}
          <a class="cta" href={selected.href}>{$t('discover.missions_apply')}</a>
        </aside>
      {/if}
      <p class="map-note">
        <a href={demandHref(null)}><EntityIcon kind="map" size={14} /> {$t('discover.to_full_map')}</a>
      </p>
    </div>
  {/if}

  {#if filtered.length === 0}
    <p class="empty">{$t('discover.missions_empty')}</p>
  {/if}

  <ul class="cards">
    {#each filtered as m (m.id)}
      <li class="card">
        <a class="card-link" href={`/availableMission/${m.id}`}>
          <div class="card-top">
            {#if m.projectPicUrl}
              <img class="avatar" src={m.projectPicUrl} alt="" loading="lazy" />
            {:else}
              <div class="avatar fallback"><EntityIcon kind="rikma" size={20} /></div>
            {/if}
            <div class="top-text">
              <h2><Translated text={m.name} hit={hitFor(m.name)} showNote={false} /></h2>
              {#if m.projectName}
                <p class="proj-name">
                  <EntityIcon kind="rikma" size={13} />
                  <Translated text={m.projectName} hit={hitFor(m.projectName)} showNote={false} />
                </p>
              {/if}
            </div>
            {#if m.value}
              <div class="value" title={$t('discover.missions_value')}>
                <strong><Money amount={m.value} currency={m.currency} /></strong>
                <span>{m.hours} {$t('discover.missions_hours')} × <Money amount={m.perhour} currency={m.currency} /></span>
              </div>
            {/if}
          </div>
          {#if m.excerpt}
            <p class="desc">
              <Translated text={m.excerpt} hit={hitFor(m.excerpt)} showNote={false} />
            </p>
          {/if}
          <div class="badges">
            {#if (m.seats ?? 1) > 1}
              <span class="badge"><EntityIcon kind="members" size={13} /> {$t('discover.missions_seats', { count: m.seats })}</span>
            {/if}
            {#if m.concierge}
              <span class="badge concierge"><EntityIcon kind="wish" size={13} /> {$t('discover.concierge_badge')}</span>
            {/if}
            {#if m.isOnline}
              <span class="badge"><EntityIcon kind="online" size={13} /> {$t('discover.online_badge')}</span>
            {:else if m.hint}
              <span class="badge"><EntityIcon kind="place" size={13} /> {m.hint}</span>
            {/if}
            {#if fmtDate(m.date)}
              <span class="badge"><EntityIcon kind="date" size={13} /> {fmtDate(m.date)}</span>
            {/if}
            {#each m.skills.slice(0, 3) as s (s)}
              <span class="badge skill-badge">{catalogName(s)}</span>
            {/each}
            {#each m.roles.slice(0, 1) as r (r)}
              <span class="badge role-badge">{catalogName(r)}</span>
            {/each}
          </div>
        </a>
        <TranslatedNote hit={cardHit(m)} class="card-tnote" />
        <div class="card-actions">
          <a class="cta small" href={`/availableMission/${m.id}`}>{$t('discover.missions_apply')}</a>
          {#if m.projectId}
            <a class="mini" href={`/project/${m.projectId}`}><EntityIcon kind="rikma" size={13} /> {$t('discover.to_project')}</a>
          {/if}
          {#if m.lat !== null}
            <button class="mini" onclick={() => pickOnMap(m)}><EntityIcon kind="place" size={13} /> {$t('discover.show_here')}</button>
          {/if}
        </div>
      </li>
    {/each}
  </ul>

  <!-- Every card shows a value; say once what that value is (sticks to the screen's bottom). -->
  {#if filtered.length > 0}
    <ValueNotice kind="mission" class="my-3" />
  {/if}


  {#if !data.isLoggedIn}
    <aside class="join-banner">
      <div>
        <h2>{$t('discover.missions_banner_title')}</h2>
        <p>{$t('discover.missions_banner_sub')}</p>
      </div>
      <div class="banner-ctas">
        <a class="cta" href="/signup">{$t('discover.join_banner_cta')}</a>
      </div>
    </aside>
  {/if}
</div>

<style>
  /* The directory's own nav, and the button that passes it on. */
  .navrow {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
  .directory {
    max-width: 72rem;
    margin: 0 auto;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .head h1 {
    font-size: 1.6rem;
    font-weight: 700;
    margin-top: 0.75rem;
    /* Was --stgold, a deep gold intended for light surfaces. This heading sits
       on the page background, which is --bg: #070606 in the personal palette,
       so it measured 2.3:1 there. --text flips together with --bg in every
       palette; the gold accent the heading wants is still carried by the
       ::after underline below. Same fix /project already carries. */
    color: var(--text, #574010);
  }
  .head h1::after {
    content: '';
    display: block;
    width: 5.5rem;
    height: 4px;
    margin-top: 0.35rem;
    border-radius: 9999px;
    background: linear-gradient(110deg, #bf953f, #fcf6ba, #b38728, #fbf5b7, #aa771c, #fbf5b7, #b38728, #fcf6ba, #bf953f);
    background-size: 220% auto;
    animation: gold-shine 3.5s linear infinite;
  }
  .sub {
    opacity: 0.75;
    margin-top: 0.15rem;
  }
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
    margin-top: 0.75rem;
  }
  .controls input {
    flex: 1 1 14rem;
    max-width: 22rem;
    border: 1px solid rgba(179, 135, 40, 0.45);
    border-radius: 9999px;
    padding: 0.45rem 1rem;
    font-size: 0.9rem;
    background: white;
    color: #2b2740;
  }
  .filter-chips,
  .skill-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .skill-chips {
    margin-top: 0.6rem;
  }
  .filter-chips button,
  .skill {
    border: 1px solid rgba(179, 135, 40, 0.4);
    background: white;
    color: #2b2740;
    border-radius: 9999px;
    padding: 0.3rem 0.75rem;
    font-size: 0.85rem;
    cursor: pointer;
  }
  .filter-chips button.active {
    background: var(--barbi-pink, #ff0092);
    border-color: var(--barbi-pink, #ff0092);
    color: white;
  }
  .skill {
    font-size: 0.78rem;
    background: #e6f0fe;
  }
  .skill.active {
    background: #3b82f6;
    border-color: #3b82f6;
    color: white;
  }
  .count {
    opacity: 0.6;
    font-size: 0.8em;
  }
  .map-wrap {
    position: relative;
  }
  .map-note {
    margin-top: 0.35rem;
    font-size: 0.85rem;
  }
  .map-note a {
    color: var(--barbi-pink, #ff0092);
    text-decoration: none;
  }
  .selected-card {
    position: absolute;
    bottom: 0.75rem;
    inset-inline-start: 0.75rem;
    max-width: min(20rem, calc(100% - 1.5rem));
    background: white;
    color: #2b2740;
    border-radius: 0.9rem;
    box-shadow: 0 6px 24px rgba(0, 0, 0, 0.18);
    padding: 0.85rem;
    z-index: 5;
  }
  .card-head {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .card-head strong {
    flex: 1;
    font-size: 0.95rem;
  }
  .close {
    border: none;
    background: transparent;
    cursor: pointer;
    opacity: 0.55;
  }
  .hint {
    font-size: 0.8rem;
    opacity: 0.7;
    margin-top: 0.3rem;
  }
  .cta {
    display: inline-block;
    margin-top: 0.7rem;
    background: var(--barbi-pink, #ff0092);
    color: white;
    border-radius: 9999px;
    padding: 0.4rem 1rem;
    font-size: 0.85rem;
    text-decoration: none;
  }
  .cta:hover {
    box-shadow: 0 4px 14px rgba(179, 135, 40, 0.5);
  }
  .cta.small {
    margin-top: 0;
    padding: 0.25rem 0.8rem;
    font-size: 0.78rem;
  }
  .empty {
    font-size: 0.9rem;
    opacity: 0.65;
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(19rem, 1fr));
    gap: 1rem;
    list-style: none;
    padding: 0;
  }
  .card {
    display: flex;
    flex-direction: column;
    border: 1px solid rgba(179, 135, 40, 0.35);
    border-radius: 1rem;
    background: white;
    color: #2b2740;
    overflow: hidden;
    transition: box-shadow 0.15s ease, transform 0.15s ease;
  }
  .card:hover {
    box-shadow: 0 6px 20px rgba(179, 135, 40, 0.28);
    transform: translateY(-2px);
  }
  .card-link {
    display: flex;
    flex-direction: column;
    flex: 1;
    gap: 0.5rem;
    padding: 0.85rem;
    text-decoration: none;
    color: inherit;
  }
  .card-top {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }
  .avatar {
    width: 2.6rem;
    height: 2.6rem;
    border-radius: 9999px;
    object-fit: cover;
    flex: none;
  }
  .avatar.fallback {
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(120deg, #bf953f, #3b82f6);
    font-size: 1.2rem;
  }
  .top-text {
    flex: 1;
    min-width: 0;
  }
  .card h2 {
    font-size: 1rem;
    font-weight: 700;
  }
  .proj-name {
    font-size: 0.78rem;
    opacity: 0.7;
  }
  .value {
    display: flex;
    flex-direction: column;
    align-items: center;
    background: linear-gradient(110deg, rgba(252, 246, 186, 0.95), rgba(238, 232, 170, 0.75), rgba(191, 149, 63, 0.4), rgba(238, 232, 170, 0.75), rgba(252, 246, 186, 0.95));
    background-size: 220% auto;
    animation: gold-shine 5s linear infinite;
    border: 1px solid rgba(179, 135, 40, 0.45);
    /* Same case as the nav pill: this gold gradient is pale in every theme and
       mode, so its ink has to stay dark in every one. */
    color: var(--ramp-ink, #16131b);
    border-radius: 0.7rem;
    padding: 0.3rem 0.6rem;
    flex: none;
  }
  .value strong {
    font-size: 1rem;
  }
  .value span {
    font-size: 0.68rem;
    opacity: 0.7;
    white-space: nowrap;
  }
  .desc {
    font-size: 0.85rem;
    opacity: 0.85;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .badges {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin-top: auto;
    padding-top: 0.2rem;
  }
  .badge {
    font-size: 0.75rem;
    background: rgba(120, 120, 160, 0.12);
    border-radius: 9999px;
    padding: 0.15rem 0.6rem;
  }
  .badge.skill-badge {
    background: rgba(59, 130, 246, 0.14);
  }
  .badge.role-badge {
    background: rgba(16, 185, 129, 0.14);
  }
  .badge.concierge {
    background: rgba(255, 0, 146, 0.12);
  }
  /* The card's provenance line sits between the link body and the actions,
     inset to the same gutter as the rest of the card. `:global` because the
     class is handed to TranslatedNote, which owns the element. */
  .card :global(.card-tnote) {
    padding: 0 0.85rem 0.4rem;
  }
  .card-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0 0.85rem 0.75rem;
    flex-wrap: wrap;
  }
  .mini {
    border: 1px solid rgba(179, 135, 40, 0.4);
    background: white;
    color: #2b2740;
    border-radius: 9999px;
    padding: 0.25rem 0.7rem;
    font-size: 0.78rem;
    cursor: pointer;
    text-decoration: none;
  }
  .join-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    border-radius: 1rem;
    padding: 1rem 1.25rem;
    border: 1px solid rgba(179, 135, 40, 0.4);
    background: linear-gradient(120deg, rgba(238, 232, 170, 0.5), rgba(255, 0, 146, 0.07));
  }
  .join-banner h2 {
    font-size: 1.05rem;
    font-weight: 700;
  }
  .join-banner p {
    font-size: 0.88rem;
    opacity: 0.8;
  }
  .banner-ctas {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  /* Shimmering gold accents (paused for prefers-reduced-motion) */
  @keyframes gold-shine {
    to {
      background-position: 220% center;
    }
  }
  @keyframes cta-glint {
    0%,
    55% {
      transform: translateX(-160%) skewX(-20deg);
    }
    100% {
      transform: translateX(420%) skewX(-20deg);
    }
  }
  .card {
    position: relative;
  }
  .card::before {
    content: '';
    position: absolute;
    inset-inline: 0;
    top: 0;
    height: 3px;
    background: linear-gradient(110deg, #bf953f, #fcf6ba, #b38728, #fbf5b7, #aa771c, #fbf5b7, #b38728, #fcf6ba, #bf953f);
    background-size: 250% auto;
    animation: gold-shine 6s linear infinite;
    z-index: 1;
    pointer-events: none;
  }
  .cta {
    position: relative;
    overflow: hidden;
  }
  .cta::after {
    content: '';
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    width: 45%;
    background: linear-gradient(120deg, transparent, rgba(252, 246, 186, 0.8), transparent);
    transform: translateX(-160%) skewX(-20deg);
    animation: cta-glint 4.5s ease-in-out infinite;
    pointer-events: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .card::before,
    .cta::after,
    .head h1::after,
    .value {
      animation: none;
    }
  }
</style>
