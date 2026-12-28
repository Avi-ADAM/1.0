<script lang="ts">
  import { reportable } from '$lib/report/targets';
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
  import CellCluster from '$lib/components/discovery/CellCluster.svelte';
  import { isBusiness } from '$lib/stores/theme';
  import { onMount, tick } from 'svelte';
  import '$lib/components/discovery/tissue.css';

  let { data } = $props();

  type ProjectCard = (typeof data.projects)[number];

  // UGC translation (PLAN_UGC_TRANSLATION §4, §7.1) — the rikma's name and the
  // card's excerpt, with one provenance line per card.
  const tr = pageTranslations(() => data, () => $locale);

  let search = $state('');
  let filter = $state<'all' | 'missions' | 'products'>('all');
  let selected = $state<MapItem | null>(null);
  let mapComponent = $state<ReturnType<typeof DiscoveryMap>>();

  // The personal theme shows this directory as living tissue (tissue.css):
  // every rikma a cluster of its partners' cells, the map folded away until
  // asked for. Business keeps the page as it was, map open. Same mounting rule
  // as the missions board: the server render keeps the map (the store cannot
  // know the request's theme there) and CSS hides it on the tissue view.
  let mapOpen = $state(false);
  let hydrated = $state(false);
  onMount(() => (hydrated = true));
  const mapMounted = $derived(!hydrated || $isBusiness || mapOpen);
  /** The drawing and logo ring exist only on the tissue view — unmounted on
   *  business once hydrated, so its partners' photos are never fetched there. */
  const tissueView = $derived(!hydrated || !$isBusiness);

  const filtered = $derived.by(() => {
    const q = search.trim().toLowerCase();
    return data.projects.filter((p: ProjectCard) => {
      if (filter === 'missions' && p.openMissionsCount + p.openResourcesCount === 0) return false;
      if (filter === 'products' && p.productsCount === 0) return false;
      if (!q) return true;
      return [p.name, p.description, p.city, p.hint]
        .some((s) => (s ?? '').toLowerCase().includes(q));
    });
  });

  /** The same rikmot as map points — public entities, locations shown as-is. */
  const mapLayers = $derived.by<MapLayer[]>(() => [
    {
      id: 'projects',
      color: LAYER_COLORS.projects,
      items: filtered
        .filter((p: ProjectCard) => p.lat !== null)
        .map(
          (p: ProjectCard): MapItem => ({
            id: p.id,
            kind: 'project',
            lat: p.lat,
            lng: p.lng,
            radius: p.radius,
            title: p.name,
            hint: p.hint ?? p.city,
            isOnline: false,
            concierge: false,
            href: `/project/${p.id}`,
            meta: { membersCount: p.membersCount }
          })
        )
    }
  ]);

  const locatedCount = $derived(mapLayers[0].items.length);

  async function pickOnMap(p: ProjectCard) {
    if (!mapMounted) {
      mapOpen = true;
      await tick();
    }
    const item = mapLayers[0].items.find((i) => i.id === p.id);
    if (item) {
      selected = item;
      mapComponent?.flyTo(item);
      if (!$isBusiness) document.getElementById('tissue-map')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  /** Deep link into the demand map, centered on the rikma, supply lens —
   *  its open missions/resources are exactly the supply-lens layers. */
  function demandHref(p: ProjectCard): string {
    const base = '/demand?lens=supply';
    return p.lat !== null ? `${base}&c=${p.lng},${p.lat},12` : base;
  }

  /** "3 days ago" / "2 months ago" in the reader's language — the list is
   *  sorted by this, so the card says it (PLAN_CONVERSION_FUNNEL C0.6). */
  function sinceLabel(iso: string): string {
    const days = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 86_400_000));
    const rtf = new Intl.RelativeTimeFormat($locale || 'he', { numeric: 'auto' });
    if (days < 30) return rtf.format(-days, 'day');
    if (days < 365) return rtf.format(-Math.floor(days / 30), 'month');
    return rtf.format(-Math.floor(days / 365), 'year');
  }
</script>

<Head
  url={page.url.href}
  title={$t('discover.projects_title')}
  description={$t('discover.projects_subtitle')}
/>

<div class="directory tissue" dir={$isRtl ? 'rtl' : 'ltr'}>
  <header class="head">
    <div class="navrow">
      <DiscoveryNav current="projects" isLoggedIn={data.isLoggedIn} />
      <ShareLink
        path="/project"
        title={$t('discover.projects_title')}
        desc={$t('ui.share.projects')}
      />
    </div>
    <div class="tissue-head">
      <div class="tissue-intro">
        <span class="tissue-only kicker">{$t('discover.tissue_kicker')}</span>
        <h1>{$t('discover.projects_title')}</h1>
        <p class="sub">{$t('discover.projects_subtitle')}</p>
        <p class="tissue-only explainer">{$t('discover.tissue_explainer')}</p>
        <ul class="tissue-only legend">
          <li>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" fill="rgba(238,232,170,.16)" stroke="#eee8aa" stroke-width="1.5" /><circle cx="9" cy="9" r="3" fill="#f0c040" /></svg>
            {$t('discover.legend_cell')}
          </li>
          <li>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" fill="#2a2520" stroke="#fbcfe8" stroke-width="1.5" /><circle cx="9" cy="7" r="2.4" fill="#c9bfb0" /><path d="M4.6 13.6a4.4 3.6 0 0 1 8.8 0z" fill="#c9bfb0" /></svg>
            {$t('discover.legend_photo')}
          </li>
          <li>
            <svg width="30" height="10" viewBox="0 0 30 10" aria-hidden="true"><line x1="1" y1="5" x2="29" y2="5" stroke="#ff4d9e" stroke-width="2" stroke-dasharray="4 3" stroke-linecap="round" /></svg>
            {$t('discover.legend_thread')}
          </li>
          <li>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" fill="none" stroke="#ff0092" stroke-width="1.5" stroke-dasharray="3 2.5" /><path d="M9 5.5v7M5.5 9h7" stroke="#ff4d9e" stroke-width="1.5" stroke-linecap="round" /></svg>
            {$t('discover.legend_open')}
          </li>
        </ul>
      </div>
      <svg class="tissue-only hero-net" viewBox="0 0 440 240" aria-hidden="true">
        <g stroke="#ff4d9e" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round" fill="none" opacity=".75">
          <path d="M80 70 Q140 40 200 80" /><path d="M200 80 Q260 50 330 70" /><path d="M200 80 Q190 130 220 170" /><path d="M80 70 Q90 130 130 170" /><path d="M130 170 Q175 190 220 170" /><path d="M330 70 Q360 120 330 175" /><path d="M220 170 Q275 195 330 175" /><path d="M330 70 Q380 40 410 60" />
        </g>
        <path d="M330 175 Q370 205 400 200" stroke="#ff0092" stroke-width="1.5" stroke-dasharray="3 4" fill="none" opacity=".6" />
        <circle cx="80" cy="70" r="22" fill="rgba(238,232,170,.12)" stroke="#eee8aa" stroke-width="1.5" /><circle cx="80" cy="70" r="8" fill="#f0c040" />
        <circle cx="200" cy="80" r="28" fill="rgba(251,207,232,.12)" stroke="#fbcfe8" stroke-width="1.5" /><circle cx="200" cy="80" r="10" fill="#ff4d9e" />
        <circle cx="330" cy="70" r="22" fill="rgba(204,251,241,.10)" stroke="#ccfbf1" stroke-width="1.5" /><circle cx="330" cy="70" r="8" fill="#49f3df" />
        <circle cx="130" cy="170" r="20" fill="rgba(251,207,232,.12)" stroke="#fbcfe8" stroke-width="1.5" /><circle cx="130" cy="170" r="7" fill="#ff4d9e" />
        <circle cx="220" cy="170" r="24" fill="rgba(238,232,170,.12)" stroke="#eee8aa" stroke-width="1.5" /><circle cx="220" cy="170" r="9" fill="#f0c040" />
        <circle cx="330" cy="175" r="20" fill="rgba(238,232,170,.12)" stroke="#eee8aa" stroke-width="1.5" /><circle cx="330" cy="175" r="7" fill="#f0c040" />
        <circle cx="410" cy="60" r="14" fill="rgba(204,251,241,.10)" stroke="#ccfbf1" stroke-width="1.5" /><circle cx="410" cy="60" r="5" fill="#49f3df" />
        <circle cx="400" cy="200" r="16" fill="none" stroke="#ff0092" stroke-width="1.5" stroke-dasharray="3 3" /><path d="M400 193v14M393 200h14" stroke="#ff4d9e" stroke-width="1.5" stroke-linecap="round" />
      </svg>
    </div>

    <div class="controls">
      <input
        type="search"
        placeholder={$t('discover.projects_search_ph')}
        bind:value={search}
      />
      <div class="filter-chips" role="group" aria-label={$t('discover.projects_title')}>
        <button class:active={filter === 'all'} onclick={() => (filter = 'all')}>
          {$t('discover.filter_all')} <span class="count">{data.projects.length}</span>
        </button>
        <button class:active={filter === 'missions'} onclick={() => (filter = 'missions')}>
          <EntityIcon kind="mission" size={14} /> {$t('discover.filter_with_missions')}
        </button>
        <button class:active={filter === 'products'} onclick={() => (filter = 'products')}>
          <EntityIcon kind="product" size={14} /> {$t('discover.filter_with_products')}
        </button>
      </div>
      {#if locatedCount > 0}
        <button
          type="button"
          class="board-map-toggle"
          aria-expanded={mapOpen}
          aria-controls="tissue-map"
          onclick={() => (mapOpen = !mapOpen)}
        >
          <EntityIcon kind="map" size={15} />
          {mapOpen ? $t('discover.board_map_close') : $t('discover.board_map_open')}
        </button>
      {/if}
    </div>
  </header>

  {#if locatedCount > 0 && mapMounted}
    <div class="map-wrap" class:open={mapOpen} id="tissue-map">
      <DiscoveryMap
        bind:this={mapComponent}
        layers={mapLayers}
        visibleLayerIds={['projects']}
        height="min(44vh, 380px)"
        onSelect={(item) => (selected = item)}
      />
      {#if selected}
        <aside class="selected-card" aria-live="polite">
          <div class="card-head">
            <EntityIcon kind="rikma" size={17} />
            <strong>{selected.title}</strong>
            <button class="close" onclick={() => (selected = null)} aria-label="✕">✕</button>
          </div>
          {#if selected.hint}
            <p class="hint"><EntityIcon kind="place" size={13} /> {selected.hint}</p>
          {/if}
          <a class="cta" href={selected.href}>{$t('discover.projects_visit')}</a>
        </aside>
      {/if}
      <p class="map-note">
        <a href="/demand"><EntityIcon kind="map" size={14} /> {$t('discover.to_full_map')}</a>
      </p>
    </div>
  {/if}

  {#if filtered.length === 0}
    <p class="empty">{$t('discover.projects_empty')}</p>
  {/if}

  <ul class="cards">
    {#each filtered as p, i (p.id)}
      <li class="card" {...reportable('project', p.id)}>
        <a class="card-link" href={`/project/${p.id}`}>
          {#if p.picUrl}
            <img class="cover" src={p.picUrl} alt="" loading="lazy" />
          {:else}
            <div class="pic-fallback" aria-hidden="true">{p.name.slice(0, 1)}</div>
          {/if}
          {#if tissueView}
          <div class="tissue-only cluster-wrap">
            <CellCluster
              pics={p.memberPics ?? []}
              membersCount={p.membersCount}
              open={p.openMissionsCount + p.openResourcesCount > 0}
              seed={i}
            />
          </div>
          {/if}
          <div class="card-body">
            <div class="title-row">
              {#if tissueView}
              <span class="tissue-only rikma-logo" aria-hidden="true">
                {#if p.picUrl}
                  <img src={p.picUrl} alt="" loading="lazy" decoding="async" />
                {:else}
                  <span class="initial">{p.name.slice(0, 1)}</span>
                {/if}
              </span>
              {/if}
              <h2><Translated text={p.name} hit={tr.hitFor(p.name)} showNote={false} /></h2>
            </div>
            {#if p.city || p.hint}
              <p class="place"><EntityIcon kind="place" size={13} /> {p.city ?? p.hint}</p>
            {/if}
            {#if p.description}
              <p class="desc">
                <Translated text={p.description} hit={tr.hitFor(p.description)} showNote={false} />
              </p>
            {/if}
            <div class="badges">
              <span class="badge"><EntityIcon kind="members" size={13} /> {p.membersCount} {$t('discover.projects_members')}</span>
              {#if p.openMissionsCount}
                <span class="badge hot"><EntityIcon kind="mission" size={13} /> {p.openMissionsCount} {$t('discover.projects_open_missions')}</span>
              {/if}
              {#if p.openResourcesCount}
                <span class="badge hot"><EntityIcon kind="resource" size={13} /> {p.openResourcesCount} {$t('discover.projects_open_resources')}</span>
              {/if}
              {#if p.productsCount}
                <span class="badge"><EntityIcon kind="product" size={13} /> {p.productsCount} {$t('discover.projects_products')}</span>
              {/if}
            </div>
            {#if p.lastActiveAt}
              <p class="active">
                <time datetime={p.lastActiveAt}>{$t('discover.projects_last_active', { when: sinceLabel(p.lastActiveAt) })}</time>
              </p>
            {/if}
          </div>
        </a>
        <TranslatedNote hit={tr.firstReal(p.name, p.description)} class="card-tnote" />
        <div class="card-actions">
          <a class="mini" href={demandHref(p)}><EntityIcon kind="map" size={13} /> {$t('discover.on_demand_map')}</a>
          {#if p.lat !== null}
            <button class="mini" onclick={() => pickOnMap(p)}><EntityIcon kind="place" size={13} /> {$t('discover.show_here')}</button>
          {/if}
        </div>
      </li>
    {/each}
  </ul>

  {#if !data.isLoggedIn}
    <aside class="join-banner">
      <div>
        <h2>{$t('discover.join_banner_title')}</h2>
        <p>{$t('discover.join_banner_sub')}</p>
      </div>
      <div class="banner-ctas">
        <a class="cta" href="/signup">{$t('discover.join_banner_cta')}</a>
        <a class="cta ghost" href="/wish/new"><EntityIcon kind="wish" size={14} /> {$t('discover.concierge_cta')}</a>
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
       so it measured 1.6:1. --text flips together with --bg in all three
       palettes; the gold accent the heading wants is still carried by the
       ::after underline below. */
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
  .filter-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .filter-chips button {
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
  .cta.ghost {
    background: transparent;
    color: var(--barbi-pink, #ff0092);
    border: 1px solid var(--barbi-pink, #ff0092);
  }
  .empty {
    font-size: 0.9rem;
    opacity: 0.65;
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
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
    text-decoration: none;
    color: inherit;
  }
  .card img,
  .pic-fallback {
    width: 100%;
    height: 8.5rem;
    object-fit: cover;
  }
  .pic-fallback {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 2.4rem;
    font-weight: 700;
    color: white;
    background: linear-gradient(120deg, #bf953f, #ff0092);
  }
  .card-body {
    padding: 0.75rem 0.85rem;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    flex: 1;
  }
  .card-body h2 {
    font-size: 1.05rem;
    font-weight: 700;
  }
  .place {
    font-size: 0.8rem;
    opacity: 0.7;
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
    padding-top: 0.35rem;
  }
  .active {
    font-size: 0.75rem;
    opacity: 0.7;
    margin-top: 0.35rem;
  }
  .badge {
    font-size: 0.75rem;
    background: rgba(120, 120, 160, 0.12);
    border-radius: 9999px;
    padding: 0.15rem 0.6rem;
  }
  .badge.hot {
    background: rgba(59, 130, 246, 0.14);
  }
  /* The card's provenance line, inset to the card body's gutter. `:global`
     because the class is handed to TranslatedNote. */
  .card :global(.card-tnote) {
    padding: 0 0.85rem 0.4rem;
  }
  .card-actions {
    display: flex;
    gap: 0.5rem;
    padding: 0 0.85rem 0.75rem;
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
    .head h1::after {
      animation: none;
    }
  }
</style>
