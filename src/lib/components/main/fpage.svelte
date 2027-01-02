<script>
  /**
   * The homepage — the root of the site.
   *
   * Your agreement center: the place where what people agreed actually
   * happens (docs/inprogress/PLAN_HOMEPAGE_AS_MANAGER.md). The page reads as one
   * argument, each act answering the question the previous one left:
   *
   *   hero        the promise as one drawing — what people do goes into the
   *               heart, what the agreement holds comes out of it, and its tip
   *               leads to the one field to start from
   *   morning     the result — Shira's brief, where every thread arrives
   *   stitch      why you need it — agreements scattered over five places
   *   verbs       what it holds — what you buy, and what you build
   *   day         the same person on both sides — a request is someone's lead
   *   cycle       how — one agreement, six stations (vote, formula, split)
   *   lev         who does the work — and the one thing Lev never does
   *   pricing · faq · final CTA (the field again) · footer
   *
   * Nothing that left the page is gone from the site: the nine doors are a
   * link row here and the full map on /structure, the 50/50 pains are on
   * /partnership, the catalog counts head /demand, "it's yours" is one line
   * in station 4 and the essay on /its-yours.
   *
   * Colour comes from `--hm-*` tokens on the root, redefined for each theme ×
   * mode in the style block below, so personal/business and day/night are four
   * palettes of one layout rather than four layouts. The new pieces
   * (HeroIntent, BriefCard, StitchStory) read the same tokens.
   */
  import { locale, t, isRtl } from '$lib/translations';
  import { loveMapUrl } from '$lib/i18n/loveMap.js';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import { Canvas } from '@threlte/core';
  import ThreadHeart from '$lib/components/main/ThreadHeart.svelte';
  import ProductPeek from '$lib/components/main/ProductPeek.svelte';
  import SplitCalculator from '$lib/components/main/SplitCalculator.svelte';
  import FormulaStory from '$lib/components/main/FormulaStory.svelte';
  import HeroIntent from '$lib/components/main/home/HeroIntent.svelte';
  import BriefCard from '$lib/components/main/home/BriefCard.svelte';
  import BriefMoments from '$lib/components/main/home/BriefMoments.svelte';
  import BriefClock from '$lib/components/main/home/BriefClock.svelte';
  import BriefLev from '$lib/components/main/home/BriefLev.svelte';
  import HeartStill from '$lib/components/main/home/HeartStill.svelte';
  import StitchStory from '$lib/components/main/home/StitchStory.svelte';
  import VideoModal from '$lib/components/main/VideoModal.svelte';
  import { VIDEO_HOW_IT_WORKS, VIDEO_CONCIERGE, VIDEO_SHOP_BUILD, VIDEO_IDEA_TO_RIKMA, videoFor } from '$lib/videos.js';
  import DemoRequest from '$lib/components/main/DemoRequest.svelte';
  import MotionControl from '$lib/components/main/MotionControl.svelte';
  import AppearanceMenu from '$lib/components/footer/AppearanceMenu.svelte';
  import StoreBadge from '$lib/components/download/StoreBadge.svelte';
  import ChromeTimerInvite from '$lib/components/timers/ChromeTimerInvite.svelte';
  import { sceneVisible, noteMotionActivity } from '$lib/stores/motion.js';
  import { lang } from '$lib/stores/lang';
  import { registerHref } from '$lib/nav/registerHref.js';
  import { seedShares, PALETTE } from '$lib/components/main/splitSeed.js';
  import Head from '$lib/components/seo/Head.svelte';
  import { onMount } from 'svelte';
  import { browser } from '$app/env';
  import { track } from '$lib/analytics/track.js';
  import { homeCtaOf } from '$lib/analytics/homeCta.js';
  import { sitePageImage } from '$lib/seo/shareMeta.js';

  // The home page's share card (1200×630, the hero's own words, in the
  // reader's language) — the 512px square logo unfurled as a small thumbnail.
  const image = $derived(sitePageImage('home', $lang));

  /* The counters arrive from +page.server.js so they are in the server-rendered
     HTML. `stats` is null when Strapi could not be reached during SSR, and then
     the onMount fetch below is the only source. */
  let { stats = null } = $props();

  let projectsCount = $state(stats?.projects ?? 0);
  let membersCount = $state(stats?.members ?? 0);
  let usersCount = $state(stats?.users ?? 0);
  let decisionsCount = $state(stats?.decisions ?? 0);
  let finishedCount = $state(stats?.finishedMissions ?? 0);
  let splitsCount = $state(stats?.splits ?? 0);
  let statsLoaded = $state(stats !== null);

  async function loadStats() {
    try {
      const res = await fetch('/api/stat');
      if (!res.ok) throw new Error('stat fetch failed');
      const data = await res.json();
      projectsCount = data.projects ?? 0;
      membersCount = data.members ?? 0;
      usersCount = data.users ?? 0;
      decisionsCount = data.decisions ?? 0;
      finishedCount = data.finishedMissions ?? 0;
      splitsCount = data.splits ?? 0;
    } catch (e) {
      console.error('Error loading stats:', e);
    } finally {
      statsLoaded = true;
    }
  }

  /* A manager counts agreements, not audience: decisions closed, missions
     counted, splits approved. A number is shown only when it is real — and
     until the agreement counts arrive, the network counts stand in. */
  let heroStats = $derived.by(() => {
    /** @type {[number, string][]} */
    const kept = [
      [decisionsCount, 'home.mgr.hero.statDecisions'],
      [finishedCount, 'home.mgr.hero.statMissions'],
      [splitsCount, 'home.mgr.hero.statSplits']
    ];
    const agreements = kept.filter(([n]) => n > 0);
    if (agreements.length) return agreements;
    /** @type {[number, string][]} */
    const network = [
      [projectsCount, 'home.sections.proofStatProjects'],
      [usersCount, 'home.sections.proofStatMembers'],
      [membersCount, 'home.sections.proofStatSigners']
    ];
    return network.filter(([n]) => n > 0);
  });

  let arrow = $derived($isRtl ? '←' : '→');
  let regHref = $derived(registerHref($locale));

  /* --- hero: the heart and its threads ---------------------------------------
     The hero is one drawing. A bead is where a thread of the heart meets a line
     of the page: ThreadHeart reads the beads (`data-knot`) and the heart's box
     (`data-heart`) and draws the threads between them. The values say where a
     thread leaves the heart and which way it comes in; they are written for
     right-to-left, and the scene mirrors them for left-to-right. */
  /** @typedef {import('$lib/components/main/home/heartThreads.js').Knot} Knot */
  /** What people do together: enters at the reading start.
   * @type {(Knot & { key: string })[]} */
  const COMES_IN = [
    { key: 'in1', strand: 0, u: 0.165, dir: 1, from: 180, pull: 0.4, pull2: 0.5 },
    { key: 'in2', strand: 1, u: 0.11, dir: -1, from: 180, pull: 0.3, pull2: 0.6 },
    { key: 'in3', strand: 2, u: 0.925, dir: -1, from: 180, pull: 0.3, pull2: 0.6 }
  ];
  /** What the agreement holds: leaves on the other side.
   * @type {(Knot & { key: string })[]} */
  const HOLDS = [
    { key: 'out1', strand: 0, u: 0.835, dir: -1, from: 0, pull: 0.4, pull2: 0.5 },
    { key: 'out2', strand: 1, u: 0.4, dir: 1, from: 0, pull: 0.3, pull2: 0.6 },
    { key: 'out3', strand: 2, u: 0.115, dir: 1, from: 0, pull: 0.3, pull2: 0.6 },
    { key: 'out4', strand: 3, u: 0.82, dir: 1, from: 0, pull: 0.3, pull2: 0.6 }
  ];
  /** The heart's tip, down into the field.
   * @type {Knot} */
  const TIP = { strand: 1, u: 0.25, dir: 1, from: 90, pull: 0.1, pull2: 0.5 };
  /* On a phone there is no room beside the heart: all four strands leave from
     the tip, run behind the field, and end at the brief: three lines, and the
     card with what Lev found. The nearest one takes the innermost thread, so
     they never cross. */
  /** @type {(Knot & { name: string, meta: string, clock?: boolean, share?: string })[]} */
  const PHONE_ROWS = [
    { strand: 1, u: 0.25, name: 'r2Name', meta: 'r2Meta' },
    { strand: 2, u: 0, name: 'r3Name', meta: 'signed', clock: true },
    { strand: 0, u: 0.5, name: 'r1Name', meta: 'r1Meta', share: 'r1Share' }
  ].map((r) => ({ ...r, dir: 1, from: 90, pull: 0.12, pull2: 0.62 }));
  /** @type {Knot} */
  const PHONE_LEV = { strand: 3, u: 0.75, dir: 1, from: 90, pull: 0.12, pull2: 0.62 };

  /** @type {HTMLElement | undefined} */
  let heroEl = $state();
  /** 0..1, how far the hero has scrolled out of view - turns the heart. */
  let heroScroll = $state(0);
  /** No WebGL here: the still heart takes the scene's place. */
  let sceneFailed = $state(false);
  let sceneOn = $derived($sceneVisible && !sceneFailed);
  /* The canvas covers the whole hero, so its resolution is capped: past 2x the
     threads look the same and a phone pays for every pixel. */
  const sceneDpr = browser ? Math.min(2, window.devicePixelRatio || 1) : 1;
  /* The scene stops drawing while the hero is off-screen: the rest of the
     page is long, and a WebGL loop nobody can see only costs battery. */
  let heroOnScreen = $state(true);
  $effect(() => {
    if (!heroEl) return;
    const io = new IntersectionObserver(([entry]) => {
      heroOnScreen = entry.isIntersecting;
    });
    io.observe(heroEl);
    return () => io.disconnect();
  });

  function onScroll() {
    // Engaging with the page is what tells us the movement is still wanted;
    // going quiet is what lets the scene ease down. See $lib/stores/motion.js.
    noteMotionActivity();
    const h = heroEl?.offsetHeight || window.innerHeight;
    heroScroll = Math.min(1, Math.max(0, window.scrollY / h));
  }

  /* --- day of Shira: buying at 11:30, doing at 15:00 ----------------------- */
  /** @type {{ n: string, role?: 'roleBuyer' | 'roleMaker' }[]} */
  const DAY = [{ n: '1' }, { n: '2', role: 'roleBuyer' }, { n: '3', role: 'roleMaker' }, { n: '4' }];

  /* --- the agreement cycle --------------------------------------------------
     Six stations; 3, 4 and 5 keep the anchors they always had (#consensus,
     #formula, #split), so old links still land on the right block. */
  /** @type {{ n: number, href: string, icon: import('$lib/celim/icons/entityIcons').EntityIconKind }[]} */
  const STATIONS = [
    { n: 1, href: '#st-1', icon: 'opportunity' },
    { n: 2, href: '#st-2', icon: 'document' },
    { n: 3, href: '#consensus', icon: 'vote' },
    { n: 4, href: '#formula', icon: 'equity' },
    { n: 5, href: '#split', icon: 'split' },
    { n: 6, href: '#st-6', icon: 'sunrise' }
  ];

  /* --- station 5: the comparison card ----------------------------------------
     The same sample rikma the calculator opens with (splitSeed.js), so the
     percentages here are exactly the ones "show me" reveals. */
  const SPLIT = seedShares(4);
  const equalShare = 100 / SPLIT.length;
  let splitView = $state(/** @type {'given' | 'equal'} */ ('given'));
  let splitDemoOpen = $state(false);
  let pct = $derived(
    new Intl.NumberFormat($locale, { style: 'percent', maximumFractionDigits: 1 })
  );

  /* --- Lev ------------------------------------------------------------------- */
  const LEV_JOBS = ['j1', 'j2', 'j3'];

  /* --- faq: three a marketplace would not answer, then the classics. The
     questions about the extended consent site moved to /faq in full. */
  /** @type {[string, string][]} */
  const FAQ = [
    ['home.mgr.faq.q1', 'home.mgr.faq.a1'],
    ['home.mgr.faq.q2', 'home.mgr.faq.a2'],
    ['home.mgr.faq.q3', 'home.mgr.faq.a3'],
    ['home.maze.faq.q5', 'home.maze.faq.a5'],
    ['home.maze.faq.q1', 'home.maze.faq.a1'],
    ['home.maze.faq.q6', 'home.maze.faq.a6']
  ];

  /** @type {{ href: string, key: string }[]} */
  const DEEPER = [
    { href: '/guid', key: 'guide' },
    { href: '/shop', key: 'shop' },
    { href: '/quorum', key: 'quorum' },
    { href: '/grow', key: 'grow' },
    { href: '/why', key: 'why' }
  ];

  /* The nine doors by audience, now one quiet row: each still leaves for the
     track page written for that reader, and every link stays on the page for
     crawlers. The full map is /structure. */
  /** @type {[string, string][]} */
  const DOORS = [
    ['a1', '/partnership'],
    ['a8', '/vision'],
    ['a2', '/join'],
    ['a5', '/no-boss'],
    ['a9', '/freelance'],
    ['a10', '/join/supplier'],
    ['a7', '/flexible-work'],
    ['a6', '/uses']
  ];

  /* --- demo & video -------------------------------------------------------------
     Booking a personal demo is the third path beside login and signup. The
     recorded walkthroughs exist in some languages only ($lib/videos.js), and
     elsewhere they are not offered. */
  let demoOpen = $state(false);
  let videoOpen = $state(false);
  let videoId = $state('');
  let videoTitle = $state('');
  let watchRecorded = $derived(
    videoFor(VIDEO_HOW_IT_WORKS, $lang)
      ? () => {
          videoId = VIDEO_HOW_IT_WORKS;
          videoTitle = $t('home.videos.howItWorksLabel');
          videoOpen = true;
        }
      : null
  );
  const conciergeVideo = $derived(videoFor(VIDEO_CONCIERGE, $lang));
  function watchConcierge() {
    if (!conciergeVideo) return;
    videoId = conciergeVideo;
    videoTitle = $t('home.videos.conciergeLabel');
    videoOpen = true;
  }
  const shopVideo = $derived(videoFor(VIDEO_SHOP_BUILD, $lang));
  function watchShop() {
    if (!shopVideo) return;
    videoId = shopVideo;
    videoTitle = $t('home.videos.shopLabel');
    videoOpen = true;
  }
  const ideaVideo = $derived(videoFor(VIDEO_IDEA_TO_RIKMA, $lang));
  function watchIdea() {
    if (!ideaVideo) return;
    videoId = ideaVideo;
    videoTitle = $t('home.videos.ideaToRikmaLabel');
    videoOpen = true;
  }

  /* --- analytics: which control a home visit ended on (PLAN_INHOUSE_ANALYTICS §2).
     One capture listener on the root instead of an onclick per link, so a CTA
     added later — the intent field's "intent:<chip>" — is counted without
     anyone remembering to. */
  /** @type {HTMLDivElement | undefined} */
  let homeRoot = $state();
  $effect(() => {
    const root = homeRoot;
    if (!root) return;
    /** @param {MouseEvent} e */
    const onClick = (e) => {
      const cta = homeCtaOf(e.target);
      if (cta) track('home_cta', { cta });
    };
    root.addEventListener('click', onClick, { capture: true });
    return () => root.removeEventListener('click', onClick, { capture: true });
  });

  onMount(() => {
    if (!statsLoaded) loadStats();
    onScroll();
    // lifts the floating widgets' rail above the pinned mobile CTA row (app.postcss)
    document.documentElement.classList.add('has-cta-bar');
    return () => document.documentElement.classList.remove('has-cta-bar');
  });
</script>

<Head
  title={$t('home.meta.title')}
  description={$t('home.meta.description')}
  {image}
  url={$t('home.pageUrl')}
/>

<svelte:head>
  {#if $locale === 'he'}
    <!-- the headline's own face, asked for before the stylesheet names it -->
    <link rel="preload" href="/fonts/NbmSababaHL1-Bold.otf" as="font" type="font/otf" crossorigin="anonymous" />
  {:else}
    <link
      href="https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@700;900&display=swap"
      rel="stylesheet"
    />
  {/if}
</svelte:head>

<!-- Waking the scene is a page-wide concern, so it listens on the window:
     moving the pointer counts as engagement just as much as scrolling does. -->
<svelte:window onscroll={onScroll} onpointermove={noteMotionActivity} />

{#snippet logo(size = 30)}
  <span class="hm-logo" style:font-size="{size}px" dir="ltr">
    <span>1</span>
    <svg width={size * 0.86} height={size * 0.8} viewBox="0 0 26 24" aria-hidden="true">
      <path
        d="M13 22C6 17 2 13 2 8a5.5 5.5 0 0 1 11-1.5A5.5 5.5 0 0 1 24 8c0 5-4 9-11 14z"
        fill="currentColor"
      />
    </svg>
    <span>1</span>
  </span>
{/snippet}

{#snippet station(/** @type {number} */ n, /** @type {boolean} */ night = false)}
  <span class="hm-station" class:hm-station-night={night}>
    <span class="hm-station-n" dir="ltr">{n}</span>
    {$t('home.mgr.cycle.station', { num: n })} · {$t(`home.mgr.cycle.s${n}`)}
  </span>
{/snippet}

{#snippet bead(/** @type {Knot} */ k, /** @type {string} */ place = '')}
  <span
    class="hm-bead {place}"
    aria-hidden="true"
    style:--bead="var(--hm-t{k.strand})"
    data-knot={k.strand}
    data-u={k.u}
    data-dir={k.dir}
    data-from={k.from}
    data-pull={k.pull}
    data-pull2={k.pull2}
  ></span>
{/snippet}

<div
  bind:this={homeRoot}
  class="hm"
  class:hm-hebrew={$locale === 'he'}
  class:hm-plaindisplay={$locale === 'ar'}
  dir={$isRtl ? 'rtl' : 'ltr'}
>
  <!-- ============ HEADER ============ -->
  <header class="hm-header">
    <a href="/" class="hm-home" aria-label={$t('home.nav.homeAria')}>{@render logo(28)}</a>
    <nav class="hm-anchors" aria-label={$t('home.nav.pageNav')}>
      <a href="#stitch">{$t('home.mgr.nav.how')}</a>
      <a href="#verbs">{$t('home.mgr.nav.verbs')}</a>
      <a href="#cycle">{$t('home.mgr.nav.cycle')}</a>
      <a href="#lev">{$t('home.mgr.nav.lev')}</a>
      <a href="#pricing">{$t('home.pricing.nav')}</a>
      <a href="#faq">{$t('home.sections.navFaq')}</a>
      <a href="/why" class="hm-anchor-more" data-sveltekit-prefetch>{$t('home.nav.why')}</a>
      <!-- Rikma 1 is the rikma that builds this site: its page is the "about us". -->
      <a href="/project/1" class="hm-anchor-more" data-sveltekit-prefetch>{$t('home.nav.whoBuilt')}</a>
    </nav>
    <div class="hm-header-actions">
      <AppearanceMenu compact drop="down" />
      <a href="/login" class="hm-btn hm-btn-quiet hm-hide-sm">{$t('home.bottomCta.login')}</a>
      <a href={regHref} class="hm-btn hm-btn-primary">{$t('home.sections.ctaTop')}</a>
    </div>
  </header>

  <!-- ============ HERO ============ -->
  <section id="top" class="hm-hero" bind:this={heroEl}>
    <!-- The scene (WebGL, decoration) lies under the whole hero and hangs the
         words below on the heart. "Hide" in the motion control unmounts it; the
         still heart takes its place, and every word stays. -->
    <div class="hm-scene" aria-hidden="true">
      {#if sceneOn}
        <svelte:boundary onerror={() => (sceneFailed = true)}>
          <Canvas dpr={sceneDpr}>
            <ThreadHeart root={heroEl} mirror={!$isRtl} scroll={heroScroll} active={heroOnScreen} />
          </Canvas>
        </svelte:boundary>
      {/if}
    </div>

    <span class="hm-not">
      <svg viewBox="0 0 26 24" width="18" height="17" aria-hidden="true">
        <path d="M13 22C6 17 2 13 2 8a5.5 5.5 0 0 1 11-1.5A5.5 5.5 0 0 1 24 8c0 5-4 9-11 14z" />
      </svg>
      {$t('home.mgr.hero.eyebrow')}
    </span>
    <h1 class="hm-h1">{$t('home.mgr.hero.h1')}</h1>

    <div class="hm-trio">
      <div class="hm-side">
        <p class="hm-side-title" id="hero-in">{$t('home.mgr.hero.inTitle')}</p>
        <ul class="hm-lines hm-lines-in" aria-labelledby="hero-in">
          {#each COMES_IN as line (line.key)}
            <li data-thread={line.strand}>
              <span>{$t(`home.mgr.hero.${line.key}`)}</span>
              {@render bead(line)}
            </li>
          {/each}
        </ul>
      </div>
      <div class="hm-heart" data-heart role="img" aria-label={$t('home.mgr.hero.heartAria')}>
        {#if !sceneOn}<HeartStill />{/if}
      </div>
      <div class="hm-side hm-side-out">
        <p class="hm-side-title" id="hero-out">{$t('home.mgr.hero.outTitle')}</p>
        <ul class="hm-lines" aria-labelledby="hero-out">
          {#each HOLDS as line (line.key)}
            <li data-thread={line.strand}>
              {@render bead(line)}
              <span>{$t(`home.mgr.hero.${line.key}`)}</span>
            </li>
          {/each}
        </ul>
      </div>
    </div>

    <div class="hm-field">
      {@render bead(TIP, 'hm-bead-tip')}
      <HeroIntent id="hero-intent" />
    </div>

    <!-- phones only: the brief, each part at the end of its thread, and the
         sentence the two lists above say on a wide screen -->
    <div class="hm-phone">
      <BriefMoments />
      <div class="hm-phone-head">
        <p class="hm-phone-greet">{$t('home.mgr.brief.greeting')}</p>
        <span class="hm-sample">{$t('home.mgr.hero.sample')}</span>
      </div>
      <ul>
        {#each PHONE_ROWS as row, i (row.name)}
          <li data-thread={row.strand} style:--lane={PHONE_ROWS.length - i}>
            {@render bead(row, 'hm-bead-lane')}
            <span class="hm-phone-text">
              <b>{$t(`home.mgr.brief.${row.name}`)}</b>
              <small>{$t(`home.mgr.brief.${row.meta}`)}</small>
              {#if row.clock}<span class="hm-phone-clock"><BriefClock /></span>{/if}
            </span>
            {#if row.share}<span class="hm-phone-share" dir="ltr">{$t(`home.mgr.brief.${row.share}`)}</span>{/if}
          </li>
        {/each}
      </ul>
      <div class="hm-phone-lev" data-thread={PHONE_LEV.strand}>
        {@render bead(PHONE_LEV, 'hm-bead-lane')}
        <BriefLev bead={false} />
      </div>
      <p class="hm-soft">{$t('home.mgr.hero.lead')}</p>
    </div>

    <div class="hm-cta-row">
      <button type="button" data-cta="demo" class="hm-btn hm-btn-outline" onclick={() => (demoOpen = true)}>
        {$t('demo.button')}
      </button>
      <a href={regHref} class="hm-textlink">
        {$t('home.mgr.hero.startRikma')} <span aria-hidden="true">{arrow}</span>
      </a>
      {#if ideaVideo}
        <button type="button" class="hm-textlink hm-watch" onclick={watchIdea}>
          <span aria-hidden="true">▶</span>
          {$t('home.videos.ideaToRikmaCta')}
        </button>
      {/if}
    </div>
  </section>

  <!-- ============ THE MORNING: where every thread arrives ============ -->
  <section id="morning" class="hm-morning">
    <div class="hm-morning-copy">
      <h2 class="hm-h2 hm-h2-xl">{$t('home.mgr.morning.title')}</h2>
      <p class="hm-soft">{$t('home.mgr.morning.sub')}</p>
      <a href="#demo" class="hm-textlink">{$t('home.split.ctaSecondary')} ↓</a>
      {#if heroStats.length}
        <dl class="hm-stats">
          {#each heroStats as [count, key] (key)}
            <div>
              <dt>{$t(key)}</dt>
              <dd>{count}</dd>
            </div>
          {/each}
        </dl>
      {/if}
    </div>
    <div class="hm-morning-card">
      <BriefCard />
    </div>
  </section>

  <!-- ============ THE PROBLEM: where agreements live today ============ -->
  <StitchStory />

  <!-- ============ TWO VERBS ============ -->
  <section id="verbs" class="hm-section hm-verbs">
    <div class="hm-center-head">
      <span class="hm-eyebrow">{$t('home.mgr.verbs.eyebrow')}</span>
      <h2 class="hm-h2 hm-h2-xl">{$t('home.mgr.verbs.title')}</h2>
    </div>

    <div class="hm-verbs-grid">
      <article class="hm-verb">
        <span class="hm-icon"><EntityIcon kind="wish" size={22} /></span>
        <h3 class="hm-h3">{$t('home.mgr.verbs.needTitle')}</h3>
        <ul class="hm-ticks">
          {#each ['need1', 'need2', 'need3', 'need4'] as k (k)}
            <li>{$t(`home.mgr.verbs.${k}`)}</li>
          {/each}
        </ul>
        <div class="hm-pill-row">
          <a href="/wish/new" class="hm-btn hm-btn-ink" data-cta="verbs:need">
            {$t('home.mgr.verbs.needCta')} <span aria-hidden="true">{arrow}</span>
          </a>
          <a href="/made-for-you" class="hm-textlink" data-sveltekit-prefetch>{$t('home.concierge.more')}</a>
          {#if conciergeVideo}
            <button type="button" class="hm-textlink hm-watch" onclick={watchConcierge}>
              <span aria-hidden="true">▶</span>
              {$t('home.videos.conciergeCta')}
            </button>
          {/if}
        </div>
      </article>

      <!-- the seam: two threads meeting in one heart - decoration only -->
      <div class="hm-seam" aria-hidden="true">
        <svg viewBox="0 0 60 200" preserveAspectRatio="none">
          <path class="a" d="M8 0 C 8 70, 30 80, 30 100" />
          <path class="b" d="M52 0 C 52 70, 30 80, 30 100" />
          <path class="c" d="M30 112 L30 200" />
        </svg>
        <span class="hm-seam-heart">
          <svg viewBox="0 0 26 24" width="22" height="20">
            <path d="M13 22C6 17 2 13 2 8a5.5 5.5 0 0 1 11-1.5A5.5 5.5 0 0 1 24 8c0 5-4 9-11 14z" fill="currentColor" />
          </svg>
        </span>
      </div>

      <article class="hm-verb hm-verb-do">
        <span class="hm-icon hm-icon-accent"><EntityIcon kind="rikma" size={22} /></span>
        <h3 class="hm-h3">{$t('home.mgr.verbs.doTitle')}</h3>
        <ul class="hm-ticks">
          {#each ['do1', 'do2', 'do3', 'do4'] as k (k)}
            <li>{$t(`home.mgr.verbs.${k}`)}</li>
          {/each}
        </ul>
        <div class="hm-pill-row">
          <a href={regHref} class="hm-btn hm-btn-primary" data-cta="verbs:do">
            {$t('home.mgr.verbs.doCta')} <span aria-hidden="true">{arrow}</span>
          </a>
          <a href="/shop" class="hm-textlink" data-sveltekit-prefetch>{$t('home.mgr.verbs.shopCta')}</a>
          {#if shopVideo}
            <button type="button" class="hm-textlink hm-watch" onclick={watchShop}>
              <span aria-hidden="true">▶</span>
              {$t('home.videos.shopCta')}
            </button>
          {/if}
        </div>
      </article>
    </div>

    <a href="#top" class="hm-verbs-close">
      {$t('home.mgr.verbs.close')} <span aria-hidden="true">↑</span>
    </a>
  </section>

  <!-- ============ ONE DAY OF SHIRA ============ -->
  <section id="day" class="hm-band hm-day">
    <div class="hm-day-head">
      <span class="hm-eyebrow">{$t('home.mgr.day.eyebrow')}</span>
      <h2 class="hm-h2 hm-h2-xl">{$t('home.mgr.day.title')}</h2>
      <p class="hm-body">{$t('home.mgr.day.note')}</p>
    </div>
    <ol class="hm-day-list">
      {#each DAY as d (d.n)}
        <li class:hm-day-key={d.n === '3'}>
          <time class="hm-day-time" dir="ltr">{$t(`home.mgr.day.t${d.n}`)}</time>
          <span class="hm-day-knot" aria-hidden="true"></span>
          <div class="hm-day-body">
            {#if d.role}
              <span class="hm-day-role hm-day-{d.role}">{$t(`home.mgr.day.${d.role}`)}</span>
            {/if}
            <p>{$t(`home.mgr.day.d${d.n}`)}</p>
          </div>
        </li>
      {/each}
    </ol>
  </section>

  <!-- ============ THE AGREEMENT CYCLE ============ -->
  <section id="cycle" class="hm-section hm-cycle">
    <div class="hm-center-head">
      <span class="hm-eyebrow">{$t('home.mgr.cycle.eyebrow')}</span>
      <h2 class="hm-h2 hm-h2-xl">{$t('home.mgr.cycle.title')}</h2>
      <p class="hm-body">{$t('home.mgr.cycle.lead')}</p>
    </div>

    <nav class="hm-rail" aria-label={$t('home.mgr.cycle.title')}>
      <ol>
        {#each STATIONS as s (s.n)}
          <li>
            <a href={s.href}>
              <span class="hm-rail-dot"><EntityIcon kind={s.icon} size={20} /></span>
              <span class="hm-rail-n" dir="ltr">{s.n}</span>
              <span class="hm-rail-name">{$t(`home.mgr.cycle.s${s.n}`)}</span>
            </a>
          </li>
        {/each}
      </ol>
    </nav>

    <div class="hm-st-pair">
      <article id="st-1" class="hm-st-card">
        {@render station(1)}
        <p class="hm-h3">{$t('home.mgr.cycle.s1d')}</p>
        <a href="/demand" class="hm-textlink" data-sveltekit-prefetch>
          {$t('home.mgr.cycle.s1cta')} <span aria-hidden="true">{arrow}</span>
        </a>
      </article>
      <article id="st-2" class="hm-st-card">
        {@render station(2)}
        <p class="hm-h3">{$t('home.mgr.cycle.s2d')}</p>
        <a href="/guid/ai" class="hm-textlink" data-sveltekit-prefetch>
          {$t('home.mgr.cycle.s2cta')} <span aria-hidden="true">{arrow}</span>
        </a>
      </article>
    </div>
  </section>

  <!-- station 3: agreed (the night band) -->
  <section id="consensus" class="hm-night">
    <div class="hm-night-copy">
      {@render station(3, true)}
      <h2 class="hm-h2 hm-h2-xl">{$t('home.consensus.title')}</h2>
      <p class="hm-body hm-night-lead">{$t('home.mgr.cycle.s3d')}</p>
      <p class="hm-body">{$t('home.summary.s2')}</p>
      <ul class="hm-choices">
        {#each ['c1', 'c2', 'c3'] as c (c)}
          <li>
            <b>{$t(`home.consensus.${c}_t`)}</b>
            <span>{$t(`home.consensus.${c}_d`)}</span>
          </li>
        {/each}
      </ul>
      <a href="/consensus" class="hm-btn hm-btn-night hm-btn-lg">
        {$t('home.consensus.cta')} <span aria-hidden="true">{arrow}</span>
      </a>
    </div>

    <!-- An illustration of a vote card, not a control: the "buttons" are
         spans, so nothing here pretends to be pressable. -->
    <figure class="hm-vote" aria-label={$t('home.consensus.vote.caption')}>
      <div class="hm-vote-top">
        <span class="hm-badge">{$t('home.consensus.vote.open')}</span>
        <span class="hm-muted hm-vote-clock">
          <EntityIcon kind="timer" size={15} />{$t('home.consensus.vote.left')}
        </span>
      </div>
      <p class="hm-h3">{$t('home.consensus.vote.title')}</p>
      <div class="hm-vote-people">
        <span class="hm-avatars" aria-hidden="true">
          <span style:background={PALETTE[0]}></span>
          <span style:background={PALETTE[1]}></span>
          <span style:background={PALETTE[2]}></span>
          <span class="hm-avatar-wait"></span>
        </span>
        <span class="hm-muted">{$t('home.consensus.vote.count', { approved: 3, total: 4 })}</span>
      </div>
      <span class="hm-vote-progress" aria-hidden="true"><span></span></span>
      <span class="hm-vote-actions" aria-hidden="true">
        <span class="on">{$t('home.consensus.vote.approve')}</span>
        <span>{$t('home.consensus.vote.talk')}</span>
        <span>{$t('home.consensus.vote.counter')}</span>
      </span>
      <figcaption class="hm-muted">{$t('home.consensus.vote.note')}</figcaption>
    </figure>
  </section>

  <!-- station 4: counted. "So who pays me?" is the question a lifelong
       employee arrives with; the formula answers it without words in the SVG. -->
  <section id="formula" class="hm-section hm-st4">
    <div class="hm-st-intro">
      {@render station(4)}
      <p class="hm-h3">{$t('home.mgr.cycle.s4d')}</p>
    </div>
    <FormulaStory />
    <p class="hm-yours-line">
      <b>{$t('home.yours.quote')}</b>
      <a href="/its-yours" class="hm-textlink" data-sveltekit-prefetch>
        {$t('home.yours.cta')} <span aria-hidden="true">{arrow}</span>
      </a>
    </p>
  </section>

  <!-- station 5: split. The H2 stays: "50/50 is not fairness" is the long
       tail this page ranks for. The four 50/50 pains are on /partnership. -->
  <section id="split" class="hm-section hm-split">
    <div class="hm-split-copy">
      {@render station(5)}
      <h2 class="hm-h2 hm-h2-xl">{$t('home.split.title')}</h2>
      <p class="hm-body">{$t('home.split.lead')}</p>
      <p class="hm-body hm-split-five">{$t('home.mgr.cycle.s5d')}</p>
    </div>

    <div class="hm-card hm-compare">
      <div class="hm-compare-head">
        <div>
          <h3 class="hm-h3">{$t('home.split.calc.title')}</h3>
          <p class="hm-muted">{$t('home.split.previewSub')}</p>
        </div>
        <div class="hm-seg" role="group" aria-label={$t('home.split.viewLabel')}>
          <button
            type="button"
            aria-pressed={splitView === 'given'}
            onclick={() => (splitView = 'given')}>{$t('home.split.byGiven')}</button
          >
          <button
            type="button"
            aria-pressed={splitView === 'equal'}
            onclick={() => (splitView = 'equal')}>{$t('home.split.byEqual')}</button
          >
        </div>
      </div>

      <ul class="hm-bars">
        {#each SPLIT as row, i (row.k)}
          {@const share = splitView === 'given' ? row.share : equalShare}
          <li>
            <span class="hm-bar-name">{$t(`home.split.calc.${row.k}`)}</span>
            <span class="hm-bar-track">
              <span class="hm-bar-fill" style:width="{share}%" style:background={PALETTE[i]}></span>
              <span class="hm-bar-equal" style:inset-inline-start="{equalShare}%"></span>
            </span>
            <span class="hm-bar-value" dir="ltr">{pct.format(share / 100)}</span>
          </li>
        {/each}
      </ul>
      <p class="hm-legend">
        <span class="hm-legend-line" aria-hidden="true"></span>
        {$t('home.split.equalLine', { percent: pct.format(equalShare / 100) })}
      </p>

      <p class="hm-formula">{$t('home.split.formula')}</p>
      <p class="hm-body">{$t('home.split.calc.punch')}</p>

      <div class="hm-pill-row">
        <button
          type="button"
          class="hm-btn hm-btn-primary"
          aria-expanded={splitDemoOpen}
          aria-controls="split-demo"
          onclick={() => (splitDemoOpen = !splitDemoOpen)}
        >
          {splitDemoOpen ? $t('home.splitDemo.hide') : $t('home.splitDemo.show')}
          <span aria-hidden="true">{splitDemoOpen ? '▴' : '▾'}</span>
        </button>
        <a href="/partnership" class="hm-btn hm-btn-outline" data-sveltekit-prefetch>
          {$t('home.split.depthCta')} <span aria-hidden="true">{arrow}</span>
        </a>
      </div>
    </div>

    {#if splitDemoOpen}
      <!-- The real thing: the same calculation `prPr/hachcal.svelte` runs on
           rikma data, opened on the four partners the card above shows. -->
      <div id="split-demo" class="hm-split-demo">
        <SplitCalculator initialPartners={4} />
      </div>
    {/if}
  </section>

  <!-- station 6: summed up - and back to where the page started -->
  <section id="st-6" class="hm-section hm-st6">
    <div class="hm-st6-card">
      {@render station(6)}
      <p class="hm-h2">{$t('home.mgr.cycle.s6d')}</p>
      <a href="#top" class="hm-textlink">{$t('home.mgr.cycle.s6cta')} <span aria-hidden="true">↑</span></a>
    </div>
  </section>

  <!-- ============ LEV ============ -->
  <section id="lev" class="hm-band hm-lev">
    <div class="hm-center-head">
      <span class="hm-eyebrow">{$t('home.mgr.lev.eyebrow')}</span>
      <h2 class="hm-h2 hm-h2-xl">{$t('home.mgr.lev.title')}</h2>
    </div>

    <div class="hm-lev-grid">
      {#each LEV_JOBS as j (j)}
        <article class="hm-lev-job">
          <h3 class="hm-lev-verb">{$t(`home.mgr.lev.${j}`)}</h3>
          <p class="hm-muted">{$t(`home.mgr.lev.${j}d`)}</p>
          <p class="hm-lev-say">
            <span class="hm-lev-say-mark" aria-hidden="true">✦</span>
            <span>{$t(`home.mgr.lev.${j}ex`)}</span>
          </p>
        </article>
      {/each}
      <article class="hm-lev-never">
        <h3 class="hm-lev-verb">{$t('home.mgr.lev.never')}</h3>
        <p>{$t('home.mgr.lev.neverD')}</p>
        <p class="hm-lev-rule">{$t('home.mgr.lev.rule')}</p>
      </article>
    </div>

    <div class="hm-lev-notes">
      <p>
        {$t('home.mgr.lev.mcp')}
        <a href="/mcp" class="hm-inline-link" data-sveltekit-prefetch>{$t('home.mgr.lev.mcpCta')}</a>
      </p>
      <p>
        {$t('home.mgr.lev.also')}
        <a href="/guid" class="hm-inline-link" data-sveltekit-prefetch>{$t('home.mgr.lev.alsoCta')}</a>
      </p>
      <p class="hm-muted">{$t('home.platform.agentsNote')}</p>
    </div>

    <!-- The live peek: a working demo of the inside, before signing up. -->
    <div id="demo" class="hm-peek">
      <div class="hm-peek-head">
        <h3 class="hm-h2">{$t('home.mgr.lev.peekTitle')}</h3>
        <p class="hm-muted">{$t('home.peek.sub')}</p>
      </div>
      <ProductPeek bare />
    </div>
  </section>

  <!-- ============ PRICING ============
       After Lev, opening with the neutrality line: a marketplace earns from
       attention and match fees, so "we don't charge for search or leads" is
       the sharpest proof this is not one. -->
  <section id="pricing" class="hm-section hm-pricing" aria-labelledby="hm-pricing-title">
    <div class="hm-pricing-card">
      <div class="hm-pricing-head">
        <span class="hm-eyebrow">{$t('home.pricing.eyebrow')}</span>
        <h2 id="hm-pricing-title" class="hm-h2">{$t('home.pricing.title')}</h2>
        <span class="hm-pricing-free">{$t('home.pricing.free')}</span>
      </div>
      <div class="hm-pricing-body">
        <p class="hm-pricing-neutral">{$t('home.mgr.pricing.neutral')}</p>
        <p>{$t('home.pricing.costs')}</p>
        <p>{$t('home.pricing.why')}</p>
        <p class="hm-pricing-invite">{$t('home.pricing.invite')}</p>
        <div class="hm-pill-row">
          <a href={regHref} class="hm-btn hm-btn-ink">{$t('home.sections.modelCta')}</a>
          <a href="/project/1/support" class="hm-btn hm-btn-outline" data-sveltekit-prefetch>
            {$t('home.pricing.give')}
          </a>
          <a href="/project/1" class="hm-textlink" data-sveltekit-prefetch>
            {$t('home.pricing.rikma')} <span aria-hidden="true">{arrow}</span>
          </a>
        </div>
      </div>
    </div>
  </section>

  <!-- ============ FAQ + DEEPER ============ -->
  <section id="faq" class="hm-section hm-faq">
    <div class="hm-faq-list">
      <h2 class="hm-h2">{$t('home.sections.faqTitle')}</h2>
      {#each FAQ as [q, a], i (q)}
        <details class="hm-q" open={i === 0}>
          <summary>{$t(q)}</summary>
          <p>{$t(a)}</p>
        </details>
      {/each}
      <a href="/faq" class="hm-textlink" data-sveltekit-prefetch>
        {$t('home.nav.faq')} <span aria-hidden="true">{arrow}</span>
      </a>
    </div>
    <div class="hm-deeper">
      <span class="hm-eyebrow">{$t('home.deeper.eyebrow')}</span>
      <h3 class="hm-h2">{$t('home.deeper.title')}</h3>
      {#each DEEPER as card (card.href)}
        <a
          href={card.href}
          class="hm-deep"
          class:hm-deep-accent={card.key === 'why'}
          data-sveltekit-prefetch
        >
          <span>
            <b>{$t(`home.${card.key}.eyebrow`)}</b>
            <span class="hm-muted">{$t(`home.${card.key}.title`)}</span>
          </span>
          <span aria-hidden="true" class="hm-go-arrow">{arrow}</span>
        </a>
      {/each}
    </div>

    <nav class="hm-more" aria-label={$t('home.mgr.moreWays')}>
      <span class="hm-more-label">{$t('home.mgr.moreWays')}</span>
      {#each DOORS as [key, href] (key)}
        <a {href} data-sveltekit-prefetch>{$t(`home.audience.${key}`)}</a>
      {/each}
      <a href="/structure" class="hm-more-map" data-sveltekit-prefetch>
        {$t('home.audience.structureCta')} <span aria-hidden="true">{arrow}</span>
      </a>
    </nav>
  </section>

  <!-- ============ FINAL CTA: the field again ============ -->
  <section class="hm-final">
    <svg viewBox="0 0 120 110" width="88" height="80" aria-hidden="true">
      <path
        d="M60 100 C 30 78, 10 60, 12 38 C 14 20, 30 12, 44 15 C 52 17, 57 23, 60 30 C 63 23, 68 17, 76 15 C 90 12, 106 20, 108 38 C 110 60, 90 78, 60 100 Z"
        class="a"
      />
      <path
        d="M60 92 C 36 74, 20 58, 22 40 C 24 27, 35 22, 45 24 C 52 26, 57 31, 60 38 C 63 31, 68 26, 75 24 C 85 22, 96 27, 98 40 C 100 58, 84 74, 60 92 Z"
        class="b"
      />
    </svg>
    <h2 class="hm-h2 hm-h2-xl">{$t('home.mgr.final.title')}</h2>
    <p>{$t('home.mgr.final.sub')}</p>
    <div class="hm-final-field">
      <HeroIntent id="final-intent" compact />
    </div>
    <div class="hm-pill-row">
      <a href={regHref} class="hm-btn hm-btn-final hm-btn-lg">{$t('home.cta.register')}</a>
      <button type="button" data-cta="demo" class="hm-btn hm-btn-final-outline hm-btn-lg" onclick={() => (demoOpen = true)}>
        {$t('demo.button')}
      </button>
      <a href="/login" class="hm-textlink">{$t('home.cta.login')}</a>
    </div>
    <p class="hm-final-note">{$t('demo.reassure')}</p>
    <a href={loveMapUrl($locale)} class="hm-textlink">
      {$t('home.sections.proofTitle')} · {$t('home.sections.mapCta')}
    </a>
    <a href="/project/1" class="hm-textlink" data-sveltekit-prefetch>
      {$t('home.nav.whoBuiltCta')} <span aria-hidden="true">{arrow}</span>
    </a>
  </section>
  <!-- ============ FOOTER ============ -->
  <footer class="hm-footer">
    <!-- The Store badge rides with the logo, at the footer's top start: the far
         end of its last row is where the fixed motion control and a11y button sit. -->
    <div class="hm-footer-brand">
      {@render logo(24)}
      <StoreBadge size="sm" />
      <ChromeTimerInvite variant="badge" source="home" />
      <!-- The same profiles as sameAs in app.html's Organization JSON-LD;
           change them together. -->
      <div class="hm-social">
        <a
          href="https://www.facebook.com/1lev1"
          target="_blank"
          rel="noopener me"
          aria-label={$t('home.nav.facebook')}
          title={$t('home.nav.facebook')}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">
            <path
              d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"
            />
          </svg>
        </a>
        <a
          href="https://www.youtube.com/@1lev1-videos"
          target="_blank"
          rel="noopener me"
          aria-label={$t('home.nav.youtube')}
          title={$t('home.nav.youtube')}
        >
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor">
            <path
              d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"
            />
          </svg>
        </a>
      </div>
    </div>
    <nav aria-label={$t('home.nav.footer')}>
      <a href="#pricing">{$t('home.pricing.nav')}</a>
      <a href="/faq" data-sveltekit-prefetch>{$t('home.nav.faq')}</a>
      <a href="/guid" data-sveltekit-prefetch>{$t('home.nav.guide')}</a>
      <a href="/shop" data-sveltekit-prefetch>{$t('home.nav.shop')}</a>
      <a href="/plugins" data-sveltekit-prefetch>{$t('common.footer.plugins')}</a>
      <a href="/its-yours" data-sveltekit-prefetch>{$t('home.nav.itsYours')}</a>
      <a href="/why" data-sveltekit-prefetch>{$t('home.nav.why')}</a>
      <a href="/structure" data-sveltekit-prefetch>{$t('home.nav.structure')}</a>
      <a href="/project/1" data-sveltekit-prefetch>{$t('home.nav.whoBuilt')}</a>
      {#if $lang == 'he'}
        <a href="https://agreement.1lev1.com" target="_blank" rel="noopener">{$t('home.nav.about')}</a>
      {/if}
      <a href={loveMapUrl($locale)} target="_blank" rel="noopener"
        >{$t('home.nav.agreementMap')}</a
      >
      <a href="/download" data-sveltekit-prefetch>{$t('common.footer.app')}</a>
    </nav>
  </footer>
</div>

<!-- Pause / hide the scene. Outside the `{#if $sceneVisible}` on purpose: the
     control that hides the artwork is also the only way back to it. -->
<MotionControl />

<!-- Pinned CTA row, phone only - a phone would otherwise have them only at the
     far end of the page. Sits just above the site's bottom nav. -->
<div class="hm-pinned" dir={$isRtl ? 'rtl' : 'ltr'}>
  <a href={regHref}>{$t('home.bottomCta.register')}</a>
  <button type="button" data-cta="demo" onclick={() => (demoOpen = true)}>{$t('home.bottomCta.demo')}</button>
  <a href="/login">{$t('home.bottomCta.login')}</a>
</div>

<DemoRequest bind:open={demoOpen} source="fpage" onWatchRecorded={watchRecorded} />

<VideoModal
  bind:open={videoOpen}
  {videoId}
  title={videoTitle}
  closeLabel={$t('home.videos.close')}
/>

<style>
  /* ===== tokens: theme × mode ============================================ */
  .hm {
    /* the heart's four threads - the same colours as THREAD_COLORS */
    --hm-t0: #b98510;
    --hm-t1: #d6247f;
    --hm-t2: #c9a032;
    --hm-t3: #15849c;
    --hm-bg: #fbf6ea;
    --hm-surface: #fffdf7;
    --hm-ink: #2b2110;
    --hm-ink2: #4a3c22;
    --hm-muted: #6b5a3a;
    --hm-line: rgb(138 106 21 / 0.2);
    --hm-accent: #b80069;
    --hm-accent-soft: #fce9f1;
    --hm-accent-deep: #8a0050;
    --hm-cta-bg: #b80069;
    --hm-cta-ink: #fff7d6;
    --hm-gold: #eee8aa;
    --hm-gold-ink: #574010;
    --hm-goldink: #8a6a15;
    --hm-chip: #f1eada;
    --hm-track: #f4eedf;
    --hm-glow-a: #fce9f1;
    --hm-glow-b: #fff3c9;
    --hm-night-bg: #1a130a;
    --hm-night-glow-a: #3a2a10;
    --hm-night-glow-b: #4a0a30;
    --hm-night-ink: #fbf6ea;
    --hm-night-muted: #d9cca8;
    --hm-night-gold: #f0c040;
    --hm-night-pink: #ff5cad;
    --hm-final-bg: #b80069;
    --hm-final-glow: #ff4fa8;
    --hm-final-ink: #fff7d6;
    --hm-map-bg: #0e3b45;
    --hm-map-ink: #ecfeff;
    --hm-radius: 22px;
    --hm-radius-lg: 28px;
    --hm-pill: 999px;
    --hm-shadow: 0 24px 60px rgb(87 64 16 / 0.1);
    --hm-display: 'Frank Ruhl Libre', 'Noto Serif', Georgia, serif;
    --hm-display-weight: 900;
    /* the quiet voice under a headline */
    --hm-soft: 'Bellefair', Georgia, serif;
    --hm-gutter: clamp(16px, 6vw, 120px);
  }
  :global(html.dark) .hm {
    --hm-t0: #f0c040;
    --hm-t1: #ff5cad;
    --hm-t2: #ffe7a0;
    --hm-t3: #3cc4de;
    --hm-bg: #150f08;
    --hm-surface: #211810;
    --hm-ink: #f6efd9;
    --hm-ink2: #e6dab9;
    --hm-muted: #c4b48e;
    --hm-line: rgb(240 192 64 / 0.18);
    --hm-accent: #ff7abf;
    --hm-accent-soft: rgb(255 92 173 / 0.14);
    --hm-accent-deep: #ffb3d9;
    --hm-cta-bg: #f0c040;
    --hm-cta-ink: #1a130a;
    --hm-gold: rgb(240 192 64 / 0.16);
    --hm-gold-ink: #f0c040;
    --hm-goldink: #f0c040;
    --hm-chip: rgb(246 239 217 / 0.08);
    --hm-track: rgb(246 239 217 / 0.1);
    --hm-glow-a: #3d0a2a;
    --hm-glow-b: #4a2a0c;
    --hm-night-bg: #0c0804;
    --hm-final-bg: #7a0645;
    --hm-final-glow: #b80069;
    --hm-shadow: 0 24px 60px rgb(0 0 0 / 0.4);
  }
  :global(html.business) .hm {
    --hm-t0: #1d4ed8;
    --hm-t1: #64748b;
    --hm-t2: #94a3b8;
    --hm-t3: #0e7490;
    --hm-bg: #f4f1ea;
    --hm-surface: #ffffff;
    --hm-ink: #0f172a;
    --hm-ink2: #1e293b;
    --hm-muted: #475569;
    --hm-line: #ddd6c6;
    --hm-accent: #1d4ed8;
    --hm-accent-soft: #dbeafe;
    --hm-accent-deep: #1e3a8a;
    --hm-cta-bg: #1d4ed8;
    --hm-cta-ink: #f8fafc;
    --hm-gold: #f5eacb;
    --hm-gold-ink: #6b4f05;
    --hm-goldink: #1e40af;
    --hm-chip: #f7f4ec;
    --hm-track: #e9e3d6;
    --hm-glow-a: #dbeafe;
    --hm-glow-b: #fbf9f4;
    --hm-night-bg: #0f172a;
    --hm-night-glow-a: #1e3a8a;
    --hm-night-glow-b: #13254a;
    --hm-night-ink: #f8fafc;
    --hm-night-muted: #cbd5e1;
    --hm-night-gold: #93c5fd;
    --hm-night-pink: #60a5fa;
    --hm-final-bg: #1d4ed8;
    --hm-final-glow: #3b82f6;
    --hm-final-ink: #f8fafc;
    --hm-radius: 6px;
    --hm-radius-lg: 8px;
    --hm-pill: 6px;
    --hm-shadow: 0 1px 3px rgb(15 23 42 / 0.1), 0 12px 32px rgb(15 23 42 / 0.08);
    --hm-display: 'Heebo', sans-serif;
    --hm-display-weight: 800;
    --hm-soft: 'Heebo', sans-serif;
  }
  :global(html.business.dark) .hm {
    --hm-t0: #60a5fa;
    --hm-t1: #cbd5e1;
    --hm-t2: #94a3b8;
    --hm-t3: #38bdf8;
    --hm-bg: #0b1220;
    --hm-surface: #111a2e;
    --hm-ink: #e2e8f0;
    --hm-ink2: #cbd5e1;
    --hm-muted: #94a3b8;
    --hm-line: rgb(148 163 184 / 0.2);
    --hm-accent: #60a5fa;
    --hm-accent-soft: rgb(96 165 250 / 0.14);
    --hm-accent-deep: #bfdbfe;
    --hm-cta-bg: #60a5fa;
    --hm-cta-ink: #0b1220;
    --hm-gold: rgb(96 165 250 / 0.14);
    --hm-gold-ink: #93c5fd;
    --hm-goldink: #93c5fd;
    --hm-chip: rgb(148 163 184 / 0.12);
    --hm-track: rgb(148 163 184 / 0.16);
    --hm-glow-a: #13254a;
    --hm-glow-b: #0f1a30;
    --hm-night-bg: #060b16;
    --hm-final-bg: #1e3a8a;
    --hm-final-glow: #1d4ed8;
    --hm-shadow: 0 12px 32px rgb(0 0 0 / 0.35);
  }
  /* Frank Ruhl Libre has no Arabic; a serif fallback there is a system Naskh
     of unknown quality, so Arabic keeps the body face for display too. */
  .hm.hm-plaindisplay {
    --hm-display: 'Heebo', sans-serif;
  }
  /* Hebrew headlines and buttons speak in Sababa, the brand's own hand. It is a
     narrow face, drawn small on its em, so this copy of it is set larger: sizes
     on the page stay the ones every other language uses. It has no Latin, so
     "Lev" and prices fall through to Heebo. */
  @font-face {
    font-family: 'Sababa Home';
    src: url('/fonts/NbmSababaHL1-Bold.otf') format('opentype');
    font-weight: 700 900;
    font-display: swap;
    size-adjust: 112%;
  }
  :global(html:not(.business)) .hm.hm-hebrew {
    --hm-display: 'Sababa Home', 'Heebo', sans-serif;
    --hm-btn-face: 'Sababa Home', 'Heebo', sans-serif;
  }
  .hm.hm-hebrew .hm-h1 {
    letter-spacing: 0;
  }
  :global(html:not(.business)) .hm.hm-hebrew .hm-hero .hm-h1 {
    font-size: clamp(38px, 4.7vw, 68px);
  }

  /* ===== base ============================================================= */
  .hm {
    background: var(--hm-bg);
    color: var(--hm-ink);
    font-family: 'Heebo', sans-serif;
    overflow-x: clip;
    padding-bottom: 136px; /* clears the pinned CTA row + bottom nav on phones */
  }
  @media (min-width: 640px) {
    .hm {
      padding-bottom: 0;
    }
  }
  /* A global rule (`.tiptap p, h1, h2, h3, a, li, ul`, its selector list
     missing the prefix) gives every heading and list the background of its
     parent. On a gradient band that paints a flat box behind the text, so
     here they are transparent again; a list with its own fill is declared
     later and still wins. */
  .hm :is(h1, h2, h3, ul, li) {
    background-color: transparent;
  }
  /* :where() keeps this at element specificity, so a link's own class (the
     dark map card, a button) always wins over "inherit". */
  :where(.hm) a {
    color: inherit;
    text-decoration: none;
  }
  .hm section,
  .hm [id] {
    scroll-margin-top: 80px;
  }

  .hm-logo {
    display: inline-flex;
    align-items: center;
    gap: 1px;
    font-family: var(--hm-display);
    font-weight: 900;
    line-height: 1;
    color: var(--hm-ink);
  }
  .hm-logo svg {
    color: var(--hm-accent);
  }

  /* type */
  .hm-h1 {
    margin: 0;
    font-family: var(--hm-display);
    font-weight: var(--hm-display-weight);
    font-size: clamp(38px, 5.4vw, 74px);
    line-height: 1.04;
    letter-spacing: -0.5px;
    color: var(--hm-ink);
    text-wrap: balance;
  }
  /* Cyrillic and Spanish run a third longer than the Hebrew this was set for */
  :global(html[lang='ru']) .hm-h1,
  :global(html[lang='es']) .hm-h1 {
    font-size: clamp(34px, 3.7vw, 54px);
  }
  /* Devanagari hangs its vowel signs above and below the line */
  :global(html[lang='hi']) .hm-h1 {
    line-height: 1.24;
  }
  /* Kana and kanji fill their whole square, so lines need air between them */
  :global(html[lang='ja']) .hm-h1 {
    font-size: clamp(32px, 4vw, 58px);
    line-height: 1.24;
  }
  .hm-h2 {
    margin: 0;
    font-family: var(--hm-display);
    font-weight: var(--hm-display-weight);
    font-size: clamp(28px, 3.2vw, 44px);
    line-height: 1.12;
    color: var(--hm-ink);
  }
  .hm-h2-xl {
    font-size: clamp(32px, 3.8vw, 54px);
    line-height: 1.08;
  }
  .hm-h3 {
    margin: 0;
    font-weight: 800;
    font-size: clamp(19px, 1.8vw, 24px);
    line-height: 1.35;
  }
  .hm-h4 {
    margin: 0;
    font-weight: 800;
    font-size: 18px;
    line-height: 1.35;
  }
  /* the quiet voice under a headline */
  .hm-soft {
    margin: 0;
    font-family: var(--hm-soft);
    font-size: clamp(18px, 1.5vw, 21px);
    line-height: 1.5;
    color: var(--hm-ink2);
    max-width: 480px;
  }
  .hm-body {
    margin: 0;
    font-size: 17px;
    line-height: 1.65;
    color: var(--hm-ink2);
  }
  .hm-sub {
    margin: 6px 0 0;
    font-size: 17px;
    color: var(--hm-muted);
  }
  .hm-muted {
    margin: 0;
    font-size: 15px;
    line-height: 1.55;
    color: var(--hm-muted);
  }
  .hm-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 1.5px;
    color: var(--hm-goldink);
  }

  /* buttons */
  .hm-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 20px;
    border-radius: var(--hm-pill);
    border: 1.5px solid transparent;
    background: transparent;
    font: inherit;
    font-family: var(--hm-btn-face, inherit);
    font-weight: 700;
    font-size: 16px;
    line-height: 1.2;
    text-align: center;
    cursor: pointer;
    transition:
      transform 0.2s,
      box-shadow 0.2s,
      background-color 0.2s;
  }
  .hm-btn:hover {
    transform: translateY(-1px);
  }
  .hm-btn:focus-visible,
  .hm a:focus-visible,
  .hm summary:focus-visible,
  .hm-seg button:focus-visible {
    outline: 2px solid var(--hm-accent);
    outline-offset: 3px;
  }
  .hm-btn-lg {
    min-height: 56px;
    padding: 0 28px;
    font-size: 18px;
  }
  .hm .hm-btn-primary {
    background: var(--hm-cta-bg);
    color: var(--hm-cta-ink);
    box-shadow: 0 8px 22px rgb(184 0 105 / 0.22);
  }
  :global(html.business) .hm .hm-btn-primary {
    box-shadow: none;
  }
  .hm-btn-outline {
    background: var(--hm-surface);
    border-color: var(--hm-line);
    color: var(--hm-ink);
  }
  .hm-btn-outline:hover {
    border-color: var(--hm-accent);
  }
  .hm-btn-soft {
    background: var(--hm-accent-soft);
    border-color: color-mix(in srgb, var(--hm-accent) 40%, transparent);
    color: var(--hm-accent-deep);
  }
  .hm-btn-quiet {
    color: var(--hm-ink);
  }
  .hm .hm-btn-ink {
    background: var(--hm-ink);
    color: var(--hm-bg);
    white-space: nowrap;
  }
  .hm .hm-textlink {
    /* these stand alone, not inside a sentence, so they owe a full touch
       target like any button */
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    font-weight: 700;
    font-size: 16px;
    color: var(--hm-goldink);
    /* the global tiptap rule would paint the band's colour flat under it */
    background-color: transparent;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  /* a link-looking button: the text link's look, none of a button's chrome */
  .hm .hm-watch {
    gap: 6px;
    background: none;
    border: 0;
    padding: 0;
    font-family: inherit;
    cursor: pointer;
  }
  .hm-pill-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }

  .hm-icon {
    width: 46px;
    height: 46px;
    flex-shrink: 0;
    border-radius: 15px;
    background: var(--hm-gold);
    color: var(--hm-gold-ink);
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  :global(html.business) .hm-icon {
    border-radius: 6px;
  }
  .hm-icon-accent {
    background: var(--hm-cta-bg);
    color: var(--hm-cta-ink);
  }
  .hm-badge {
    align-self: flex-start;
    padding: 4px 12px;
    border-radius: var(--hm-pill);
    background: var(--hm-accent-soft);
    color: var(--hm-accent-deep);
    font-size: 13px;
    font-weight: 700;
  }
  .hm-card {
    background: var(--hm-surface);
    border: 1px solid var(--hm-line);
    border-radius: var(--hm-radius-lg);
    box-shadow: var(--hm-shadow);
  }

  /* section shells */
  .hm-section {
    padding: clamp(56px, 7vw, 104px) var(--hm-gutter);
  }
  .hm-band {
    padding: clamp(48px, 6vw, 88px) var(--hm-gutter);
    background: var(--hm-surface);
    border-block: 1px solid var(--hm-line);
    display: flex;
    flex-direction: column;
    gap: 28px;
  }
  .hm-center-head {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    text-align: center;
    max-width: 800px;
    margin: 0 auto 48px;
  }

  /* ===== header =========================================================== */
  .hm-header {
    position: sticky;
    top: 0;
    z-index: 600;
    display: flex;
    align-items: center;
    gap: 24px;
    height: 68px;
    padding: 0 var(--hm-gutter);
    background: color-mix(in srgb, var(--hm-bg) 88%, transparent);
    backdrop-filter: blur(12px);
    border-bottom: 1px solid var(--hm-line);
  }
  .hm-home {
    display: inline-flex;
    min-height: 44px;
    align-items: center;
  }
  .hm-anchors {
    display: none;
    flex: 1;
    min-width: 0;
    gap: clamp(14px, 1.4vw, 28px);
    font-weight: 500;
    font-size: 15px;
    color: var(--hm-ink2);
  }
  /* a label never breaks in two: long locales (ru, es) drop the two page
     links below 1360px instead of stacking the bar onto two lines */
  .hm-anchors a {
    white-space: nowrap;
  }
  .hm-anchor-more {
    display: none;
  }
  @media (min-width: 1360px) {
    .hm-anchor-more {
      display: inline;
    }
  }
  .hm-anchors a:hover {
    color: var(--hm-accent);
  }
  .hm-header-actions {
    margin-inline-start: auto;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .hm-hide-sm {
    display: none;
  }
  @media (min-width: 640px) {
    .hm-hide-sm {
      display: inline-flex;
    }
  }
  @media (min-width: 1100px) {
    .hm-anchors {
      display: flex;
    }
  }


  /* ===== hero ============================================================= */
  .hm-hero {
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding: clamp(12px, 2.6vh, 24px) var(--hm-gutter) 44px;
    background:
      radial-gradient(ellipse 44% 520px at 50% 400px, var(--hm-glow-a) 0%, transparent 74%),
      var(--hm-bg);
  }
  /* app.postcss sets every div, p, span, label and input in Bellefair, by
     element. These two sections are set in the page's own face; one class
     and one element, so any rule that names a face of its own still wins. */
  :global(.hm) :where(.hm-hero, .hm-morning) :global(:is(div, p, span, label, input)) {
    font-family: inherit;
  }
  .hm-hero > * {
    position: relative;
    z-index: 1;
  }
  .hm-hero > .hm-scene {
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
  }
  .hm-hero .hm-h1 {
    max-width: 1180px;
    font-size: clamp(36px, 4.1vw, 60px);
    text-align: center;
  }

  /* what goes in · the heart · what comes out. The heart gives way on a low
     screen, so the field under it stays in the first view. */
  .hm-trio {
    --heart: clamp(270px, 46vh, 416px);
    display: grid;
    grid-template-columns: minmax(250px, 1fr) minmax(0, var(--heart)) minmax(250px, 1fr);
    align-items: center;
    column-gap: clamp(8px, 5vw, 90px);
    width: 100%;
    max-width: 1240px;
    margin-top: clamp(4px, 2.4vh, 22px);
  }
  .hm-heart {
    aspect-ratio: 1.105; /* HEART_RATIO */
    min-width: 0;
  }
  .hm-side {
    min-width: 0;
  }
  .hm-side-out {
    justify-self: end;
  }
  .hm-side-title {
    margin: 0 0 20px;
    font-family: var(--hm-soft);
    font-size: 21px;
    line-height: 1.4;
    color: var(--hm-muted);
  }
  .hm-lines {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 24px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .hm-lines-in {
    gap: 34px;
  }
  .hm-lines li {
    display: flex;
    align-items: center;
    gap: 14px;
    font-weight: 800;
    font-size: clamp(17px, 1.45vw, 20px);
    line-height: 1.25;
  }
  /* where a thread meets the page */
  .hm-bead {
    flex-shrink: 0;
    box-sizing: border-box;
    width: 18px;
    height: 18px;
    border-radius: 999px;
    border: 3px solid var(--bead);
    background: var(--hm-bg);
  }
  .hm-field {
    display: flex;
    justify-content: center;
    width: 100%;
    max-width: 640px;
    margin-top: clamp(22px, 4.2vh, 40px);
  }
  .hm-hero .hm-bead-tip {
    position: absolute;
    z-index: 2;
    top: -9px;
    inset-inline-start: calc(50% - 9px);
  }
  .hm-hero .hm-cta-row {
    justify-content: center;
  }
  .hm-phone {
    display: none;
  }
  /* a tablet: the heart over the two lists, its threads falling to them */
  @media (max-width: 1023px) {
    .hm-trio {
      grid-template-columns: 1fr 1fr;
      align-items: start;
      gap: 28px 16px;
    }
    .hm-heart {
      order: -1;
      grid-column: 1 / -1;
      justify-self: center;
      width: min(100%, var(--heart));
    }
  }
  /* a phone: the heart right under the headline, then the field, then the
     brief's lines at the ends of the threads that pass behind it */
  @media (max-width: 759px) {
    .hm-hero {
      gap: 12px;
      padding-top: 16px;
      background:
        radial-gradient(ellipse 90% 330px at 50% 340px, var(--hm-glow-a) 0%, transparent 74%),
        var(--hm-bg);
    }
    .hm-trio {
      display: block;
      margin-top: 6px;
    }
    .hm-side,
    .hm-hero .hm-bead-tip {
      display: none;
    }
    .hm-heart {
      width: min(78%, 330px);
      margin-inline: auto;
    }
    .hm-field {
      margin-top: 22px;
    }
    .hm-phone {
      display: block;
      width: 100%;
      margin-top: 22px;
      --lanes: 62px;
    }
    .hm-phone-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-top: 34px;
      padding-inline-start: var(--lanes);
    }
    .hm-phone-clock {
      display: flex;
      margin-top: 8px;
    }
    /* Lev's card reaches past the text edge, so its thread lands on it */
    .hm-phone-lev {
      position: relative;
      margin-inline: -10px;
      margin-bottom: 34px;
    }
    .hm-hero .hm-phone-lev .hm-bead-lane {
      top: -8px;
      inset-inline-start: 14px;
      background: var(--hm-night-bg);
    }
    .hm-phone-greet {
      margin: 0;
      font-family: var(--hm-display);
      font-weight: var(--hm-display-weight);
      font-size: 26px;
      line-height: 1.1;
    }
    .hm-phone ul {
      display: flex;
      flex-direction: column;
      gap: 18px;
      margin: 18px 0 26px;
      padding: 0;
      list-style: none;
    }
    .hm-phone li {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 48px;
      padding-inline-start: var(--lanes);
    }
    .hm-hero .hm-bead-lane {
      position: absolute;
      top: 4px;
      inset-inline-start: calc(2px + var(--lane) * 12px);
      width: 16px;
      height: 16px;
    }
    .hm-phone-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .hm-phone-text b {
      font-size: 17px;
      font-weight: 800;
      line-height: 1.35;
    }
    .hm-phone-text small {
      font-size: 14px;
      line-height: 1.4;
      color: var(--hm-muted);
    }
    .hm-phone-share {
      font-weight: 800;
      font-size: 24px;
      color: var(--hm-accent);
    }
    .hm-hero .hm-cta-row {
      justify-content: flex-start;
      width: 100%;
    }
  }
  .hm-sample {
    flex-shrink: 0;
    padding: 3px 11px;
    border-radius: var(--hm-pill);
    border: 1px dashed var(--hm-muted);
    font-size: 13px;
    font-weight: 700;
    color: var(--hm-muted);
  }

  /* "Your agreement center": the badge that names the place, right above the headline */
  .hm-not {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px 6px 12px;
    border-radius: var(--hm-pill);
    background: var(--hm-surface);
    border: 1px solid var(--hm-line);
    font-size: 17px;
    font-weight: 800;
    letter-spacing: 0.4px;
    color: var(--hm-ink);
  }
  .hm-not svg {
    fill: var(--hm-accent);
  }

  .hm-cta-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 18px;
  }

  /* ===== the morning ====================================================== */
  .hm-morning {
    display: grid;
    grid-template-columns: 1fr;
    gap: 40px;
    padding: clamp(48px, 6.6vw, 96px) var(--hm-gutter) clamp(56px, 7.2vw, 104px);
    background: var(--hm-surface);
    border-top: 1px solid var(--hm-line);
  }
  .hm-morning-copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 20px;
    min-width: 0;
  }
  .hm-morning-card {
    display: flex;
    justify-content: center;
    min-width: 0;
  }
  @media (min-width: 1000px) {
    .hm-morning {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 48px;
    }
    .hm-morning-copy {
      padding-top: 24px;
    }
  }
  /* on a phone the hero already told the brief, line by line */
  @media (max-width: 759px) {
    .hm-morning-card {
      display: none;
    }
  }
  .hm-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 20px 44px;
    margin: 28px 0 0;
    padding-top: 28px;
    border-top: 1px solid var(--hm-line);
  }
  .hm-stats div {
    display: flex;
    flex-direction: column-reverse;
    gap: 4px;
  }
  .hm-stats dd {
    margin: 0;
    font-weight: 800;
    font-size: clamp(30px, 2.8vw, 40px);
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .hm-stats dt {
    font-size: 15px;
    color: var(--hm-muted);
  }

  /* ===== two verbs ======================================================== */
  .hm-verbs-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px;
    max-width: 1120px;
    margin: 0 auto;
  }
  @media (min-width: 900px) {
    .hm-verbs-grid {
      grid-template-columns: minmax(0, 1fr) 64px minmax(0, 1fr);
      gap: 0;
      align-items: stretch;
    }
  }
  .hm-verb {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: clamp(22px, 3vw, 36px);
    border-radius: var(--hm-radius-lg);
    background: var(--hm-surface);
    border: 1px solid var(--hm-line);
    box-shadow: var(--hm-shadow);
  }
  .hm-verb-do {
    background:
      radial-gradient(ellipse 80% 60% at 100% 0%, var(--hm-accent-soft) 0%, transparent 70%),
      var(--hm-surface);
  }
  .hm-verb .hm-pill-row {
    margin-top: auto;
  }
  .hm-ticks {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .hm-ticks li {
    position: relative;
    padding-inline-start: 30px;
    font-size: 16.5px;
    line-height: 1.55;
    color: var(--hm-ink2);
  }
  /* a check for a bullet - not mirrored, a check reads the same both ways */
  .hm-ticks li::before {
    content: '';
    position: absolute;
    inset-inline-start: 6px;
    top: 0.32em;
    width: 7px;
    height: 13px;
    border-style: solid;
    border-color: var(--hm-accent);
    border-width: 0 2.5px 2.5px 0;
    border-radius: 1px;
    transform: rotate(45deg);
  }
  .hm-seam {
    position: relative;
    display: none;
  }
  @media (min-width: 900px) {
    .hm-seam {
      display: block;
    }
  }
  .hm-seam svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: none;
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-dasharray: 8 6;
  }
  .hm-seam .a {
    stroke: var(--hm-goldink);
  }
  .hm-seam .b {
    stroke: var(--hm-accent);
  }
  .hm-seam .c {
    stroke: var(--hm-ink);
    opacity: 0.4;
  }
  .hm-seam-heart {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border-radius: 999px;
    background: var(--hm-surface);
    border: 1px solid var(--hm-line);
    color: var(--hm-accent);
    box-shadow: var(--hm-shadow);
  }
  .hm .hm-verbs-close {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 10px;
    width: fit-content;
    min-height: 44px;
    margin: 28px auto 0;
    font-family: var(--hm-display);
    font-weight: 700;
    font-size: clamp(20px, 2vw, 26px);
    color: var(--hm-ink);
  }
  .hm-verbs-close span {
    color: var(--hm-accent);
  }

  /* ===== one day of Shira ================================================= */
  .hm-day {
    display: grid;
    grid-template-columns: 1fr;
    gap: 36px;
  }
  @media (min-width: 1000px) {
    .hm-day {
      grid-template-columns: minmax(0, 0.85fr) minmax(0, 1fr);
      gap: 72px;
      align-items: start;
    }
    .hm-day-head {
      position: sticky;
      top: 100px;
    }
  }
  .hm-day-head {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .hm-day-list {
    position: relative;
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  /* the day's thread, behind the knots */
  .hm-day-list::before {
    content: '';
    position: absolute;
    top: 18px;
    bottom: 18px;
    inset-inline-start: 97px;
    border-inline-start: 2.5px dashed color-mix(in srgb, var(--hm-accent) 45%, transparent);
  }
  .hm-day-list li {
    position: relative;
    display: grid;
    grid-template-columns: 78px 40px minmax(0, 1fr);
    align-items: start;
    padding: 14px 0;
  }
  .hm-day-time {
    font-family: var(--hm-display);
    font-weight: 700;
    font-size: 24px;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    color: var(--hm-goldink);
    text-align: end;
  }
  .hm-day-knot {
    justify-self: center;
    width: 14px;
    height: 14px;
    margin-top: 8px;
    border-radius: 999px;
    background: var(--hm-surface);
    border: 3px solid var(--hm-accent);
  }
  .hm-day-body {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    padding: 2px 0 6px;
  }
  .hm-day-body p {
    margin: 0;
    font-size: 17px;
    line-height: 1.6;
    color: var(--hm-ink2);
  }
  .hm-day-role {
    padding: 2px 10px;
    border-radius: var(--hm-pill);
    font-size: 12.5px;
    font-weight: 800;
  }
  .hm-day-roleBuyer {
    background: var(--hm-gold);
    color: var(--hm-gold-ink);
  }
  .hm-day-roleMaker {
    background: var(--hm-accent-soft);
    color: var(--hm-accent-deep);
  }
  .hm-day-key .hm-day-body {
    padding: 14px 16px;
    border-radius: 18px;
    background: var(--hm-bg);
    border: 1.5px solid var(--hm-accent);
    box-shadow: var(--hm-shadow);
  }
  .hm-day-key .hm-day-body p {
    color: var(--hm-ink);
    font-weight: 600;
  }
  .hm-day-key .hm-day-knot {
    background: var(--hm-accent);
    box-shadow: 0 0 0 6px var(--hm-accent-soft);
  }

  /* ===== the agreement cycle =============================================== */
  .hm-cycle {
    padding-bottom: clamp(32px, 4vw, 56px);
  }
  .hm-cycle .hm-center-head {
    margin-bottom: 36px;
  }
  .hm-rail {
    max-width: 1080px;
    margin: 0 auto 40px;
  }
  .hm-rail ol {
    position: relative;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 18px 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  @media (min-width: 760px) {
    .hm-rail ol {
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }
    /* one running stitch through all six stations */
    .hm-rail ol::before {
      content: '';
      position: absolute;
      top: 27px;
      inset-inline: 8%;
      border-top: 2.5px dashed color-mix(in srgb, var(--hm-accent) 50%, transparent);
    }
  }
  .hm-rail a {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    text-align: center;
  }
  .hm-rail-dot {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    border-radius: 999px;
    background: var(--hm-surface);
    border: 1.5px solid var(--hm-line);
    color: var(--hm-ink2);
    box-shadow: 0 10px 24px -14px rgb(43 33 16 / 0.4);
    transition:
      transform 0.2s,
      border-color 0.2s,
      color 0.2s;
  }
  .hm-rail a:hover .hm-rail-dot {
    transform: translateY(-3px);
    border-color: var(--hm-accent);
    color: var(--hm-accent);
  }
  .hm-rail-n {
    position: absolute;
    top: -4px;
    inset-inline-end: calc(50% - 34px);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 22px;
    height: 22px;
    border-radius: 999px;
    background: var(--hm-ink);
    color: var(--hm-bg);
    font-size: 12px;
    font-weight: 800;
  }
  .hm-rail-name {
    font-weight: 800;
    font-size: 15px;
  }
  .hm-st-pair {
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px;
    max-width: 1080px;
    margin: 0 auto;
  }
  @media (min-width: 760px) {
    .hm-st-pair {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  .hm-st-card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    padding: clamp(20px, 2.6vw, 30px);
    border-radius: var(--hm-radius);
    background: var(--hm-surface);
    border: 1px solid var(--hm-line);
  }
  .hm-station {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    font-weight: 800;
    letter-spacing: 0.6px;
    color: var(--hm-goldink);
  }
  .hm-station-n {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 999px;
    background: var(--hm-accent);
    color: var(--hm-cta-ink);
    font-size: 13px;
  }
  .hm-station-night {
    color: var(--hm-night-gold);
  }
  .hm-station-night .hm-station-n {
    background: var(--hm-night-pink);
    color: var(--hm-night-bg);
  }
  .hm-night .hm-night-lead {
    color: var(--hm-night-ink);
    font-weight: 600;
  }
  .hm-st4 {
    padding-bottom: 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
  }
  .hm-st-intro {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    text-align: center;
    max-width: 680px;
  }
  .hm-yours-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 4px 16px;
    margin: 0;
    text-align: center;
  }
  .hm-yours-line b {
    font-family: var(--hm-display);
    font-weight: var(--hm-display-weight);
    font-size: clamp(22px, 2.4vw, 32px);
    color: var(--hm-accent);
  }
  #split {
    padding-top: 40px;
  }
  .hm-split-five {
    color: var(--hm-ink);
    font-weight: 600;
  }
  .hm-st6 {
    padding-top: 8px;
  }
  .hm-st6-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    max-width: 820px;
    margin: 0 auto;
    padding: clamp(28px, 4vw, 48px);
    border-radius: var(--hm-radius-lg);
    border: 1.5px dashed color-mix(in srgb, var(--hm-accent) 45%, transparent);
    text-align: center;
  }

  /* ===== Lev ================================================================ */
  .hm-lev .hm-center-head {
    margin-bottom: 8px;
  }
  .hm-lev-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 14px;
  }
  @media (min-width: 700px) {
    .hm-lev-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @media (min-width: 1100px) {
    .hm-lev-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }
  .hm-lev-job,
  .hm-lev-never {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 24px;
    border-radius: var(--hm-radius);
    background: var(--hm-bg);
    border: 1px solid var(--hm-line);
  }
  .hm-lev-verb {
    margin: 0;
    font-family: var(--hm-display);
    font-weight: var(--hm-display-weight);
    font-size: 30px;
    line-height: 1.1;
  }
  .hm-lev-job .hm-muted {
    flex: 1;
  }
  /* what Lev would actually say: a small speech card, ink on gold */
  .hm-lev-say {
    display: flex;
    gap: 8px;
    margin: 0;
    padding: 12px 14px;
    border-radius: 14px;
    border-start-start-radius: 4px;
    background: var(--hm-gold);
    color: var(--hm-gold-ink);
    font-size: 14.5px;
    font-weight: 600;
    line-height: 1.5;
  }
  .hm-lev-say-mark {
    color: var(--hm-accent);
  }
  .hm-lev-never {
    background:
      radial-gradient(ellipse 70% 60% at 90% 10%, var(--hm-night-glow-b) 0%, transparent 70%),
      var(--hm-night-bg);
    border-color: transparent;
    color: var(--hm-night-ink);
  }
  .hm-lev-never .hm-lev-verb {
    color: var(--hm-night-gold);
  }
  .hm-lev-never p {
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--hm-night-muted);
  }
  .hm-lev-never .hm-lev-rule {
    margin-top: auto;
    padding-top: 12px;
    border-top: 1px dashed color-mix(in srgb, var(--hm-night-gold) 40%, transparent);
    font-family: var(--hm-display);
    font-weight: 700;
    font-size: 21px;
    line-height: 1.3;
    color: var(--hm-night-ink);
  }
  .hm-lev-notes {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-width: 860px;
  }
  .hm-lev-notes p {
    margin: 0;
    font-size: 16px;
    line-height: 1.6;
    color: var(--hm-ink2);
  }
  .hm .hm-inline-link {
    font-weight: 700;
    color: var(--hm-goldink);
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .hm-peek {
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: clamp(18px, 3vw, 32px);
    border-radius: var(--hm-radius-lg);
    background: var(--hm-bg);
    border: 1px solid var(--hm-line);
  }
  .hm-peek-head {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  /* ===== pricing ============================================================= */
  .hm-pricing-body .hm-pricing-neutral {
    font-family: var(--hm-display);
    font-weight: 700;
    font-size: clamp(19px, 1.8vw, 24px);
    line-height: 1.4;
    color: var(--hm-ink);
  }

  /* ===== more ways to start ================================================== */
  .hm-more {
    grid-column: 1 / -1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    padding-top: 24px;
    border-top: 1px solid var(--hm-line);
  }
  .hm-more-label {
    margin-inline-end: 6px;
    font-weight: 800;
    font-size: 15px;
    color: var(--hm-muted);
  }
  .hm-more a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 14px;
    border-radius: var(--hm-pill);
    border: 1px solid var(--hm-line);
    font-size: 14.5px;
    font-weight: 600;
    color: var(--hm-ink2);
    transition: border-color 0.2s;
  }
  .hm-more a:hover {
    border-color: var(--hm-accent);
  }
  .hm .hm-more .hm-more-map {
    gap: 6px;
    border-color: transparent;
    color: var(--hm-goldink);
    font-weight: 800;
  }
  .hm-go-arrow {
    font-weight: 800;
    color: var(--hm-accent);
  }

  /* ===== final: the field again ================================================ */
  .hm-final-field {
    display: flex;
    justify-content: center;
    width: 100%;
    color: var(--hm-ink);
  }

  @media (prefers-reduced-motion: reduce) {
    .hm-rail-dot,
    .hm-more a {
      transition: none;
    }
  }

  /* ===== split ============================================================ */
  .hm-split {
    display: grid;
    grid-template-columns: 1fr;
    gap: 40px;
    align-items: start;
  }
  @media (min-width: 1000px) {
    .hm-split {
      grid-template-columns: minmax(0, 0.9fr) minmax(0, 1fr);
      gap: 64px;
    }
  }
  .hm-split-copy {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .hm-compare {
    display: flex;
    flex-direction: column;
    gap: 20px;
    padding: clamp(20px, 3vw, 36px);
  }
  .hm-compare-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 14px 20px;
  }
  .hm-seg {
    display: inline-flex;
    align-self: flex-start;
    padding: 4px;
    border-radius: var(--hm-pill);
    background: var(--hm-chip);
  }
  .hm-seg button {
    min-height: 44px;
    padding: 0 14px;
    border: 0;
    border-radius: var(--hm-pill);
    background: transparent;
    color: var(--hm-muted);
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .hm-seg button[aria-pressed='true'] {
    background: var(--hm-ink);
    color: var(--hm-bg);
    font-weight: 700;
  }
  .hm-bars {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .hm-bars li {
    display: grid;
    grid-template-columns: 72px 1fr 64px;
    gap: 12px;
    align-items: center;
  }
  .hm-bar-name {
    font-weight: 700;
    font-size: 16px;
  }
  .hm-bar-track {
    position: relative;
    height: 24px;
    border-radius: 999px;
    background: var(--hm-track);
  }
  .hm-bar-fill {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    border-radius: 999px;
    transition: width 0.6s cubic-bezier(0.34, 1.3, 0.64, 1);
  }
  .hm-bar-equal {
    position: absolute;
    top: -4px;
    bottom: -4px;
    width: 2px;
    background: var(--hm-ink);
    opacity: 0.35;
  }
  .hm-bar-value {
    font-weight: 800;
    font-size: 17px;
    text-align: end;
    font-variant-numeric: tabular-nums;
  }
  .hm-legend {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: -6px 0 0;
    font-size: 13px;
    color: var(--hm-muted);
  }
  .hm-legend-line {
    width: 2px;
    height: 14px;
    background: var(--hm-ink);
    opacity: 0.35;
  }
  .hm-formula {
    margin: 0;
    padding: 16px 20px;
    border-radius: 18px;
    background: var(--hm-ink);
    color: var(--hm-bg);
    font-family: var(--hm-display);
    font-weight: 700;
    font-size: clamp(17px, 1.7vw, 22px);
    line-height: 1.4;
    text-align: center;
  }
  :global(html.business) .hm-formula {
    border-radius: 6px;
  }
  .hm-split-demo {
    grid-column: 1 / -1;
  }
  @media (prefers-reduced-motion: reduce) {
    .hm-bar-fill,
    .hm-btn {
      transition: none;
    }
  }

  /* ===== consensus: the night band ======================================= */
  .hm-night {
    display: grid;
    grid-template-columns: 1fr;
    gap: 40px;
    align-items: center;
    margin: 0 clamp(8px, 3vw, 48px);
    padding: clamp(40px, 6vw, 88px) clamp(20px, 5vw, 72px);
    border-radius: clamp(24px, 3vw, 40px);
    background:
      radial-gradient(ellipse 50% 80% at 85% 20%, var(--hm-night-glow-a) 0%, transparent 70%),
      radial-gradient(ellipse 40% 60% at 10% 90%, var(--hm-night-glow-b) 0%, transparent 70%),
      var(--hm-night-bg);
    color: var(--hm-night-ink);
  }
  :global(html.business) .hm-night {
    border-radius: 8px;
  }
  :global(html.dark) .hm-night {
    border: 1px solid var(--hm-line);
  }
  @media (min-width: 1000px) {
    .hm-night {
      grid-template-columns: minmax(0, 1fr) minmax(0, 500px);
      gap: 72px;
    }
  }
  .hm-night-copy {
    display: flex;
    flex-direction: column;
    gap: 20px;
    align-items: flex-start;
  }
  .hm-night .hm-h2 {
    color: var(--hm-night-ink);
  }
  .hm-night .hm-body {
    color: var(--hm-night-muted);
    max-width: 580px;
  }
  .hm-choices {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 12px;
    width: 100%;
    margin: 4px 0;
    padding: 0;
    list-style: none;
  }
  .hm-choices li {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 16px;
    border-radius: 18px;
    background: rgb(251 246 234 / 0.06);
    border: 1px solid color-mix(in srgb, var(--hm-night-gold) 28%, transparent);
  }
  :global(html.business) .hm-choices li {
    border-radius: 6px;
  }
  .hm-choices b {
    font-size: 18px;
    color: var(--hm-night-gold);
  }
  .hm-choices span {
    font-size: 14px;
    line-height: 1.5;
    color: var(--hm-night-muted);
  }
  .hm .hm-btn-night {
    background: var(--hm-night-gold);
    color: var(--hm-night-bg);
  }

  .hm-vote {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin: 0;
    padding: 26px;
    border-radius: var(--hm-radius-lg);
    background: var(--hm-surface);
    color: var(--hm-ink);
    box-shadow: 0 30px 80px rgb(0 0 0 / 0.45);
  }
  .hm-vote-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .hm-vote-clock {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 600;
  }
  .hm-vote-people {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .hm-avatars {
    display: flex;
  }
  .hm-avatars span {
    width: 34px;
    height: 34px;
    border-radius: 999px;
    border: 2px solid var(--hm-surface);
  }
  .hm-avatars span + span {
    margin-inline-start: -10px;
  }
  .hm-avatars .hm-avatar-wait {
    background: var(--hm-chip);
    border: 2px dashed var(--hm-muted);
  }
  .hm-vote-progress {
    height: 8px;
    border-radius: 999px;
    background: var(--hm-chip);
    overflow: hidden;
  }
  .hm-vote-progress span {
    display: block;
    width: 75%;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, var(--hm-accent), #f0c040);
  }
  :global(html.business) .hm-vote-progress span {
    background: var(--hm-accent);
  }
  .hm-vote-actions {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .hm-vote-actions span {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 46px;
    padding: 0 6px;
    border-radius: 14px;
    border: 1.5px solid var(--hm-line);
    font-weight: 700;
    font-size: 15px;
    text-align: center;
  }
  .hm-vote-actions span.on {
    background: var(--hm-cta-bg);
    border-color: var(--hm-cta-bg);
    color: var(--hm-cta-ink);
  }
  .hm-vote figcaption {
    text-align: center;
    font-size: 14px;
  }

  /* ===== pricing card ===================================================== */
  .hm-pricing {
    padding-block: clamp(32px, 4vw, 56px);
  }
  .hm-pricing-card {
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px 48px;
    padding: clamp(22px, 4vw, 40px);
    border-radius: var(--hm-radius);
    background: var(--hm-gold);
    color: var(--hm-ink);
  }
  @media (min-width: 900px) {
    .hm-pricing-card {
      grid-template-columns: minmax(260px, 2fr) 3fr;
      align-items: start;
    }
  }
  .hm-pricing-head {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  .hm-pricing-head .hm-h2 {
    margin: 0;
  }
  .hm-pricing-free {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 999px;
    border: 1.5px solid currentColor;
    color: var(--hm-ink);
    font-weight: 700;
    font-size: 15px;
  }
  .hm-pricing-body p {
    margin: 0 0 12px;
    font-size: 17px;
    line-height: 1.6;
    color: var(--hm-ink2);
  }
  .hm-pricing-body .hm-pricing-invite {
    color: var(--hm-ink);
    font-weight: 600;
  }
  .hm-pricing-body .hm-pill-row {
    margin-top: 8px;
  }
  .hm .hm-pricing-body .hm-textlink {
    color: var(--hm-ink);
  }

  /* ===== faq + deeper ===================================================== */
  .hm-faq {
    display: grid;
    grid-template-columns: 1fr;
    gap: 48px;
    align-items: start;
    padding-top: 48px;
  }
  @media (min-width: 1000px) {
    .hm-faq {
      grid-template-columns: minmax(0, 1fr) minmax(0, 480px);
      gap: 64px;
    }
  }
  .hm-faq-list,
  .hm-deeper {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .hm-faq-list .hm-h2,
  .hm-deeper .hm-h2 {
    margin-bottom: 8px;
  }
  .hm-q {
    border-radius: 18px;
    border: 1px solid var(--hm-line);
    background: transparent;
  }
  .hm-q[open] {
    background: var(--hm-surface);
  }
  .hm-q summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 44px;
    padding: 16px 22px;
    font-weight: 700;
    font-size: 17px;
    cursor: pointer;
    list-style: none;
  }
  .hm-q summary::-webkit-details-marker {
    display: none;
  }
  .hm-q summary::after {
    content: '+';
    font-size: 22px;
    font-weight: 500;
    color: var(--hm-goldink);
  }
  .hm-q[open] summary::after {
    content: '−';
    color: var(--hm-accent);
  }
  .hm-q p {
    margin: 0;
    padding: 0 22px 20px;
    font-size: 16px;
    line-height: 1.65;
    color: var(--hm-ink2);
  }
  .hm-deep {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 16px 20px;
    border-radius: 18px;
    background: var(--hm-surface);
    border: 1px solid var(--hm-line);
    transition: border-color 0.2s;
  }
  .hm-deep:hover {
    border-color: var(--hm-accent);
  }
  .hm-deep > span:first-child {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .hm-deep b {
    font-size: 16px;
  }
  .hm-deep-accent {
    background: var(--hm-accent-soft);
  }

  /* ===== final CTA ======================================================== */
  .hm-final {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
    margin: 0 clamp(8px, 3vw, 48px);
    padding: clamp(48px, 6vw, 80px) clamp(20px, 5vw, 72px);
    border-radius: clamp(24px, 3vw, 40px);
    background:
      radial-gradient(ellipse 60% 90% at 50% 0%, var(--hm-final-glow) 0%, transparent 70%),
      var(--hm-final-bg);
    color: var(--hm-final-ink);
    text-align: center;
  }
  :global(html.business) .hm-final {
    border-radius: 8px;
  }
  .hm-final .hm-h2 {
    color: var(--hm-final-ink);
  }
  .hm-final p {
    margin: 0;
    max-width: 640px;
    font-size: 19px;
    line-height: 1.6;
  }
  .hm-final .hm-pill-row {
    justify-content: center;
  }
  .hm .hm-final .hm-textlink {
    color: var(--hm-final-ink);
  }
  .hm-final .hm-final-note {
    font-size: 15px;
    opacity: 0.9;
  }
  .hm-final svg .a {
    fill: none;
    stroke: #f0c040;
    stroke-width: 5;
    stroke-linejoin: round;
  }
  .hm-final svg .b {
    fill: none;
    stroke: var(--hm-final-ink);
    stroke-width: 2.5;
    stroke-dasharray: 14 6;
  }
  :global(html.business) .hm-final svg .a {
    stroke: #93c5fd;
  }
  .hm .hm-btn-final {
    background: var(--hm-final-ink);
    color: var(--hm-final-bg);
  }
  .hm-btn-final-outline {
    border: 2px solid var(--hm-final-ink);
    color: var(--hm-final-ink);
  }

  /* ===== footer =========================================================== */
  .hm-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 20px 40px;
    padding: 40px var(--hm-gutter);
    color: var(--hm-muted);
    font-size: 15px;
  }
  .hm-footer-brand {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px 28px;
  }
  .hm-social {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .hm-social a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 44px;
    min-height: 44px;
    color: var(--hm-ink2);
  }
  .hm-social a:hover {
    color: var(--hm-accent);
  }
  .hm-footer nav {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 28px;
  }
  .hm-footer nav a {
    display: inline-flex;
    min-height: 44px;
    align-items: center;
    color: var(--hm-ink2);
  }
  .hm-footer nav a:hover {
    color: var(--hm-accent);
  }

  /* ===== pinned phone CTA ================================================= */
  .hm-pinned {
    position: fixed;
    inset-inline: 12px;
    bottom: calc(var(--foot-h, 4rem) + 0.25rem);
    z-index: 45;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
    max-width: 32rem;
    margin: 0 auto;
    padding: 6px;
    border-radius: 20px;
    background: rgb(43 33 16 / 0.92);
    backdrop-filter: blur(10px);
    box-shadow: 0 12px 32px rgb(43 33 16 / 0.35);
    font-family: 'Heebo', sans-serif;
  }
  :global(html.business) .hm-pinned {
    background: rgb(15 23 42 / 0.94);
    border-radius: 8px;
  }
  .hm-pinned > * {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 46px;
    border-radius: 14px;
    border: 0;
    font: inherit;
    font-weight: 700;
    font-size: 15px;
    text-decoration: none;
    cursor: pointer;
  }
  .hm-pinned > :nth-child(1) {
    background: #b80069;
    color: #fff7d6;
  }
  :global(html.business) .hm-pinned > :nth-child(1) {
    background: #1d4ed8;
    color: #f8fafc;
  }
  .hm-pinned > :nth-child(2) {
    background: #fbf6ea;
    color: #2b2110;
  }
  .hm-pinned > :nth-child(3) {
    background: transparent;
    border: 1.5px solid rgb(240 192 64 / 0.6);
    color: #f0c040;
  }
  :global(html.business) .hm-pinned > :nth-child(3) {
    border-color: rgb(147 197 253 / 0.6);
    color: #93c5fd;
  }
  @media (min-width: 640px) {
    .hm-pinned {
      display: none;
    }
  }
</style>
