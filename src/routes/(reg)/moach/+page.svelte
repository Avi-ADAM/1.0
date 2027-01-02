<script lang="ts">
  import { t } from '$lib/translations';
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { idPr } from '$lib/stores/idPr.js';
  import EmptyDoors from '$lib/components/nav/EmptyDoors.svelte';
  interface Project {
    id: string;
    projectName: string;
    profilePic: string | null;
  }

  let { data }: { data: { projects: Project[] } } = $props();

  let query = $state('');

  const all = $derived((data.projects ?? []).filter(Boolean));
  const showSearch = $derived(all.length > 5);
  const shown = $derived.by(() => {
    const q = query.trim().toLowerCase();
    if (!q || !showSearch) return all;
    return all.filter((p) => (p.projectName ?? '').toLowerCase().includes(q));
  });

  /*
   * Personal theme: the rikmas orbit the member, the same picture the rikma's
   * own home draws (badge in the middle, everyone around it). The "+" for a
   * new rikma sits at the bottom of the outer ring.
   *
   * Everything is sized off the stage's measured width, so a circle never
   * drops below a size its name can be read at. Rings are spaced one circle
   * apart and hold what their circumference holds; a few rikmas take the
   * outer ring only, more open the inner ones. What the rings cannot hold
   * at that size flows on below as more circles, instead of shrinking all
   * of them into dots. Wide screens get an ellipse, a phone a circle.
   */
  let stageW = $state(0);

  type Placed = { project: Project; x: number; y: number; i: number };

  const orbit = $derived.by(() => {
    const W = stageW || 720;
    let H = W < 700 ? W : Math.round(W / 1.3);
    const d = Math.min(124, Math.max(70, W * 0.125));
    const hub = Math.min(180, Math.max(88, W * 0.19));
    const step = d * 1.1;
    const rMax = Math.min(W, H) / 2 - d / 2 - 4;
    const radii: number[] = [];
    for (let r = hub / 2 + d / 2 + 8; r <= rMax; r += step) radii.push(r);
    if (!radii.length) radii.push(Math.max(rMax, hub / 2 + d / 2));
    const caps = radii.map((r) => Math.max(1, Math.floor((2 * Math.PI * r) / (d * 1.12))));
    const capAll = caps.reduce((s, c) => s + c, 0);

    // One seat on the outer ring is the "+".
    const inOrbit = Math.min(shown.length, capAll - 1);
    const need = inOrbit + 1;
    // The fewest rings that hold them, taken from the outside in.
    let m = 1;
    while (m < radii.length && caps.slice(-m).reduce((s, c) => s + c, 0) < need) m++;
    const used = radii.slice(-m);
    const usedCaps = caps.slice(-m);
    const usedCap = usedCaps.reduce((s, c) => s + c, 0);
    const counts = usedCaps.map((c) => Math.floor((need * c) / usedCap));
    let left = need - counts.reduce((s, c) => s + c, 0);
    for (let k = counts.length - 1; left > 0; k = (k - 1 + counts.length) % counts.length) {
      counts[k]++;
      left--;
    }

    const stretch = W / H; // ellipse: wider than tall
    // A phone's few rings leave the square stage half empty: hug them.
    if (W < 700) H = Math.min(H, Math.ceil(2 * (used[used.length - 1] + d / 2 + 8)));
    const toX = (px: number) => 50 + (px / W) * 100;
    const toY = (px: number) => 50 + (px / H) * 100;
    const placed: Placed[] = [];
    let idx = 0;
    let plus = { x: 50, y: 50 };
    used.forEach((r, k) => {
      const outer = k === used.length - 1;
      const c = counts[k];
      // The outer ring starts at the bottom, where the "+" sits; inner rings stagger.
      const start = outer ? Math.PI / 2 : -Math.PI / 2 + (k % 2 ? Math.PI / c : 0);
      for (let j = 0; j < c; j++) {
        const a = start + (j * 2 * Math.PI) / c;
        const x = toX(r * stretch * Math.cos(a));
        const y = toY(r * Math.sin(a));
        if (outer && j === 0) {
          plus = { x, y };
          continue;
        }
        if (idx >= inOrbit) continue;
        placed.push({ project: shown[idx], x, y, i: idx });
        idx++;
      }
    });
    const tracks = used.map((r) => ({
      x: ((W / 2 - r * stretch) / W) * 100,
      y: ((H / 2 - r) / H) * 100
    }));
    return { H, d, hub, placed, plus, tracks, rest: shown.slice(inOrbit) };
  });

  onMount(() => {
    if ($idPr && $idPr !== 0) {
      goto(`/moach/${$idPr}`);
    }
  });

  function getImageUrl(url: string | null) {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
      return url;
    }
    const base = import.meta.env.VITE_URL || '';
    const cleanBase = base.endsWith('/') ? base.slice(0, -1) : base;
    const cleanUrl = url.startsWith('/') ? url : `/${url}`;
    return `${cleanBase}${cleanUrl}`;
  }
</script>

<svelte:head>
  <title>{$t('nav.room.rikmas')} · 1lev1</title>
</svelte:head>

<div
  class="alli bg-[radial-gradient(circle_at_50%,theme(colors.slate.400),theme(colors.slate.500)_10%,theme(colors.slate.600)_20%,theme(colors.slate.800),theme(colors.slate.900),#19031d)] business:bg-none"
></div>

<div class="frame">
  <h1
    class="text-barbi underline text-2xl decoration-lturk font-bold py-2 px-4 mb-4 text-center rounded-full business:no-underline business:text-surfaceInk business:text-start business:px-0"
  >
    {$t(all.length ? 'moach.list.choose' : 'nav.room.rikmas')}
  </h1>
  {#if !all.length}
    <div class="text-gold business:text-surfaceInk">
      <EmptyDoors
        text={$t('nav.related.noRikmasYet')}
        doors={[
          { href: '/hub/opportunities', name: $t('nav.room.chances') },
          { href: '/me?action=createproject', name: $t('nav.start.rikma') }
        ]}
      />
    </div>
  {/if}
  {#if showSearch}
    <div class="mb-4 flex flex-col items-center gap-1">
      <div class="relative w-full max-w-sm">
        <input
          type="search"
          bind:value={query}
          placeholder={$t('moach.list.search')}
          aria-label={$t('moach.list.search')}
          onkeydown={(e) => e.key === 'Escape' && (query = '')}
          class="search w-full rounded-full border-2 border-barbi/70 focus:border-gold bg-slate-900/60 text-gold placeholder:text-barbi/70 business:border-surfaceLine business:focus:border-barbi business:bg-surface business:text-surfaceInk business:placeholder:text-surfaceMuted py-2 ps-4 pe-10 outline-none transition-colors"
        />
        {#if query}
          <button
            type="button"
            onclick={() => (query = '')}
            title={$t('moach.list.clearSearch')}
            aria-label={$t('moach.list.clearSearch')}
            class="absolute inset-y-0 end-3 flex items-center text-barbi hover:text-gold"
          >
            <svg
              class="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        {/if}
      </div>
      {#if query.trim()}
        <span class="text-xs text-barbi/80">
          {$t('moach.list.showing', { count: shown.length, total: all.length })}
        </span>
      {/if}
    </div>
  {/if}

  <!-- Personal: the orbit, and what it cannot hold flowing on below. -->
  {#snippet face(project: Project)}
    {#if project.profilePic}
      <img class="pic" src={getImageUrl(project.profilePic)} alt="" />
    {:else}
      <span class="initial" aria-hidden="true">{project.projectName.charAt(0).toUpperCase()}</span>
    {/if}
    <span class="name" dir="auto">{project.projectName}</span>
  {/snippet}
  <div class="theme-personal-only personal" style="--d:{orbit.d}px;--hub:{orbit.hub}px">
    <div class="stage" bind:clientWidth={stageW} style="height:{orbit.H}px">
      {#each orbit.tracks as tr, k (k)}
        <span class="track" style="inset:{tr.y}% {tr.x}%" aria-hidden="true"></span>
      {/each}
      <div class="hub">
        <span class="hub-title">{$t('moach.list.myProjects')}</span>
        <span class="hub-count">{$t('moach.list.count', { count: all.length })}</span>
      </div>
      {#each orbit.placed as p (p.project.id)}
        <a
          href="/moach/{p.project.id}"
          class="orb"
          style="left:{p.x}%;top:{p.y}%;--i:{p.i}"
          title={p.project.projectName}
          onclick={() => idPr.set(p.project.id)}
        >
          {@render face(p.project)}
        </a>
      {/each}
      <a
        href="/me?action=createproject"
        class="orb new"
        style="left:{orbit.plus.x}%;top:{orbit.plus.y}%;--i:0"
        title={$t('moach.list.createNew')}
        aria-label={$t('moach.list.createNew')}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </a>
      {#if all.length && shown.length === 0}
        <p class="empty text-barbi">{$t('moach.list.noMatch')}</p>
      {/if}
    </div>
    {#if orbit.rest.length}
      <div class="flow">
        {#each orbit.rest as project, j (project.id)}
          <a
            href="/moach/{project.id}"
            class="orb"
            style="--i:{Math.min(j, 20)}"
            title={project.projectName}
            onclick={() => idPr.set(project.id)}
          >
            {@render face(project)}
          </a>
        {/each}
      </div>
    {/if}
  </div>

  <!-- Business: the same rikmas, as plain cards. -->
  <ul class="theme-business-only cards">
    {#each shown as project (project.id)}
      <li>
        <a href="/moach/{project.id}" class="card" onclick={() => idPr.set(project.id)}>
          {#if project.profilePic}
            <img src={getImageUrl(project.profilePic)} alt="" />
          {:else}
            <span class="letter" aria-hidden="true">{project.projectName.charAt(0).toUpperCase()}</span>
          {/if}
          <span class="called" dir="auto">{project.projectName}</span>
        </a>
      </li>
    {/each}
    {#if all.length && shown.length === 0}
      <li class="text-surfaceMuted py-4">{$t('moach.list.noMatch')}</li>
    {/if}
    <li>
      <a href="/me?action=createproject" class="card start">
        <span class="letter" aria-hidden="true">+</span>
        <span class="called">{$t('moach.list.createNew')}</span>
      </a>
    </li>
  </ul>
</div>

<style>
  /* the browser's own clear affordance — we render our own */
  .search::-webkit-search-cancel-button,
  .search::-webkit-search-decoration {
    -webkit-appearance: none;
    appearance: none;
  }

  .alli {
    z-index: -1;
    min-width: 100vw;
    min-height: 100vh;
    position: fixed;
    top: 0;
    inset-inline-end: 0;
  }

  /* Theme switch in CSS, not `{#if $theme}`: the class is on <html> from the
     server (hooks.server.js stamps %themeclass%), so the right half paints on
     the first frame. Same pattern as moach/[projectId]/create. */
  .theme-business-only {
    display: none;
  }
  :global(html.business) .theme-personal-only {
    display: none;
  }
  :global(html.business) .theme-business-only {
    display: grid;
  }
  .frame {
    margin: 1rem 0.5rem;
  }
  :global(html.business) .frame {
    max-width: 60rem;
    margin: 0 auto;
    padding: 1.25rem 1rem;
  }

  /* ---- Business: cards ---- */
  .cards {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
    gap: 0.75rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .card {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 4rem;
    padding: 0.75rem 1rem;
    border: 1px solid var(--surface-line);
    border-radius: 1rem;
    background: var(--surface);
    color: var(--surface-ink);
    text-decoration: none;
  }
  .card:hover {
    border-color: var(--surface-accent);
  }
  .card:focus-visible {
    outline: 3px solid var(--surface-accent);
    outline-offset: 2px;
  }
  .card img,
  .letter {
    flex: none;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 50%;
  }
  .card img {
    object-fit: cover;
  }
  .letter {
    display: grid;
    place-items: center;
    background: color-mix(in srgb, var(--surface-accent) 12%, transparent);
    color: var(--surface-accent);
    font-weight: 700;
  }
  .called {
    min-width: 0;
    font-weight: 600;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
  .start {
    border-style: dashed;
    background: none;
    color: var(--surface-accent);
  }

  /* ---- Personal: the orbit ---- */
  .personal {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.5rem;
    padding-bottom: 8rem;
  }
  .stage {
    position: relative;
    width: min(100%, 980px);
  }
  .flow {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.75rem;
    width: min(100%, 980px);
  }
  .flow .orb {
    position: relative;
    translate: none;
  }
  .track {
    position: absolute;
    border-radius: 50%;
    border: 1.5px dashed rgb(238 232 170 / 0.3);
    pointer-events: none;
  }
  .hub {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    width: var(--hub);
    aspect-ratio: 1;
    border-radius: 50%;
    border: 3px solid #eee8aa;
    background: radial-gradient(circle at 35% 30%, #ff4d9e, #c8155f 60%, #574010);
    box-shadow: 0 0 30px rgb(255 0 146 / 0.5);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    text-align: center;
    padding: 0.5rem;
  }
  .hub-title {
    font-weight: 700;
    color: #fff;
    font-size: calc(var(--hub) * 0.12);
    line-height: 1.1;
  }
  .hub-count {
    color: #fbcfe8;
    font-size: max(0.7rem, calc(var(--hub) * 0.08));
  }
  .orb {
    position: absolute;
    width: var(--d);
    aspect-ratio: 1;
    translate: -50% -50%;
    padding: 0;
    border: 2px solid #ff0092;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #fcf6ba, #eee8aa 45%, #bf953f);
    box-shadow:
      0 4px 18px rgb(240 46 170 / 0.45),
      inset 1px 1px 0 rgb(255 255 255 / 0.9);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.2rem;
    text-decoration: none;
    overflow: hidden;
    animation: orb-in 0.45s cubic-bezier(0.4, 0, 0.2, 1) backwards;
    animation-delay: calc(var(--i) * 40ms);
    transition:
      scale 0.3s cubic-bezier(0.4, 0, 0.2, 1),
      box-shadow 0.3s;
    z-index: 1;
  }
  .orb:hover,
  .orb:focus-visible {
    scale: 1.1;
    z-index: 2;
    box-shadow:
      0 0 22px rgb(255 0 146 / 0.6),
      0 0 44px rgb(238 232 170 / 0.35);
  }
  .orb:focus-visible {
    outline: 3px solid #eee8aa;
    outline-offset: 3px;
  }
  .initial {
    font-weight: 700;
    color: #c8155f;
    font-size: calc(var(--d) * 0.24);
    line-height: 1;
  }
  .pic {
    width: 38%;
    aspect-ratio: 1;
    border-radius: 50%;
    object-fit: cover;
    box-shadow: 0 0 0 2px rgb(238 232 170 / 0.8);
  }
  .name {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    max-width: 80%;
    color: #574010;
    font-weight: 700;
    font-size: max(10px, calc(var(--d) * 0.115));
    line-height: 1.15;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .orb.new {
    border-style: dashed;
    background: rgb(255 0 146 / 0.14);
    color: #ff0092;
    box-shadow: none;
  }
  .orb.new svg {
    width: 34%;
    height: 34%;
  }
  .empty {
    position: absolute;
    left: 50%;
    top: 72%;
    transform: translateX(-50%);
    white-space: nowrap;
  }
  @keyframes orb-in {
    from {
      opacity: 0;
      scale: 0.6;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .orb {
      animation: none;
      transition: none;
    }
  }
</style>
