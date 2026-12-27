<script lang="ts">
  import { reportable } from '$lib/report/targets';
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
  import { isBusiness } from '$lib/stores/theme';
  import { onMount, tick } from 'svelte';
  import '$lib/components/discovery/board.css';

  let { data } = $props();

  type ProductCard = (typeof data.products)[number];

  // UGC translation (PLAN_UGC_TRANSLATION §4, §7.1) — the product's name, and
  // the rikma's name when a rikma is the seller. A personal seller is a person,
  // whose name is transliterated rather than translated (§4.3) — the loader
  // does not look it up, so it renders as written.
  const tr = pageTranslations(() => data, () => $locale);
  const cardHit = (p: ProductCard) =>
    tr.firstReal(p.name, p.personal ? null : p.sellerName);

  let search = $state('');
  let filter = $state<'all' | 'rikma' | 'personal'>('all');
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

  const filtered = $derived.by(() => {
    const q = search.trim().toLowerCase();
    return data.products.filter((p: ProductCard) => {
      if (filter === 'rikma' && p.personal) return false;
      if (filter === 'personal' && !p.personal) return false;
      if (!q) return true;
      return [p.name, p.sellerName, p.projectName, p.hint, ...p.categories]
        .some((s) => (s ?? '').toLowerCase().includes(q));
    });
  });

  /** Same products as demand-map points (kind/href match the map layer). */
  const mapLayers = $derived.by<MapLayer[]>(() => [
    {
      id: 'products',
      color: LAYER_COLORS.products,
      items: filtered
        .filter((p: ProductCard) => p.lat !== null)
        .map(
          (p: ProductCard): MapItem => ({
            id: p.id,
            kind: 'product',
            lat: p.lat,
            lng: p.lng,
            radius: p.radius,
            title: p.name,
            hint: p.hint,
            isOnline: p.isOnline,
            concierge: false,
            href: `/gift/${p.id}`,
            meta: { price: p.price, personal: p.personal, sellerName: p.sellerName }
          })
        )
    }
  ]);

  const locatedCount = $derived(mapLayers[0].items.length);

  async function pickOnMap(p: ProductCard) {
    if (!mapMounted) {
      mapOpen = true;
      await tick();
    }
    const item = mapLayers[0].items.find((i) => i.id === p.id);
    if (item) {
      selected = item;
      mapComponent?.flyTo(item);
      if (!$isBusiness) document.getElementById('board-map')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  /** Deep link into the demand map with only the products layer visible. */
  function demandHref(p: ProductCard | null): string {
    const base = '/demand?off=wishes,maagadim,offers';
    return p && p.lat !== null ? `${base}&c=${p.lng},${p.lat},12` : base;
  }
</script>

<Head
  url={page.url.href}
  title={$t('discover.products_title')}
  description={$t('discover.products_subtitle')}
/>

<div class="directory board" dir={$isRtl ? 'rtl' : 'ltr'}>
  <header class="head">
    <div class="navrow">
      <DiscoveryNav current="products" isLoggedIn={data.isLoggedIn} />
      <ShareLink
        path="/gift"
        title={$t('discover.products_title')}
        desc={$t('ui.share.products')}
      />
    </div>
    <div class="title-paper">
      <h1>{$t('discover.products_title')}</h1>
      <p class="sub">{$t('discover.products_subtitle')}</p>
    </div>

    <div class="controls">
      <input
        type="search"
        placeholder={$t('discover.products_search_ph')}
        bind:value={search}
      />
      <div class="filter-chips" role="group" aria-label={$t('discover.products_title')}>
        <button class:active={filter === 'all'} onclick={() => (filter = 'all')}>
          {$t('discover.filter_all')} <span class="count">{data.products.length}</span>
        </button>
        <button class:active={filter === 'rikma'} onclick={() => (filter = 'rikma')}>
          <EntityIcon kind="rikma" size={14} /> {$t('discover.filter_rikma_products')}
        </button>
        <button class:active={filter === 'personal'} onclick={() => (filter = 'personal')}>
          <EntityIcon kind="person" size={14} /> {$t('discover.filter_personal_products')}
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
  </header>

  {#if locatedCount > 0 && mapMounted}
    <div class="map-wrap" class:open={mapOpen} id="board-map">
      <DiscoveryMap
        bind:this={mapComponent}
        layers={mapLayers}
        visibleLayerIds={['products']}
        height="min(44vh, 380px)"
        onSelect={(item) => (selected = item)}
      />
      {#if selected}
        <aside class="selected-card" aria-live="polite">
          <div class="card-head">
            <EntityIcon kind="product" size={17} />
            <strong>{selected.title}</strong>
            <button class="close" onclick={() => (selected = null)} aria-label="✕">✕</button>
          </div>
          {#if selected.hint}
            <p class="hint"><EntityIcon kind="place" size={13} /> {selected.hint}</p>
          {/if}
          <a class="cta" href={selected.href}>{$t('discover.products_view')}</a>
        </aside>
      {/if}
      <p class="map-note">
        <a href={demandHref(null)}><EntityIcon kind="map" size={14} /> {$t('discover.to_full_map')}</a>
      </p>
    </div>
  {/if}

  {#if filtered.length === 0}
    <p class="empty">{$t('discover.products_empty')}</p>
  {/if}

  <ul class="cards polaroids">
    {#each filtered as p (p.id)}
      <li class="card" {...reportable('matanot', p.id)}>
        <a class="card-link" href={`/gift/${p.id}`}>
          {#if p.picUrl}
            <img src={p.picUrl} alt="" loading="lazy" />
          {:else}
            <div class="pic-fallback"><EntityIcon kind="product" size={28} /></div>
          {/if}
          <div class="card-body">
            <h2><Translated text={p.name} hit={tr.hitFor(p.name)} showNote={false} /></h2>
            {#if p.sellerName}
              <p class="place">
                <EntityIcon kind={p.personal ? 'person' : 'rikma'} size={13} />
                {$t('discover.products_by')}
                {#if p.personal}
                  {p.sellerName}
                {:else}
                  <Translated text={p.sellerName} hit={tr.hitFor(p.sellerName)} showNote={false} />
                {/if}
              </p>
            {/if}
            {#if p.hint}
              <p class="place"><EntityIcon kind="place" size={13} /> {p.hint}</p>
            {/if}
            <div class="badges">
              <!-- A quote product has no number: never print its stored 0 ($lib/products/priceTag). -->
              <span class="badge price" class:quote={p.priceTag.kind === 'quote'}>
                <EntityIcon kind="money" size={13} />
                {#if p.priceTag.kind === 'fixed'}
                  <Money amount={p.priceTag.amount} currency={p.currency} />
                {:else if p.priceTag.kind === 'estimated'}
                  {$t('discover.price_about')} <Money amount={p.priceTag.amount} currency={p.currency} />
                {:else if p.priceTag.kind === 'range'}
                  <Money amount={p.priceTag.min} currency={p.currency} />–<Money amount={p.priceTag.max} currency={p.currency} />
                {:else}
                  {$t('discover.price_quote')}
                {/if}
              </span>
              {#if p.personal}
                <span class="badge">{$t('discover.filter_personal_products')}</span>
              {/if}
              {#each p.categories.slice(0, 2) as c (c)}
                <span class="badge">{c}</span>
              {/each}
            </div>
          </div>
        </a>
        <TranslatedNote hit={cardHit(p)} class="card-tnote" />
        <div class="card-actions">
          {#if p.projectId && !p.personal}
            <a class="mini" href={`/project/${p.projectId}`}><EntityIcon kind="rikma" size={13} /> {$t('discover.to_project')}</a>
          {/if}
          {#if p.lat !== null}
            <button class="mini" onclick={() => pickOnMap(p)}><EntityIcon kind="place" size={13} /> {$t('discover.show_here')}</button>
          {/if}
        </div>
      </li>
    {/each}
  </ul>

  <aside class="join-banner">
    <div>
      <h2>{$t('discover.concierge_title')}</h2>
      <p>{$t('discover.concierge_sub')}</p>
    </div>
    <div class="banner-ctas">
      <a class="cta" href="/wish/new"><EntityIcon kind="wish" size={14} /> {$t('discover.concierge_cta')}</a>
      {#if !data.isLoggedIn}
        <!-- On the products directory the guest worth inviting is the one with a product. -->
        <a class="cta ghost" href="/join/supplier">{$t('discover.gift_supplier_cta')}</a>
      {/if}
    </div>
  </aside>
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
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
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
    height: 8rem;
    object-fit: cover;
  }
  .pic-fallback {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 2.4rem;
    background: linear-gradient(120deg, #fcf6ba, #eee8aa);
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
  .badges {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin-top: auto;
    padding-top: 0.35rem;
  }
  .badge {
    font-size: 0.75rem;
    background: rgba(120, 120, 160, 0.12);
    border-radius: 9999px;
    padding: 0.15rem 0.6rem;
  }
  .badge.price {
    background: linear-gradient(110deg, rgba(252, 246, 186, 0.95), rgba(238, 232, 170, 0.75), rgba(191, 149, 63, 0.4), rgba(238, 232, 170, 0.75), rgba(252, 246, 186, 0.95));
    background-size: 220% auto;
    animation: gold-shine 5s linear infinite;
    border: 1px solid rgba(179, 135, 40, 0.45);
    /* Same case as the nav pill: this gold gradient is pale in every theme and
       mode, so its ink has to stay dark in every one. */
    color: var(--ramp-ink, #16131b);
    font-weight: 700;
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
    .head h1::after,
    .badge.price {
      animation: none;
    }
  }
</style>
