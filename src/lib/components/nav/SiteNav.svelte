<!--
  The site's menu (docs/inprogress/PLAN_TWO_SIDES.md §4): four sides, the rooms of the side you
  are on, the plus, and "all pages". Mounted once, by the root layout.

  One markup in two looks. What differs between Personal and Business is the style block at the
  bottom alone, chosen by the classes on <html>; the jewel pictures belong to Personal, so
  Business never downloads them.
-->
<script module lang="ts">
  /** Pages that keep an action of their own at the bottom get the small form (§4.2). */
  const SMALL_ON =
    /^\/\((?:reg|regandnon)\)\/(?:concierge\/.+|wish(?:\/|$)|moach\/\[projectId\]\/sales\/manage(?:\/|$))/;
  const SMALL_H = '3.25rem';
  /** Who signed in before this menu existed hears once where everything went. */
  const RENEWED = Date.UTC(2027, 1, 1);
  const SEEN = 'navSeen';
  const FOLDED = 'navfold';
</script>

<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { afterNavigate } from '$app/navigation';
  import { navigating, page } from '$app/state';
  import { t } from '$lib/translations';
  import { track } from '$lib/analytics/track.js';
  import { idPr } from '$lib/stores/idPr';
  import { theme } from '$lib/stores/theme';
  import { plainPath, roomKey, sideKey, sidesFor, type Place, type Side } from '$lib/nav/siteMap';
  import { nav, placeNow } from '$lib/nav/state.svelte';
  import NavIcon from './NavIcon.svelte';
  import NavSheet from './NavSheet.svelte';
  import PlusSheet from './PlusSheet.svelte';
  import AllPages from './AllPages.svelte';
  import SideColumn from './SideColumn.svelte';
  import Stone from './Stone.svelte';

  interface Props {
    /** Signed in: the rooms of a member. Otherwise the public ones. */
    member?: boolean;
    uid?: string | number | false | null;
    /** On a wide screen the member chose the bar over the column (a cookie, so the server knows). */
    folded?: boolean;
  }
  let { member = false, uid = null, folded: wasFolded = false }: Props = $props();

  let root = $state<HTMLElement>();
  let dock = $state<HTMLElement>();
  let row = $state<HTMLElement>();

  const sides = $derived(sidesFor(member));
  const place = $derived(placeNow(member, navigating.to?.url));
  const rooms = $derived(sides.find((s) => s.id === place?.side)?.rooms ?? []);
  /** The public home has a menu of its own at the top. */
  const front = $derived(!member && plainPath(page.url.pathname) === '/');
  const hasRow = $derived(rooms.length > 1 && !front);

  const keepsSmall = $derived(SMALL_ON.test(page.route.id ?? ''));
  let spread = $state(false);
  const small = $derived(keepsSmall && !spread && !nav.open);
  const away = $derived(nav.rowAway && !nav.open);

  let folded = $state(untrack(() => wasFolded));
  const wide = new MediaQuery('min-width: 1280px', false);
  /** In the markup whenever it may show: the width decides, in CSS, so nothing jumps on load. */
  const column = $derived(member && !folded);

  function fold(to: boolean) {
    folded = to;
    document.cookie = `${FOLDED}=${to ? 1 : 0}; path=/; max-age=31536000; samesite=lax`;
  }

  const first = (s: Side) => s.rooms[0].href;
  /** A side leads back to where I was in it; from inside it, to its first page. */
  const sideHref = (s: Side) => (s.id === place?.side ? first(s) : (nav.last[s.id] ?? first(s)));
  /** After signing in, back to this page; never to a page for signing in. */
  const loginHref = $derived(
    front || !place ? '/login' : `/login?from=${encodeURIComponent(page.url.pathname)}`
  );
  const roomHref = (id: string, href: string) => (id === 'login' ? loginHref : href);

  const waiting = $derived(member && nav.waiting ? (nav.waiting > 99 ? '99+' : String(nav.waiting)) : '');

  // ── What the rest of the page needs to know: how much of the bottom is taken ──
  /**
   * The page's own ground: the outermost box that paints something, spans the screen and ends
   * where the page ends. It goes on under the menu (`[data-under-menu]` in app.postcss), whose
   * rounded corners would show the site's black there.
   */
  function groundIn(box: Element, end: number): Element | null {
    for (const el of [...box.children].reverse()) {
      const css = getComputedStyle(el);
      if (css.display === 'contents') {
        const within = groundIn(el, end);
        if (within) return within;
      }
      const at = el.getBoundingClientRect();
      const apart = css.position === 'fixed' || css.position === 'absolute';
      if (apart || Math.abs(at.bottom - end) > 1 || at.width < document.documentElement.clientWidth - 1)
        continue;
      const paints = css.backgroundImage !== 'none' || !/^transparent$|, 0\)$/.test(css.backgroundColor);
      return paints ? el : groundIn(el, end);
    }
    return null;
  }
  $effect(() => {
    void $theme; // the two looks are of different heights
    void page.url; // another page, another ground
    if (!dock) return;
    const html = document.documentElement;
    const css = getComputedStyle(dock);
    const low = css.getPropertyValue('--dock-low').trim();
    const full = hasRow ? css.getPropertyValue('--dock-h').trim() : low;
    const want = column && wide.current ? '0px' : keepsSmall ? SMALL_H : full;
    html.style.setProperty('--foot-h', want);
    html.style.setProperty('--foot-now', away && want === full ? low : want);
    // Only a page that scrolls gets the reserve: one laid out to fill the screen exactly was
    // drawn around the menu already, and a tail would make a fixed screen scroll for nothing.
    const sync = () => {
      const body = getComputedStyle(document.body);
      const scrolls = html.scrollHeight - (parseFloat(body.paddingBottom) || 0) > window.innerHeight;
      html.style.setProperty('--foot-pad', scrolls ? want : '0px');
      const main = document.getElementById('main-content');
      if (!scrolls || !main) return;
      const end = html.getBoundingClientRect().top + html.scrollHeight - parseFloat(body.paddingBottom);
      groundIn(main, end)?.setAttribute('data-under-menu', '');
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(document.body);
    window.addEventListener('resize', sync);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', sync);
    };
  });
  onMount(() => () => {
    for (const v of ['--foot-h', '--foot-now', '--foot-pad']) document.documentElement.style.removeProperty(v);
  });

  // ── The row steps aside while reading down, and is back on the way up ──
  let lastBox: Element | null = null;
  let lastY = 0;
  let run = 0;
  /** When a hand was last on the page. One that scrolls itself into place is not being read. */
  let handAt = -Infinity;
  function settle() {
    lastBox = document.scrollingElement;
    lastY = lastBox?.scrollTop ?? 0;
    run = 0;
    nav.rowAway = false;
  }
  onMount(() => {
    settle();
    const onScroll = (e: Event) => {
      const whole = e.target === document;
      const box = whole ? document.scrollingElement : (e.target as Element);
      if (!box || root?.contains(box)) return;
      // A list or a card that scrolls inside the page is not the page.
      if (!whole && box.clientHeight < window.innerHeight * 0.6) return;
      const y = box.scrollTop;
      if (box !== lastBox) {
        lastBox = box;
        lastY = y;
        run = 0;
        return;
      }
      const by = y - lastY;
      lastY = y;
      if (!by || performance.now() - handAt > 1500) return;
      run = run > 0 === by > 0 ? run + by : by;
      const end = whole && y + window.innerHeight >= box.scrollHeight - 4;
      if (y < 40 || end || run < -12) nav.rowAway = false;
      else if (run > 28) {
        nav.rowAway = true;
        spread = false;
      }
    };
    const hand = () => (handAt = performance.now());
    const hands = ['wheel', 'touchstart', 'touchmove', 'pointerdown', 'keydown'] as const;
    const passive = { capture: true, passive: true };
    for (const h of hands) document.addEventListener(h, hand, passive);
    document.addEventListener('scroll', onScroll, passive);
    return () => {
      for (const h of hands) document.removeEventListener(h, hand, passive);
      document.removeEventListener('scroll', onScroll, passive);
    };
  });

  /** The open room stands in the middle of a row that is longer than the screen. */
  $effect(() => {
    void place?.room;
    void rooms;
    const here = row?.querySelector('[aria-current]');
    if (!row || !here) return;
    const a = here.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    row.scrollBy({ left: a.left + a.width / 2 - (r.left + r.width / 2), behavior: 'instant' });
  });

  // ── Remembering, and the one usage event: between which rooms, and by what ──
  $effect(() => nav.reader(uid));
  const called = (p: Place | null) => (p ? (p.room ?? p.side).toLowerCase() : null);
  let was: string | null = null;
  let naming: ReturnType<typeof setTimeout> | undefined;
  afterNavigate(({ type }) => {
    settle();
    spread = false;
    const here = placeNow(member, null);
    const url = new URL(page.url.href);
    nav.reader(uid);
    nav.visited(url, here, !!page.error);
    const now = called(here);
    if (type !== 'enter' && type !== 'popstate' && was && now && was !== now)
      track('nav_move', { from: was, to: now, how: nav.how ?? 'name' });
    was = now;
    nav.how = null;
    clearTimeout(naming);
    if (!page.error)
      naming = setTimeout(() => {
        if (page.url.href === url.href) nav.opened(url, document.title);
      }, 1500);
  });
  onMount(() => () => clearTimeout(naming));

  function onclickcapture(e: MouseEvent) {
    const a = (e.target as Element).closest('a');
    if (!a) return;
    nav.how = a.closest<HTMLElement>('[data-how]')?.dataset.how ?? null;
    // `/moach` reopens the last rikma while one is remembered; from here it means the list.
    if (a.pathname === '/moach') idPr.set(/** the value the menu always cleared it with */ null as never);
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.defaultPrevented) return;
    if (e.key === 'Escape') {
      if (nav.open) nav.close();
      else if (spread) spread = false;
      return;
    }
    // Inside a rikma these keys open the rikma's own tools (AllToolsDrawer).
    const find = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k';
    if (!find || /^\/moach\/[^/]+/.test(page.url.pathname)) return;
    e.preventDefault();
    nav.toggle('all');
  }

  // ── Once, to whoever knew the old menu ──
  let note = $state(false);
  onMount(() => {
    if (!member) return;
    try {
      if (localStorage.getItem(SEEN)) return;
    } catch {
      return;
    }
    const since = Number(/(?:^|; )when=(\d+)/.exec(document.cookie)?.[1]);
    if (!since || since > RENEWED) return;
    const wait = setTimeout(() => (note = true), 1200);
    return () => clearTimeout(wait);
  });
  function gotIt() {
    note = false;
    try {
      localStorage.setItem(SEEN, '1');
    } catch {
      // it will say so again next time
    }
  }
  $effect(() => {
    if (nav.open === 'all' && note) gotIt();
  });
</script>

<svelte:window {onkeydown} />

{#snippet side(s: Side)}
  {@const here = s.id === place?.side}
  <a class="side" class:here href={sideHref(s)} aria-current={here ? 'true' : undefined}>
    <span class="coin"><NavIcon name={s.id} size={24} /></span>
    <span class="name">{!member && s.id === 'me' ? $t(roomKey('signup')) : $t(sideKey(s.id))}</span>
    {#if s.id === 'home' && waiting}
      <span class="count" aria-label={$t('nav.ui.waiting', { count: waiting })}>{waiting}</span>
    {/if}
  </a>
{/snippet}

{#snippet renewed()}
  <div class="note" role="status">
    <p>{$t('nav.ui.renewed')}</p>
    <button type="button" onclick={gotIt}>{$t('nav.ui.gotIt')}</button>
  </div>
{/snippet}

<!-- A page opened from a sheet takes the sheet's place in the history, so "back" skips it. -->
<div
  class="site-nav"
  class:open={!!nav.open}
  class:going={!!navigating.to}
  bind:this={root}
  {onclickcapture}
  role="presentation"
  data-sveltekit-replacestate={nav.open ? '' : 'false'}
>
  {#if nav.open}
    <NavSheet kind={nav.open} label={$t(nav.open === 'plus' ? 'nav.ui.start' : 'nav.ui.all')} beside={column}>
      {#if nav.open === 'plus'}<PlusSheet {uid} side={place?.side ?? 'home'} />{:else}<AllPages {member} {place} {loginHref} />{/if}
    </NavSheet>
  {/if}

  {#if column}
    <SideColumn {sides} {place} {waiting} onfold={() => fold(true)} note={note ? renewed : undefined} />
  {/if}

  <div class="bottom" class:under-column={column} class:roomy={member && folded}>
    {#if small}
      <nav class="small" aria-label={$t('nav.ui.menu')} data-how="row">
        {#if place}
          <a href={first(sides.find((s) => s.id === place.side)!)}>
            <NavIcon name={place.side} size={20} />{$t(place.room ? roomKey(place.room) : sideKey(place.side))}
          </a>
        {/if}
        <button type="button" aria-label={$t('nav.ui.open')} onclick={() => (spread = true)}>
          <NavIcon name="up" size={20} stroke={2.2} />
        </button>
      </nav>
    {/if}
    <nav
      class="dock"
      class:away
      class:bare={!hasRow}
      class:many={rooms.length > 5}
      hidden={small}
      aria-label={$t('nav.ui.menu')}
      bind:this={dock}
      onfocusin={(e) => {
        if ((e.target as Element).matches(':focus-visible')) nav.rowAway = false;
      }}
    >
      {#if hasRow && place}
        <div class="rooms">
          <div class="band">
            <span class="mark"><Stone side={place.side} size={30} /></span>
            <div class="row" bind:this={row} data-how="row" role="group" aria-label={$t(sideKey(place.side))}>
              {#each rooms as r (r.id)}
                {@const here = r.id === place.room}
                <a href={roomHref(r.id, r.href)} aria-current={here ? 'page' : undefined}><span>{$t(roomKey(r.id))}</span></a>
              {/each}
              {#if !member && place.side !== 'me'}
                <a href={loginHref}><span>{$t(roomKey('login'))}</span></a>
              {/if}
            </div>
            {#if member && folded}
              <button type="button" class="unfold" aria-label={$t('nav.ui.unfold')} title={$t('nav.ui.unfold')} onclick={() => fold(false)}>
                <NavIcon name="unfold" size={21} />
              </button>
            {/if}
            <button
              type="button"
              class="all"
              class:on={nav.open === 'all'}
              aria-expanded={nav.open === 'all'}
              aria-label={$t(nav.open === 'all' ? 'nav.ui.closeAll' : 'nav.ui.all')}
              onclick={() => nav.toggle('all')}
            >
              <NavIcon name="all" size={22} />
            </button>
          </div>
        </div>
        {#if note && !away}{@render renewed()}{/if}
      {/if}
      <div class="sides" data-how="menu">
        {@render side(sides[0])}
        {@render side(sides[1])}
        {#if member}
          <button
            type="button"
            class="plus"
            class:on={nav.open === 'plus'}
            aria-expanded={nav.open === 'plus'}
            aria-label={$t(nav.open === 'plus' ? 'nav.ui.close' : 'nav.ui.start')}
            onclick={() => nav.toggle('plus')}
          >
            <span><NavIcon name="plus" size={30} stroke={2.6} /></span>
          </button>
        {:else}
          <a class="plus" href="/wish/new" data-how="plus" aria-label={$t('nav.page.newWish')}>
            <span><NavIcon name="plus" size={30} stroke={2.6} /></span>
          </a>
        {/if}
        {@render side(sides[2])}
        {@render side(sides[3])}
      </div>
    </nav>
  </div>
</div>

<style>
  /* ── The words both looks are written in. Everything below, and the sheets and the column,
        read only these. Personal first: it is the default identity. ── */
  .site-nav {
    --metal: linear-gradient(135deg, #bf953f, #fcf6ba 30%, #b38728 52%, #fbf5b7 74%, #aa771c);
    --wine: linear-gradient(180deg, #8d0f56, #6b0340 55%, #52022f);
    --plate: linear-gradient(180deg, #fff3c4, #ffe9a8 30%, #e0a530);
    --plate-ink: #4a0229;
    --nv-font: var(--body-font);
    --nv-title: var(--body-font);
    --nv-fill: #fffdf7;
    --nv-ink: #43302b;
    --nv-hot: #8d0f56;
    --nv-icon: #b80069;
    --nv-count: #b80069;
    --nv-count-ink: #fff;
    --nv-sheet: linear-gradient(180deg, #fffdf7, #f8efdc 60%);
    --nv-sheet-ink: #3a2620;
    --nv-mute: #6a5347;
    --nv-line: rgba(141, 15, 86, 0.24);
    --nv-field: #fff;
    --nv-card: #fffdf7;
    --nv-veil: rgba(58, 38, 32, 0.58);
    --nv-column: linear-gradient(180deg, #fffdf7, #f8efdc);
    font-family: var(--nv-font);
    color: var(--nv-sheet-ink);
  }
  :global(html.dark) .site-nav {
    --nv-fill: #171512;
    --nv-ink: #ede5d8;
    --nv-hot: #ffe08a;
    --nv-icon: #ff7ab8;
    --nv-sheet: linear-gradient(180deg, #2a2118, #15110e 46%);
    --nv-sheet-ink: #f3ece0;
    --nv-mute: #cfc2ae;
    --nv-line: rgba(238, 232, 170, 0.34);
    --nv-field: #0d0b0a;
    --nv-card: #1c1712;
    --nv-veil: rgba(6, 8, 15, 0.78);
    --nv-column: linear-gradient(180deg, #211b15, #141110);
  }
  /* These two faces hold Hebrew and Latin. Every other script keeps the page's own. */
  :global(html.personal:is(:lang(he), :lang(en), :lang(es), :lang(fr))) .site-nav {
    --nv-font: 'David', 'Heebo', serif;
    --nv-title: 'Sababa', 'David', serif;
  }
  :global(html.business) .site-nav {
    --plate: none;
    --plate-ink: var(--nv-hot);
    --nv-font: var(--body-font);
    --nv-title: var(--body-font);
    --nv-fill: #fff;
    --nv-ink: #57515f;
    --nv-hot: #1d4ed8;
    --nv-icon: #57515f;
    --nv-count: #c79a3a;
    --nv-count-ink: #201500;
    --nv-sheet: #f4f1ea;
    --nv-sheet-ink: #221f28;
    --nv-mute: #57515f;
    --nv-line: #ddd6c6;
    --nv-field: #fff;
    --nv-card: #fff;
    --nv-soft: #e2ebfe;
    --nv-act: #1d4ed8;
    --nv-hint: #7a5a06;
    --nv-veil: rgba(34, 31, 40, 0.6);
    --nv-column: #fff;
  }
  :global(html.business.dark) .site-nav {
    --nv-fill: #111b2e;
    --nv-ink: #a3b3c9;
    --nv-hot: #93c5fd;
    --nv-icon: #a3b3c9;
    --nv-count: #e3b85c;
    --nv-sheet: #0b1220;
    --nv-sheet-ink: #e8eef7;
    --nv-mute: #a3b3c9;
    --nv-line: rgba(255, 255, 255, 0.16);
    --nv-field: #111b2e;
    --nv-card: #111b2e;
    --nv-soft: #1b3157;
    --nv-act: #2563eb;
    --nv-hint: #ecd08a;
    --nv-veil: rgba(3, 7, 15, 0.72);
    --nv-column: #111b2e;
  }

  /* The site's own element rules reach in here too: a face for every span, and the parent's
     ground for every link and heading (app.postcss). Undone once, for the whole menu, and
     lightly, so any class in it still wins. */
  :global(.site-nav :where(div, span, p, label, input, button)) {
    font-family: inherit;
  }
  :global(.site-nav :where(a, h2, h3, ul, li)) {
    background-color: transparent;
  }
  :global(.site-nav.site-nav a:where(:hover)) {
    text-decoration: none;
  }

  .bottom {
    position: fixed;
    inset: auto 0 0;
    /* Under the site's dialogs, which start at 50. */
    z-index: 49;
    margin-inline: auto;
    width: 100%;
    max-width: 460px;
    container: dock / inline-size;
    pointer-events: none;
  }
  .open .bottom {
    z-index: 1001;
  }
  .dock {
    position: relative;
    height: var(--dock-h);
  }
  .dock.bare {
    height: var(--dock-low);
  }
  .dock[hidden] {
    display: none;
  }
  .rooms,
  .sides,
  .small,
  .note {
    pointer-events: auto;
  }
  a,
  button {
    font: inherit;
    color: inherit;
    text-decoration: none;
    -webkit-tap-highlight-color: transparent;
  }
  button {
    border: 0;
    padding: 0;
    background: none;
    cursor: pointer;
  }

  /* ── The row of rooms ── */
  .rooms {
    position: absolute;
    top: 0;
    inset-inline: 24px;
    height: 52px;
    padding: 1.5px 1.5px 0;
    border-radius: 17px 17px 0 0;
    background: var(--metal);
    box-shadow: 0 -4px 18px rgba(0, 0, 0, 0.35);
    transition:
      transform 0.28s ease,
      opacity 0.22s ease,
      visibility 0s;
  }
  .away .rooms {
    transform: translateY(44px);
    opacity: 0;
    visibility: hidden;
    transition:
      transform 0.28s ease,
      opacity 0.22s ease,
      visibility 0s 0.28s;
  }
  .band {
    height: 100%;
    display: flex;
    align-items: flex-start;
    border-radius: 15.5px 15.5px 0 0;
    background: var(--wine);
    box-shadow: inset 0 1px 0 rgba(255, 190, 220, 0.35);
    color: #ffe7ad;
    overflow: hidden;
  }
  .mark {
    flex: none;
    height: 44px;
    margin-inline: 9px -3px;
    display: flex;
    align-items: center;
  }
  .row {
    flex: 1;
    min-width: 0;
    display: flex;
    padding-inline: 11px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    mask-image: linear-gradient(to right, transparent, #000 13px, #000 calc(100% - 13px), transparent);
  }
  .row::-webkit-scrollbar {
    display: none;
  }
  .row a {
    flex: 1 0 auto;
    height: 44px;
    padding-inline: 1px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    font-weight: 500;
    white-space: nowrap;
  }
  .row span {
    height: 28px;
    padding-inline: 7px;
    border-radius: 14px;
    display: flex;
    align-items: center;
  }
  .row [aria-current] span {
    background: var(--plate);
    color: var(--plate-ink);
    font-weight: 700;
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.4),
      inset 0 1px 0 rgba(255, 255, 255, 0.8);
  }
  .all,
  .unfold {
    flex: none;
    width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-inline-start: 1px solid rgba(255, 231, 173, 0.3);
  }
  .all.on {
    background: linear-gradient(180deg, #ffe9a8, #e0a530);
    color: #4a0229;
  }
  /* Only where there is a column to open. */
  .unfold {
    display: none;
  }

  /* ── The four sides and the plus ── */
  .sides {
    position: absolute;
    bottom: 15px;
    inset-inline: 14px;
    height: 62px;
    padding-inline: 12px;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr)) 84px repeat(2, minmax(0, 1fr));
    border-radius: 31px;
    background: var(--nv-fill);
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.42);
  }
  .side {
    position: relative;
    height: 62px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
    color: var(--nv-ink);
  }
  .coin {
    width: 36px;
    height: 34px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--nv-icon);
  }
  .name {
    max-width: 100%;
    font-size: 13.5px;
    line-height: 15px;
    font-weight: 500;
    white-space: nowrap;
  }
  .here .coin {
    color: #8d0f56;
    background: radial-gradient(circle at 35% 28%, #fffbe0, #f0dc8c 42%, #bf953f);
    box-shadow:
      0 0 0 1.5px #c8155f,
      0 2px 6px rgba(0, 0, 0, 0.35);
  }
  .here .name {
    color: var(--nv-hot);
    font-weight: 700;
  }
  .count {
    position: absolute;
    top: 4px;
    inset-inline-start: calc(50% + 7px);
    min-width: 20px;
    height: 20px;
    padding-inline: 5px;
    border: 1.5px solid var(--nv-fill);
    border-radius: 10px;
    background: var(--nv-count);
    color: var(--nv-count-ink);
    font-size: 12px;
    font-weight: 700;
    line-height: 17px;
    text-align: center;
  }
  .plus {
    position: relative;
    height: 62px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #5c0233;
  }
  .plus span {
    position: relative;
    display: flex;
    transition: transform 0.2s ease;
  }
  .plus.on span {
    transform: rotate(45deg);
  }

  /* ── The small form ── */
  .small {
    width: fit-content;
    max-width: calc(100% - 9rem);
    margin: 0 auto 6px;
    padding: 1.5px;
    display: flex;
    border-radius: 23px;
    background: var(--metal);
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
  }
  .small > * {
    height: 42px;
    min-width: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--nv-fill);
    color: var(--nv-hot);
  }
  .small > :first-child {
    border-start-start-radius: 21.5px;
    border-end-start-radius: 21.5px;
  }
  .small > :last-child {
    border-start-end-radius: 21.5px;
    border-end-end-radius: 21.5px;
  }
  .small a {
    min-width: 0;
    gap: 7px;
    padding-inline: 14px 10px;
    font-size: 15.5px;
    font-weight: 700;
    white-space: nowrap;
  }
  .small a + button {
    border-inline-start: 1px solid var(--nv-line);
  }

  /* ── Once: where everything went ── */
  .note {
    position: absolute;
    bottom: calc(100% + 10px);
    inset-inline-end: 24px;
    max-width: min(20rem, calc(100% - 48px));
    padding: 10px 14px;
    display: flex;
    align-items: center;
    gap: 12px;
    border: 1px solid var(--nv-line);
    border-radius: 14px;
    background: var(--nv-card);
    color: var(--nv-sheet-ink);
    font-size: 15.5px;
    line-height: 1.35;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  }
  .note::after {
    content: '';
    position: absolute;
    top: 100%;
    inset-inline-end: 16px;
    border: 7px solid transparent;
    border-top-color: var(--nv-card);
    border-bottom-width: 0;
  }
  .note p {
    margin: 0;
    color: inherit;
  }
  .note button {
    flex: none;
    min-height: 44px;
    padding-inline: 8px;
    color: var(--nv-hot);
    font-weight: 700;
  }

  /* ── Personal: the jewel. Pictures only here, so Business never asks for them. ── */
  :global(html:not(.business)) .sides::before {
    content: '';
    position: absolute;
    inset: -5px;
    border: 36px solid transparent;
    border-inline-width: 40px;
    border-image: url('./art/rim.webp?no-inline') 108 120 / 36px 40px stretch;
    pointer-events: none;
  }
  :global(html:not(.business)) .plus::before {
    content: '';
    position: absolute;
    top: -9px;
    left: calc(50% - 40px);
    width: 80px;
    height: 80px;
    background: url('./art/plus.webp?no-inline') center / contain no-repeat;
    filter: drop-shadow(0 3px 5px rgba(0, 0, 0, 0.45));
  }
  :global(html:not(.business)) .plus span {
    filter: drop-shadow(0 1px 0 rgba(255, 255, 255, 0.75));
  }

  /* ── Business: one clean card ── */
  :global(html.business) .dock::before {
    content: '';
    position: absolute;
    inset: 0;
    border: 1px solid var(--nv-line);
    border-bottom: 0;
    border-radius: 22px 22px 0 0;
    background: var(--nv-fill);
    box-shadow: 0 -6px 24px rgba(0, 0, 0, 0.12);
    pointer-events: auto;
    transition: top 0.28s ease;
  }
  :global(html.business) .dock.away::before {
    top: 46px;
  }
  :global(html.business) .rooms {
    inset-inline: 1px;
    top: 1px;
    height: 46px;
    padding: 0;
    border-radius: 21px 21px 0 0;
    background: none;
    border-bottom: 1px solid var(--nv-line);
    box-shadow: none;
  }
  :global(html.business) .band {
    border-radius: 21px 21px 0 0;
    background: none;
    box-shadow: none;
    color: var(--nv-ink);
  }
  :global(html.business) .mark {
    display: none;
  }
  :global(html.business) .row a {
    flex: 0 0 auto;
    height: 45px;
    padding-inline: 11px;
  }
  :global(html.business) .many .row {
    padding-inline: 6px;
  }
  :global(html.business) .many .row a {
    padding-inline: 4px;
    font-size: 14.5px;
  }
  :global(html.business) .row span {
    height: 100%;
    padding: 0;
    border-radius: 0;
  }
  :global(html.business) .row [aria-current] span {
    background: none;
    color: var(--nv-hot);
    box-shadow: inset 0 -3px 0 var(--nv-hot);
  }
  :global(html.business) :is(.all, .unfold) {
    width: 46px;
    height: 45px;
    border: 0;
    color: var(--nv-hint);
  }
  :global(html.business) .all.on {
    background: var(--nv-act);
    color: #fff;
  }
  :global(html.business) .sides {
    bottom: 0;
    inset-inline: 0;
    height: 66px;
    padding-inline: 4px;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    align-items: center;
    border-radius: 0;
    background: none;
    box-shadow: none;
  }
  :global(html.business) .side {
    gap: 3px;
  }
  :global(html.business) .coin {
    width: auto;
    height: auto;
    padding-inline: 6px;
    border-radius: 8px;
  }
  :global(html.business) .name {
    font-size: 14px;
    font-weight: 600;
  }
  :global(html.business) .here .coin {
    background: var(--nv-soft);
    color: var(--nv-hot);
    box-shadow: none;
  }
  :global(html.business) .here .name {
    font-weight: 700;
  }
  :global(html.business) .plus {
    justify-self: center;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: var(--nv-act);
    color: #fff;
  }
  :global(html.business) .small {
    padding: 1px;
    background: var(--nv-line);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.14);
  }

  /* ── A narrow phone, or a wider text: everything stays, closer together ── */
  @container dock (max-width: 359px) {
    .rooms {
      inset-inline: 14px;
    }
    .sides {
      inset-inline: 6px;
      padding-inline: 6px;
      grid-template-columns: repeat(2, minmax(0, 1fr)) 66px repeat(2, minmax(0, 1fr));
    }
    .name {
      font-size: 12.5px;
    }
  }

  /* ── A wide screen ── */
  @media (min-width: 1280px) {
    .under-column {
      display: none;
    }
    .unfold {
      display: flex;
    }
    /* Two buttons at its end, and room for all seven names beside them. */
    .roomy {
      max-width: 720px;
    }
  }

  /* While the next page loads, its place is marked already and breathes. */
  .going .here .coin {
    animation: going 0.9s ease-in-out infinite alternate;
  }
  @keyframes going {
    to {
      opacity: 0.55;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .rooms,
    .away .rooms,
    .plus span,
    :global(html.business) .dock::before {
      transition: none;
    }
    .going .here .coin {
      animation: none;
    }
  }
</style>
