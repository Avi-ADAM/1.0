<script>
  import { useFormatMoney } from '$lib/money/context.svelte';
  import '$lib/styles/concierge.css';
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import { uPic } from '$lib/stores/uPic.js';
  import { loadMyPic } from '$lib/stores/myPic.js';
  import { t } from '$lib/translations';
  import { page } from '$app/state';
  import ConciergeBell from '$lib/components/concierge/ConciergeBell.svelte';
  import VideoModal from '$lib/components/main/VideoModal.svelte';
  import { lang } from '$lib/stores/lang';
  import { vocabName } from '$lib/translation/vocab.svelte';
  import { VIDEO_CONCIERGE, videoFor } from '$lib/videos.js';

  /** @type {{ data: { mine: any[]; publicFeed: any[]; bell?: { id: string; name: string; count: number }[]; notices?: import('$lib/notices').Notice[] | null; queryOk: { mine: boolean; public: boolean }; uid?: string; un?: string } }} */
  let { data } = $props();
  onMount(() => void loadMyPic(data.uid));

  /* Help where the work is: the whole concierge in two and a half minutes, for readers
     of the language it is recorded in ($lib/videos.js). */
  const helpVideo = $derived(videoFor(VIDEO_CONCIERGE, $lang));
  let helpOpen = $state(false);
  const fmtMoney = useFormatMoney();


  function getUserInitials(name) {
    if (!name) return $t('concierge.new.avatarFallback');
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) {
      return parts[0].slice(0, 2);
    }
    return (parts[0]?.[0] || '') + (parts[1]?.[0] || '');
  }

  /* ===== Format helpers ===== */
  function fmtDate(iso) {
    if (!iso) return $t('concierge.no_date');
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return $t('concierge.no_date');
    return d.toLocaleDateString($lang, { day: 'numeric', month: 'short' });
  }
  function fmtBudget(n, currency) {
    if (n == null || !Number.isFinite(+n)) return $t('concierge.by_proposal');
    return fmtMoney(+n, currency);
  }
  function relativeTime(iso) {
    if (!iso) return '';
    const d = new Date(iso).getTime();
    if (!d) return '';
    const diff = (Date.now() - d) / 1000;
    if (diff < 60) return $t('concierge.just_now');
    if (diff < 3600) return $t('concierge.minutes_ago', { count: Math.round(diff / 60) });
    if (diff < 86400) return $t('concierge.hours_ago', { count: Math.round(diff / 3600) });
    if (diff < 604800) return $t('concierge.days_ago', { count: Math.round(diff / 86400) });
    return $t('concierge.weeks_ago', { count: Math.round(diff / 604800) });
  }
  function coveredFromScore(score) {
    if (typeof score !== 'number') return 0;
    return Math.max(0, Math.min(100, Math.round(score * 100)));
  }
  function eventFromStatus(status, hasProposals) {
    if (status === 'fulfilled') return $t('concierge.event.fulfilled');
    if (status === 'negotiating')
      return $t(hasProposals ? 'concierge.event.negotiating_offers' : 'concierge.event.negotiating');
    if (status === 'matching') return $t('concierge.event.matching');
    if (status === 'open')
      return $t(hasProposals ? 'concierge.event.open_offers' : 'concierge.event.open');
    if (status === 'draft') return $t('concierge.event.draft');
    if (status === 'expired') return $t('concierge.event.expired');
    if (status === 'cancelled') return $t('concierge.event.cancelled');
    return $t('concierge.event.active');
  }

  /* ===== Bridge server cards → display cards ===== */
  function toMineCard(c) {
    return {
      id: c.id,
      code: c.code,
      title: c.name,
      excerpt: c.excerpt,
      status: c.status,
      coveredPct: coveredFromScore(c.fulfillmentScore),
      proposalsCount: c.proposalsCount || 0,
      pendingCount: c.pendingCount || 0,
      missionsCount: c.missionsCount || 0,
      resourcesCount: c.resourcesCount || 0,
      lastEvent: eventFromStatus(c.status, (c.proposalsCount || 0) > 0),
      lastEventTime: relativeTime(c.createdAt),
      budget: fmtBudget(c.totalBounti, c.currency),
      whenStr: fmtDate(c.startDate),
      values: c.values || [],
      // Glow where something is waiting for the customer's answer.
      pinkAccent: c.status === 'negotiating' || (c.pendingCount || 0) > 0
    };
  }
  function toPublicCard(c) {
    return {
      id: c.id,
      code: c.code,
      author: c.authorName,
      avatar: c.authorAvatar,
      title: c.name,
      excerpt: c.excerpt,
      whenStr: fmtDate(c.startDate),
      budget: fmtBudget(c.totalBounti, c.currency),
      values: c.values || [],
      proposalsCount: c.proposalsCount || 0,
      tags: c.categories || [],
      distanceKm: null
    };
  }

  /* ===== Mock fallback (used when the server query fails) =====
     The words live in concierge.demo.* so the demo reads in the visitor's
     language; dates and budgets are formatted the same way real ones are. */
  const D = (k, vars) => $t(`concierge.demo.${k}`, vars);
  // Fixed calendar days whose weekday is part of the story (Thu / Sun / Fri).
  const demoDay = (y, m, d) =>
    new Date(y, m - 1, d).toLocaleDateString($lang, { weekday: 'short', day: 'numeric', month: 'long' });
  const demoRange = (lo, hi) => `${fmtMoney(lo)}–${fmtMoney(hi)}`;
  const initialsOf = (name) =>
    String(name || '')
      .replace(/\./g, ' ')
      .trim()
      .split(/\s+/)
      .map((w) => w[0] || '')
      .join('')
      .slice(0, 2);

  const MOCK_MINE = $derived([
    {
      id: 'demo-wish-id',
      code: 'R-7f3a91',
      title: D('mine.w1.title'),
      excerpt: D('mine.w1.excerpt'),
      status: 'negotiating',
      coveredPct: 75,
      proposalsCount: 6,
      missionsCount: 4,
      resourcesCount: 3,
      lastEvent: D('mine.w1.lastEvent'),
      lastEventTime: $t('concierge.minutes_ago', { count: 15 }),
      budget: demoRange(850, 1200),
      whenStr: demoDay(2025, 6, 19),
      values: [D('values.reciprocity'), D('values.generosity')],
      pinkAccent: true
    },
    {
      id: 'wish-2',
      code: 'R-2c9d44',
      title: D('mine.w2.title'),
      excerpt: D('mine.w2.excerpt'),
      status: 'matching',
      coveredPct: 33,
      proposalsCount: 2,
      missionsCount: 1,
      resourcesCount: 2,
      lastEvent: D('mine.w2.lastEvent'),
      lastEventTime: $t('concierge.hours_ago', { count: 4 }),
      budget: demoRange(80, 150),
      whenStr: D('mine.w2.when'),
      values: [D('values.community')]
    },
    {
      id: 'wish-3',
      code: 'R-91ef02',
      title: D('mine.w3.title'),
      excerpt: D('mine.w3.excerpt'),
      status: 'open',
      coveredPct: 0,
      proposalsCount: 0,
      missionsCount: 1,
      resourcesCount: 0,
      lastEvent: $t('concierge.event.open'),
      lastEventTime: $t('concierge.days_ago', { count: 2 }),
      budget: fmtMoney(400),
      whenStr: D('mine.w3.when'),
      values: [D('values.creativity'), D('values.community')]
    }
  ]);

  const MOCK_PUBLIC = $derived(
    [
      { n: 'p1', code: 'R-44a1b0', when: $t('concierge.pub.flexible'), budget: demoRange(250, 600),
        values: ['sustainability', 'ecology'], proposalsCount: 1, distanceKm: 4.2 },
      { n: 'p2', code: 'R-c812d1', when: demoDay(2025, 6, 22), budget: D('pub.p2.budget'),
        values: ['reciprocity', 'generosity'], proposalsCount: 3, distanceKm: 1.1 },
      { n: 'p3', code: 'R-7e3014', when: D('pub.p3.when'), budget: D('pub.p3.budget'),
        values: ['community', 'generosity'], proposalsCount: 7, distanceKm: 12.4 },
      { n: 'p4', code: 'R-5a8b09', when: demoDay(2024, 6, 14), budget: demoRange(600, 900),
        values: ['creativity', 'family'], proposalsCount: 2, distanceKm: 7.8 }
    ].map((w, i) => {
      const author = D(`pub.${w.n}.author`);
      return {
        id: `pub-${i + 1}`,
        code: w.code,
        author,
        avatar: initialsOf(author),
        title: D(`pub.${w.n}.title`),
        excerpt: D(`pub.${w.n}.excerpt`),
        whenStr: w.when,
        budget: w.budget,
        values: w.values.map((v) => D(`values.${v}`)),
        proposalsCount: w.proposalsCount,
        tags: [D(`pub.${w.n}.tag1`), D(`pub.${w.n}.tag2`)],
        distanceKm: w.distanceKm
      };
    })
  );

  /* ===== Resolved lists: real data when present, mock otherwise ===== */
  /* The design mock stands in only when the query itself failed. A real
     customer with no wishes yet used to be shown someone else's ("a day off
     for mom") as their own — the fastest way to get lost on arrival. */
  const usingMock = $derived(!data?.queryOk?.mine);
  const ALL_MINE = $derived(
    usingMock ? MOCK_MINE : (data?.mine ?? []).map(toMineCard)
  );
  const MY_WISHES = $derived(ALL_MINE.filter((w) => w.status !== 'draft'));
  const MY_DRAFTS = $derived(ALL_MINE.filter((w) => w.status === 'draft'));
  /* Same rule for the community board: an empty board is an empty board. Filling
     it with the Hebrew design mock showed every reader invented wishes. */
  const PUBLIC_FEED = $derived(
    data?.queryOk?.public === false
      ? MOCK_PUBLIC
      : (data?.publicFeed ?? []).map(toPublicCard)
  );

  const STATUS_META = {
    draft: { color: 'var(--cg-muted)', dot: 'rgb(var(--cg-muted-rgb) / 0.6)' },
    open: { color: 'var(--cg-goldhi)', dot: 'var(--cg-goldhi)' },
    matching: { color: 'var(--cg-sky)', dot: 'var(--cg-sky)' },
    negotiating: { color: 'var(--cg-pink)', dot: 'var(--cg-pink)' },
    fulfilled: { color: 'var(--cg-mint)', dot: 'var(--cg-mint)' },
    expired: { color: 'var(--cg-dim)', dot: 'rgb(var(--cg-dim-rgb) / 0.6)' },
    cancelled: { color: 'var(--cg-dim)', dot: 'rgb(var(--cg-dim-rgb) / 0.6)' }
  };

  const TABS = $derived([
    {
      id: 'mine',
      label: $t('concierge.my_wishes_tab'),
      count: MY_WISHES.length
    },
    {
      id: 'browse',
      label: $t('concierge.community_tab'),
      count: PUBLIC_FEED.length
    },
    { id: 'drafts', label: $t('concierge.drafts_tab'), count: MY_DRAFTS.length }
  ]);

  // `?tab=drafts` — the profile badge links straight to the drafts.
  let activeTab = $state(
    ['mine', 'browse', 'drafts'].includes(page.url.searchParams.get('tab') ?? '')
      ? /** @type {string} */ (page.url.searchParams.get('tab'))
      : 'mine'
  );
  let searchQ = $state('');

  const filteredMine = $derived(
    searchQ.trim()
      ? MY_WISHES.filter((w) =>
          (w.title + w.excerpt).toLowerCase().includes(searchQ.toLowerCase())
        )
      : MY_WISHES
  );
  const filteredPublic = $derived(
    searchQ.trim()
      ? PUBLIC_FEED.filter((w) =>
          (w.title + w.excerpt).toLowerCase().includes(searchQ.toLowerCase())
        )
      : PUBLIC_FEED
  );

  /* ===== Aggregate stats for the rail ===== */
  const stats = $derived({
    open: MY_WISHES.filter(
      (w) =>
        w.status !== 'fulfilled' &&
        w.status !== 'cancelled' &&
        w.status !== 'expired'
    ).length,
    fulfilled: MY_WISHES.filter((w) => w.status === 'fulfilled').length,
    proposalsTotal: MY_WISHES.reduce((s, w) => s + w.proposalsCount, 0),
    avgCovered: MY_WISHES.length
      ? Math.round(
          MY_WISHES.reduce((s, w) => s + w.coveredPct, 0) / MY_WISHES.length
        )
      : 0
  });

  const LEV_TIPS = $derived([
    { icon: '✶', kind: 'suggestion', text: D('tips.t1') },
    { icon: '?', kind: 'question', text: D('tips.t2') },
    { icon: '✦', kind: 'suggestion', text: D('tips.t3') }
  ]);

  const SAMPLE_SEEDS = $derived([
    { icon: '🎁', label: $t('concierge.seed_gift') },
    { icon: '🛠', label: $t('concierge.seed_task_hard') },
    {
      icon: '🌿',
      label:
        $t('concierge.seed_community_event') ||
        $t('concierge.seed_community_event')
    },
    { icon: '✍', label: $t('concierge.seed_free_wish') }
  ]);

  function statusColor(s) {
    return STATUS_META[s]?.color || 'var(--cg-muted)';
  }
  function statusDot(s) {
    return STATUS_META[s]?.dot || 'rgb(var(--cg-muted-rgb) / 0.6)';
  }
  function statusLabel(s) {
    return STATUS_META[s] ? $t(`concierge.status_short.${s}`) : s;
  }

  function openWish(id) {
    goto(`/concierge/${id}`);
  }
  /** To the composer, or to its plan when people are working on it together. */
  function openDraft(id) {
    goto(`/concierge/${id}`);
  }
  function newWish() {
    goto('/concierge/new');
  }
</script>

<!-- ===================================================================
     CONCIERGE HUB — wishes home + browse (M2)
     =================================================================== -->
<svelte:head>
  <title>{$t('concierge.title')}</title>
</svelte:head>

<!-- ── HEADER ─────────────────────────────────────────────────────── -->
<div class="cp">
  <header class="hdr">
    <div class="hdr-logo">
      <img src="/logo-concierge.png" class="hdr-coin" alt="Concierge" />
      <div class="hdr-brand">
        <span class="hdr-dot"></span>
        <span class="hdr-name">Concierge</span>
        <span class="hdr-sub hide-xs"
          >· {$t('concierge.personal_concierge')}</span
        >
      </div>
    </div>
    <nav class="hdr-nav hide-sm">
      <a href="/lev" class="nav-lnk">{$t('concierge.my_overview')}</a>
      <a href="/concierge" class="nav-lnk nav-act">{$t('concierge.wishes')}</a>
      <a href="/deals" class="nav-lnk">{$t('concierge.deals')}</a>
      <a href="/moach" class="nav-lnk">{$t('concierge.moach')}</a>
    </nav>
    <div class="hdr-right">
      {#if helpVideo}
        <button
          type="button"
          class="help-btn"
          onclick={() => (helpOpen = true)}
          aria-label={$t('concierge.help_video')}
          title={$t('concierge.help_video')}>?</button
        >
      {/if}
      <ConciergeBell items={data?.bell ?? []} notices={data?.notices ?? null} />
      <button class="av-btn" onclick={() => goto('/me')}>
        {#if $uPic}
          <img src={$uPic} alt={$t('concierge.new.profileAlt')} class="av-img" />
        {:else}
          {getUserInitials(data?.un)}
        {/if}
      </button>
    </div>
  </header>

  <!-- ── SHELL ──────────────────────────────────────────────────────── -->
  <div class="shell">
    <div class="wrap">
      <!-- HERO BANNER -->
      <div class="hero anim anim-d1">
        <span class="corner corner-tl"></span>
        <span class="corner corner-tr"></span>
        <span class="corner corner-bl"></span>
        <span class="corner corner-br"></span>

        <div class="hero-grid">
          <div class="hero-left">
            <div class="hero-eyebrow">{$t('concierge.personal_concierge')}</div>
            <h1 class="hero-title">{$t('concierge.hero_title')}</h1>
            <p class="hero-sub">
              {$t('concierge.hero_sub')}<br />
              <span class="hero-warm">{$t('concierge.privacy_warm')}</span>
            </p>

            <div class="hero-ctas">
              <button class="btn-jewel" onclick={newWish}
                >{$t('concierge.new_wish_btn')}</button
              >
              <a
                href="#browse"
                class="btn-ghost"
                onclick={() => (activeTab = 'browse')}
                >{$t('concierge.browse_btn')}</a
              >
              {#if helpVideo}
                <button type="button" class="btn-ghost" onclick={() => (helpOpen = true)}>
                  <span class="play-ic" aria-hidden="true">▶</span>
                  {$t('concierge.watch_btn')}
                </button>
              {/if}
            </div>

            <div class="seed-row">
              {#each SAMPLE_SEEDS as seed (seed.label)}
                <button class="seed-mini" onclick={newWish}>
                  <span class="seed-mini-icon">{seed.icon}</span>
                  <span>{seed.label}</span>
                </button>
              {/each}
            </div>
          </div>

          <!-- Mini stats column -->
          <div class="hero-right">
            <div class="stat-tile">
              <div class="stat-num">{stats.open}</div>
              <div class="stat-lbl">{$t('concierge.active_wishes')}</div>
            </div>
            <div class="stat-tile">
              <div class="stat-num" style="color:var(--cg-sky)">
                {stats.proposalsTotal}
              </div>
              <div class="stat-lbl">{$t('concierge.proposals_received')}</div>
            </div>
            <div class="stat-tile">
              <div class="stat-num" style="color:var(--cg-mint)">
                {stats.avgCovered}<span class="stat-pct">%</span>
              </div>
              <div class="stat-lbl">{$t('concierge.average_coverage')}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- TOP TOOLBAR: tabs + search -->
      <div class="toolbar anim anim-d2">
        <div class="tabs">
          {#each TABS as t (t.id)}
            <button
              class="tab {activeTab === t.id ? 'active' : ''}"
              onclick={() => (activeTab = t.id)}
            >
              {t.label}
              {#if t.count > 0}<span class="tab-pip">{t.count}</span>{/if}
            </button>
          {/each}
        </div>
        <div class="search-wrap">
          <span class="search-icon">⌕</span>
          <input
            type="text"
            bind:value={searchQ}
            placeholder={activeTab === 'mine'
              ? $t('concierge.search_mine_placeholder')
              : $t('concierge.search_community_placeholder')}
            class="search-inp"
          />
        </div>
      </div>

      <!-- MAIN LAYOUT -->
      <div class="layout">
        <!-- ── MAIN COLUMN ── -->
        <main>
          {#if activeTab === 'mine'}
            <div class="section-label">
              <span class="lead"
                ><span class="gem"></span>{$t('concierge.my_wishes_label')} · {filteredMine.length}</span
              >
            </div>

            {#if filteredMine.length === 0}
              <!-- Nothing sent yet is not "no search results". -->
              {@const firstTime = !searchQ.trim()}
              <div class="empty">
                <div class="empty-icon">✶</div>
                <div class="empty-title">
                  {firstTime
                    ? $t('concierge.no_wishes_title')
                    : $t('concierge.no_search_results')}
                </div>
                <div class="empty-sub">
                  {#if firstTime && MY_DRAFTS.length}
                    <button
                      class="empty-link"
                      onclick={() => (activeTab = 'drafts')}
                      >{$t('concierge.no_wishes_has_drafts', {
                        count: MY_DRAFTS.length
                      })}</button
                    >
                  {:else}
                    {firstTime
                      ? $t('concierge.no_wishes_sub')
                      : $t('concierge.try_another_word')}
                  {/if}
                </div>
                <button
                  class="btn-jewel"
                  style="margin-top:14px"
                  onclick={newWish}>{$t('concierge.new_wish_btn')}</button
                >
              </div>
            {:else}
              <div class="wish-grid">
                {#each filteredMine as w, i (w.id)}
                  <button
                    class="wish-card {w.pinkAccent ? 'wish-card-glow' : ''}"
                    onclick={() => openWish(w.id)}
                    style="animation-delay:{(i + 3) * 0.06}s"
                  >
                    <div class="wc-top">
                      <span
                        class="wc-status"
                        style="color:{statusColor(w.status)}"
                      >
                        <span
                          class="wc-status-dot"
                          style="background:{statusDot(
                            w.status
                          )};box-shadow:0 0 8px {statusDot(w.status)}"
                        ></span>
                        {statusLabel(w.status)}
                      </span>
                      {#if w.pendingCount > 0}
                        <span class="wc-news"
                          >{$t('concierge.pending_offers', {
                            count: w.pendingCount
                          })}</span
                        >
                      {/if}
                      <code class="wc-code">{w.code}</code>
                    </div>

                    <div class="wc-title">{w.title}</div>
                    <div class="wc-excerpt">{w.excerpt}</div>

                    <div class="wc-meta">
                      <span class="metai-sm">📅 <span>{w.whenStr}</span></span>
                      <span class="metai-sm">💰 <span>{w.budget}</span></span>
                    </div>

                    {#if w.values?.length}
                      <div class="wc-values">
                        {#each w.values as v (v)}
                          <span class="val-pill-mini">{vocabName(v, $lang)}</span>
                        {/each}
                      </div>
                    {/if}

                    <div class="wc-cov">
                      <div class="cov-track-sm">
                        <div
                          class="cov-fill-sm"
                          style="width:{w.coveredPct}%"
                        ></div>
                      </div>
                      <div class="cov-row">
                        <span
                          class="cov-pct"
                          style="color:{w.coveredPct === 100
                            ? 'var(--cg-mint)'
                            : w.coveredPct > 0
                              ? 'var(--cg-goldhi)'
                              : 'var(--cg-dim)'}"
                          >{w.coveredPct}% {$t('concierge.composed')}</span
                        >
                        <span class="cov-counts">
                          <span class="ct-num">{w.proposalsCount}</span>
                          <span class="ct-lbl">{$t('concierge.offers')}</span>
                          <span class="ct-sep">·</span>
                          <span class="ct-num">{w.missionsCount}</span>
                          <span class="ct-lbl">{$t('concierge.missions')}</span>
                          {#if w.resourcesCount > 0}
                            <span class="ct-sep">·</span>
                            <span class="ct-num">{w.resourcesCount}</span>
                            <span class="ct-lbl"
                              >{$t('concierge.resources')}</span
                            >
                          {/if}
                        </span>
                      </div>
                    </div>

                    <div class="wc-bottom">
                      <div class="wc-event">
                        <span class="gem gem-gold" style="width:5px;height:5px"
                        ></span>
                        <span class="wc-event-text">{w.lastEvent}</span>
                      </div>
                      <span class="wc-event-time">{w.lastEventTime}</span>
                    </div>
                  </button>
                {/each}

                <!-- "Create new" placeholder card -->
                <button class="wish-card wish-card-new" onclick={newWish}>
                  <div class="new-icon">✦</div>
                  <div class="new-title">
                    {$t('concierge.new_wish_card_title')}
                  </div>
                  <div class="new-sub">{$t('concierge.new_wish_card_sub')}</div>
                </button>
              </div>
            {/if}
          {/if}

          {#if activeTab === 'browse'}
            <div class="section-label" id="browse">
              <span class="lead"
                ><span class="gem gem-gold"></span>{$t(
                  'concierge.community_wishes_label'
                )} · {filteredPublic.length}</span
              >
            </div>

            <div class="filter-strip">
              {#each [{ key: 'all', label: $t('concierge.filters_all') }, { key: 'near', label: $t('concierge.filters_near_me') }, { key: 'skills', label: $t('concierge.filters_my_skills') }, { key: 'urgent', label: $t('concierge.filters_urgent') }] as f, i (f.key)}
                <button class="filter-pill {i === 0 ? 'on' : ''}"
                  >{f.label}</button
                >
              {/each}
            </div>

            {#if filteredPublic.length === 0}
              <div class="empty">
                <div class="empty-icon">✶</div>
                <div class="empty-title">
                  {$t('concierge.no_wishes_found_title')}
                </div>
                <div class="empty-sub">{$t('concierge.clear_filter_sub')}</div>
              </div>
            {:else}
              <div class="wish-grid">
                {#each filteredPublic as w, i (w.id)}
                  <button
                    class="wish-card wish-card-public"
                    onclick={() => goto(`/wish/${w.id}`)}
                    style="animation-delay:{(i + 3) * 0.06}s"
                  >
                    <div class="wc-top">
                      <div class="wc-author">
                        <div class="disc-tiny">{w.avatar}</div>
                        <div class="wc-author-meta">
                          <div class="wc-author-name">{w.author}</div>
                          <div class="wc-author-dist">
                            {w.distanceKm != null
                              ? $t('concierge.km_away', {
                                  distance: w.distanceKm
                                })
                              : $t('concierge.location_not_specified')}
                          </div>
                        </div>
                      </div>
                      <code class="wc-code">{w.code}</code>
                    </div>

                    <div class="wc-title">{w.title}</div>
                    <div class="wc-excerpt">{w.excerpt}</div>

                    <div class="wc-meta">
                      <span class="metai-sm">📅 <span>{w.whenStr}</span></span>
                      <span class="metai-sm">💰 <span>{w.budget}</span></span>
                    </div>

                    {#if w.tags?.length}
                      <div class="wc-values">
                        {#each w.tags as t (t)}
                          <span class="val-pill-mini tag">#{t}</span>
                        {/each}
                      </div>
                    {/if}

                    <div
                      class="wc-bottom"
                      style="border-top:1px solid rgb(var(--cg-gold-rgb) / .1);padding-top:12px;margin-top:14px"
                    >
                      <div class="wc-event">
                        <span class="gem gem-blue" style="width:5px;height:5px"
                        ></span>
                        <span class="wc-event-text"
                          >{$t('concierge.proposals_so_far', {
                            count: w.proposalsCount
                          })}</span
                        >
                      </div>
                      <span class="offer-link"
                        >{$t('concierge.i_can_help')}</span
                      >
                    </div>
                  </button>
                {/each}
              </div>
            {/if}
          {/if}

          {#if activeTab === 'drafts'}
            <div class="section-label">
              <span class="lead"
                ><span class="gem"></span>{$t('concierge.drafts_label')} · {MY_DRAFTS.length}</span
              >
            </div>
            {#if MY_DRAFTS.length === 0}
              <div class="empty">
                <div class="empty-icon">✎</div>
                <div class="empty-title">{$t('concierge.no_drafts_title')}</div>
                <div class="empty-sub">{$t('concierge.no_drafts_sub')}</div>
                <button
                  class="btn-jewel"
                  style="margin-top:14px"
                  onclick={newWish}>{$t('concierge.start_wish_btn')}</button
                >
              </div>
            {:else}
              <div class="wish-grid">
                {#each MY_DRAFTS as w, i (w.id)}
                  <button
                    class="wish-card"
                    onclick={() => openDraft(w.id)}
                    style="animation-delay:{(i + 1) * 0.06}s"
                  >
                    <div class="wc-top">
                      <span
                        class="wc-status"
                        style="color:{statusColor(w.status)}"
                      >
                        <span
                          class="wc-status-dot"
                          style="background:{statusDot(w.status)}"
                        ></span>
                        {statusLabel(w.status)}
                      </span>
                      <span class="wc-event-time">{w.lastEventTime}</span>
                    </div>
                    <div class="wc-title">{w.title}</div>
                    {#if w.excerpt}
                      <div class="wc-excerpt">{w.excerpt}</div>
                    {/if}
                    <div class="wc-bottom">
                      <span class="wc-event-text"
                        >{$t('concierge.draft_continue')}</span
                      >
                    </div>
                  </button>
                {/each}
              </div>
            {/if}
          {/if}

          {#if activeTab !== 'browse'}
            <!-- After their own wishes: first what they want, then what else is possible -->
            <div class="together">
              <div class="together-txt">
                <h2>{$t('concierge.new.together.title')}</h2>
                <p>{$t('concierge.plan_link')}</p>
              </div>
              <a class="btn-ghost" href="/concierge/new?together=1">{$t('concierge.new.together.go')}</a>
            </div>
          {/if}
        </main>

        <!-- ── RIGHT RAIL ── -->
        <aside class="rail">
          <!-- Lev assistant card -->
          <div class="panel lev-panel">
            <div class="lev-hdr">
              <div class="lev-av-wrap">
                <img src="/botlogo.png" alt="Lev" class="lev-av" />
                <span class="lev-online"></span>
              </div>
              <div>
                <div class="lev-title-tiny">
                  {$t('concierge.lev_agent_title')}
                </div>
                <div class="lev-sub-tiny">{$t('concierge.lev_agent_sub')}</div>
              </div>
            </div>

            <!-- The tips are sample copy about the mock wishes — shown with the
                 mock only, never beside a real customer's own list. -->
            <div class="lev-tips">
              {#each usingMock ? LEV_TIPS : [] as tip (tip.text)}
                <div class="lev-tip {tip.kind}">
                  <span class="lev-tip-icon">{tip.icon}</span>
                  <div class="lev-tip-text">{tip.text}</div>
                </div>
              {/each}
            </div>
          </div>

          <!-- Stats panel -->
          <div class="panel">
            <h4>{$t('concierge.quick_look_title')}</h4>
            <div class="kpis">
              <div class="kpi-row">
                <span class="kpi-lbl">{$t('concierge.active_wishes')}</span>
                <span class="kpi-val" style="color:var(--cg-goldhi)">{stats.open}</span>
              </div>
              <div class="kpi-row">
                <span class="kpi-lbl">{$t('concierge.stat_fulfilled')}</span>
                <span class="kpi-val" style="color:var(--cg-mint)"
                  >{stats.fulfilled}</span
                >
              </div>
              <div class="kpi-row">
                <span class="kpi-lbl">{$t('concierge.stat_proposals')}</span>
                <span class="kpi-val" style="color:var(--cg-sky)"
                  >{stats.proposalsTotal}</span
                >
              </div>
              <div class="kpi-row" style="border-bottom:none">
                <span class="kpi-lbl">{$t('concierge.average_coverage')}</span>
                <span class="kpi-val" style="color:var(--cg-pink)"
                  >{stats.avgCovered}%</span
                >
              </div>
            </div>
          </div>

          <!-- Privacy strip -->
          <div class="privacy">
            <span style="font-size:14px">🔒</span>
            <div>
              <div class="privacy-title">
                {$t('concierge.privacy_default_title')}
              </div>
              <div class="privacy-sub">
                {$t('concierge.privacy_default_sub')}
              </div>
            </div>
          </div>

          <!-- Quick links -->
          <div class="panel">
            <h4>{$t('concierge.quick_links_title')}</h4>
            <div class="quick">
              <a href="/lev" class="quick-link"
                ><span>💗</span><span>{$t('concierge.my_overview_link')}</span
                ></a
              >
              <a href="/deals" class="quick-link"
                ><span>🤝</span><span>{$t('concierge.active_deals_link')}</span
                ></a
              >
              <a href="/moach" class="quick-link"
                ><span>🧠</span><span>{$t('concierge.my_moach_link')}</span></a
              >
            </div>
          </div>
        </aside>
      </div>
      <!-- /layout -->
    </div>
    <!-- /wrap -->
  </div>
  <!-- /shell -->
</div>

<!-- /cp -->


{#if helpVideo}
  <VideoModal
    bind:open={helpOpen}
    videoId={helpVideo}
    title={$t('concierge.video_label')}
    closeLabel={$t('concierge.video_close')}
  />
{/if}

<style>
  @import url('https://fonts.googleapis.com/css2?family=Bellefair&family=Cinzel:wght@400;600;700&family=Heebo:wght@300;400;500;600;700;800&display=swap');

  /* ── Page shell ── */
  .cp {
    background: var(--cg-bg);
    color: var(--cg-ink);
    font-family: 'Heebo', 'Rubik', system-ui, sans-serif;
    min-height: 100vh;
    position: relative;
  }
  .cp::before {
    content: '';
    position: fixed;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    background:
      radial-gradient(
        ellipse 70% 50% at 10% -10%,
        rgb(var(--cg-amber-rgb) / 0.1) 0%,
        transparent 55%
      ),
      radial-gradient(
        ellipse 60% 65% at 90% 110%,
        rgb(var(--cg-pinkd-rgb) / 0.09) 0%,
        transparent 55%
      ),
      radial-gradient(
        ellipse 50% 40% at 50% 50%,
        rgb(var(--cg-mint-rgb) / 0.035) 0%,
        transparent 60%
      );
  }
  .shell {
    position: relative;
    z-index: 1;
    min-height: 100vh;
    padding: 18px 0 80px;
  }
  .wrap {
    max-width: 1280px;
    margin: 0 auto;
    padding: 0 14px;
  }
  @media (min-width: 640px) {
    .wrap {
      padding: 0 22px;
    }
  }
  @media (min-width: 1024px) {
    .wrap {
      padding: 0 28px;
    }
  }

  /* ── Responsive helpers ── */
  @media (max-width: 479px) {
    .hide-xs {
      display: none !important;
    }
  }
  @media (max-width: 767px) {
    .hide-sm {
      display: none !important;
    }
  }

  /* ── Animations ── */
  @keyframes fadeUp {
    from {
      opacity: 0;
      transform: translateY(16px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  @keyframes heroGlow {
    0%,
    100% {
      box-shadow:
        0 0 0 1px rgb(var(--cg-gold-rgb) / 0.25) inset,
        0 0 30px rgb(var(--cg-gold-rgb) / 0.1),
        0 0 80px rgb(var(--cg-pinkd-rgb) / 0.12);
    }
    50% {
      box-shadow:
        0 0 0 1px rgb(var(--cg-gold-rgb) / 0.42) inset,
        0 0 44px rgb(var(--cg-gold-rgb) / 0.2),
        0 0 120px rgb(var(--cg-pinkd-rgb) / 0.2);
    }
  }
  .anim {
    animation: fadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  .anim-d1 {
    animation-delay: 0.05s;
  }
  .anim-d2 {
    animation-delay: 0.12s;
  }
  .anim-d3 {
    animation-delay: 0.2s;
  }

  /* ── Header ── */
  .hdr {
    position: sticky;
    top: 0;
    z-index: 100;
    background: rgb(var(--cg-bg-rgb) / 0.84);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border-bottom: 1px solid rgb(var(--cg-amber-rgb) / 0.2);
    padding: 0 14px;
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  @media (min-width: 640px) {
    .hdr {
      padding: 0 24px;
      height: 64px;
    }
  }
  .hdr-logo {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
  }
  .hdr-coin {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    box-shadow: 0 0 14px rgb(var(--cg-gold-rgb) / 0.4);
  }
  .hdr-brand {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .hdr-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--cg-mint);
    box-shadow: 0 0 10px var(--cg-mint);
  }
  .hdr-name {
    font-family: 'Cinzel', serif;
    font-size: clamp(13px, 3vw, 18px);
    color: var(--cg-gold2);
    letter-spacing: 0.22em;
    text-transform: uppercase;
  }
  .hdr-sub {
    font-family: 'Bellefair', serif;
    font-size: 13px;
    color: var(--cg-muted);
  }
  .hdr-nav {
    display: flex;
    gap: 20px;
    align-items: center;
  }
  .nav-lnk {
    font-size: 13px;
    color: var(--cg-muted);
    text-decoration: none;
    letter-spacing: 0.02em;
    transition: color 0.2s;
  }
  .nav-lnk:hover {
    color: var(--cg-ink);
  }
  .nav-act {
    color: var(--cg-goldhi);
    text-shadow: 0 0 12px rgb(var(--cg-gold-rgb) / 0.4);
  }
  .hdr-right {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }
  .play-ic {
    margin-inline-end: 6px;
  }
  .help-btn {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 2px solid var(--cg-gold);
    background: transparent;
    color: var(--cg-gold2);
    font-size: 16px;
    font-weight: 700;
    line-height: 1;
    cursor: pointer;
    padding: 0;
  }
  .help-btn:hover,
  .help-btn:focus-visible {
    background: linear-gradient(135deg, var(--cg-g-s3), var(--cg-g-s4));
  }
  .av-btn {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 2px solid var(--cg-gold);
    background: linear-gradient(135deg, var(--cg-g-s3), var(--cg-g-s4));
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    font-weight: 700;
    color: var(--cg-gold2);
    cursor: pointer;
    overflow: hidden;
    padding: 0;
  }
  .av-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 50%;
  }

  /* ── Buttons ── */
  .btn-jewel {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 12px 22px;
    border: none;
    cursor: pointer;
    border-radius: 14px;
    font-family: 'Sababa', 'Heebo', sans-serif;
    font-weight: 700;
    font-size: 15px;
    color: var(--cg-on-metal);
    white-space: nowrap;
    background: linear-gradient(
      135deg,
      var(--cg-g-metal-a),
      var(--cg-g-metal-b) 30%,
      var(--cg-g-metal-c) 60%,
      var(--cg-g-metal-d)
    );
    text-shadow: 1px 1px 0 var(--cg-on-metal-glow);
    box-shadow:
      inset 1px 1px 0 rgb(var(--cg-fg-rgb) / calc(0.25 * var(--cg-fg-k))),
      inset -1px -1px 0 rgb(var(--cg-shade-rgb) / calc(0.4 * var(--cg-shade-k))),
      0 6px 20px rgb(var(--cg-amber-rgb) / 0.4);
    transition: transform 0.2s;
  }
  .btn-jewel:hover {
    transform: translateY(-1px);
  }
  .btn-ghost {
    background: transparent;
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.1 * var(--cg-fg-k)));
    color: var(--cg-muted);
    padding: 11px 18px;
    border-radius: 12px;
    font-size: 13px;
    cursor: pointer;
    transition: all 0.2s;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    white-space: nowrap;
  }
  .btn-ghost:hover {
    color: var(--cg-ink);
    border-color: rgb(var(--cg-gold-rgb) / 0.3);
    background: rgb(var(--cg-gold-rgb) / 0.04);
  }

  /* ── Gems ── */
  .gem {
    width: 8px;
    height: 8px;
    display: inline-block;
    background: linear-gradient(135deg, var(--cg-g-pink), var(--cg-g-pinkd));
    transform: rotate(45deg);
    box-shadow: 0 0 12px rgb(var(--cg-pink-rgb) / 0.7);
    flex-shrink: 0;
  }
  .gem-gold {
    background: linear-gradient(135deg, var(--cg-g-goldhi), var(--cg-g-metal-d));
    box-shadow: 0 0 12px rgb(var(--cg-gold-rgb) / 0.7);
  }
  .gem-blue {
    background: linear-gradient(135deg, var(--cg-g-sky), var(--cg-g-skyd));
    box-shadow: 0 0 12px rgb(var(--cg-sky-rgb) / 0.6);
  }

  /* ── Section label ── */
  .section-label {
    font-size: 11px;
    font-weight: 700;
    color: var(--cg-muted);
    letter-spacing: 0.24em;
    text-transform: uppercase;
    display: flex;
    align-items: center;
    gap: 14px;
    margin: 24px 0 14px;
  }
  .section-label::before,
  .section-label::after {
    content: '';
    flex: 1;
    height: 1px;
    background: linear-gradient(
      to right,
      transparent,
      rgb(var(--cg-fg-rgb) / calc(0.08 * var(--cg-fg-k))),
      transparent
    );
  }
  .section-label .lead {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  /* ── HERO ── */
  .hero {
    position: relative;
    margin-top: 14px;
    padding: 26px 20px;
    border: 1px solid rgb(var(--cg-gold-rgb) / 0.22);
    border-radius: 22px;
    background:
      linear-gradient(180deg, rgb(var(--cg-gold-rgb) / 0.04), rgb(var(--cg-bg-rgb) / 0) 30%),
      linear-gradient(135deg, rgb(var(--cg-pink-rgb) / 0.045), rgb(var(--cg-bg-rgb) / 0) 60%),
      var(--cg-s1);
    animation:
      fadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both,
      heroGlow 5.5s ease-in-out 1s infinite;
  }
  @media (min-width: 640px) {
    .hero {
      padding: 36px 38px;
      border-radius: 26px;
    }
  }
  .corner {
    position: absolute;
    width: 14px;
    height: 14px;
    background: linear-gradient(135deg, var(--cg-g-goldhi), var(--cg-g-metal-d));
    transform: rotate(45deg);
    box-shadow: 0 0 14px rgb(var(--cg-gold-rgb) / 0.7);
    border-radius: 2px;
  }
  .corner-tl {
    top: -7px;
    inset-inline-start: 28px;
  }
  .corner-tr {
    top: -7px;
    inset-inline-end: 28px;
    background: linear-gradient(135deg, var(--cg-g-pink), var(--cg-g-pinkd));
    box-shadow: 0 0 14px rgb(var(--cg-pink-rgb) / 0.7);
  }
  .corner-bl {
    bottom: -7px;
    inset-inline-start: 28px;
    background: linear-gradient(135deg, var(--cg-g-pink), var(--cg-g-pinkd));
    box-shadow: 0 0 14px rgb(var(--cg-pink-rgb) / 0.7);
  }
  .corner-br {
    bottom: -7px;
    inset-inline-end: 28px;
  }

  .hero-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 24px;
    align-items: center;
  }
  @media (min-width: 900px) {
    .hero-grid {
      grid-template-columns: 1fr 240px;
      gap: 34px;
    }
  }

  .hero-eyebrow {
    font-family: 'Cinzel', serif;
    font-size: 11px;
    letter-spacing: 0.32em;
    text-transform: uppercase;
    color: var(--cg-muted);
    margin-bottom: 12px;
  }
  .hero-title {
    margin: 0;
    font-family: 'Sababa', 'Heebo', sans-serif;
    font-size: clamp(28px, 6vw, 44px);
    font-weight: 700;
    line-height: 1.1;
    color: var(--cg-ink);
  }
  .hero-sub {
    margin: 14px 0 0;
    font-family: 'Bellefair', serif;
    font-size: clamp(13px, 2vw, 16px);
    color: var(--cg-muted);
    line-height: 1.65;
    max-width: 540px;
  }
  .hero-warm {
    color: var(--cg-goldhi);
  }

  .hero-ctas {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    margin-top: 22px;
  }

  /* planning with others: the same banner as at the end of the wish form */
  .together {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 16px;
    margin-top: 32px;
    padding: 16px 22px;
    border: 1px solid rgb(var(--cg-mint-rgb) / 0.3);
    border-radius: 22px;
    background: rgb(var(--cg-mint-rgb) / 0.05);
  }
  .together-txt {
    flex: 1 1 260px;
    min-width: 0;
  }
  .together h2 {
    margin: 0;
    background: none;
    font-size: 16px;
    font-weight: 700;
    line-height: 1.3;
    color: var(--cg-ink);
  }
  .together p {
    margin: 3px 0 0;
    font-size: 13.5px;
    line-height: 1.55;
    color: var(--cg-ink2);
  }
  .together .btn-ghost {
    border-color: rgb(var(--cg-mint-rgb) / 0.45);
    color: var(--cg-ink);
  }
  .seed-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 22px;
  }
  .seed-mini {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 6px 12px;
    background: rgb(var(--cg-fg-rgb) / calc(0.02 * var(--cg-fg-k)));
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.06 * var(--cg-fg-k)));
    border-radius: 999px;
    font-family: 'Bellefair', serif;
    font-size: 12.5px;
    color: var(--cg-ink2);
    cursor: pointer;
    transition: all 0.2s;
  }
  .seed-mini:hover {
    border-color: rgb(var(--cg-gold-rgb) / 0.3);
    background: rgb(var(--cg-gold-rgb) / 0.05);
    color: var(--cg-goldhi);
    transform: translateY(-1px);
  }
  .seed-mini-icon {
    font-size: 13px;
  }

  .hero-right {
    display: flex;
    flex-direction: row;
    gap: 8px;
  }
  @media (min-width: 900px) {
    .hero-right {
      flex-direction: column;
    }
  }
  .stat-tile {
    flex: 1;
    padding: 14px 12px;
    border-radius: 14px;
    background: rgb(var(--cg-fg-rgb) / calc(0.02 * var(--cg-fg-k)));
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.06 * var(--cg-fg-k)));
    text-align: center;
  }
  .stat-num {
    font-family: 'Cinzel', serif;
    font-size: clamp(22px, 5vw, 28px);
    font-weight: 700;
    color: var(--cg-goldhi);
    line-height: 1;
  }
  .stat-pct {
    font-size: 14px;
    color: var(--cg-muted);
    margin-inline-start: 2px;
  }
  .stat-lbl {
    font-family: 'Bellefair', serif;
    font-size: 11px;
    color: var(--cg-muted);
    margin-top: 6px;
    line-height: 1.3;
  }

  /* ── Toolbar (tabs + search) ── */
  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    margin-top: 22px;
    flex-wrap: wrap;
  }
  .tabs {
    display: flex;
    gap: 5px;
    background: rgb(var(--cg-fg-rgb) / calc(0.03 * var(--cg-fg-k)));
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.06 * var(--cg-fg-k)));
    border-radius: 14px;
    padding: 4px;
    flex-wrap: wrap;
  }
  .tab {
    padding: 8px 14px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 600;
    color: var(--cg-muted);
    background: transparent;
    border: none;
    cursor: pointer;
    white-space: nowrap;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .tab.active {
    background: rgb(var(--cg-gold-rgb) / 0.1);
    color: var(--cg-goldhi);
    box-shadow: inset 0 0 0 1px rgb(var(--cg-gold-rgb) / 0.25);
  }
  .tab-pip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    font-size: 10px;
    border-radius: 999px;
    background: rgb(var(--cg-gold-rgb) / 0.12);
    color: var(--cg-goldhi);
    font-weight: 700;
  }
  .tab.active .tab-pip {
    background: rgb(var(--cg-pink-rgb) / 0.18);
    color: var(--cg-pink);
  }

  .search-wrap {
    position: relative;
    display: flex;
    align-items: center;
    flex: 1;
    max-width: 340px;
    min-width: 200px;
  }
  .search-icon {
    position: absolute;
    inset-inline-start: 12px;
    color: var(--cg-dim);
    font-size: 16px;
    pointer-events: none;
  }
  .search-inp {
    width: 100%;
    padding: 10px 14px 10px 36px;
    background: rgb(var(--cg-fg-rgb) / calc(0.02 * var(--cg-fg-k)));
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.08 * var(--cg-fg-k)));
    color: var(--cg-ink);
    border-radius: 12px;
    font-family: 'Bellefair', serif;
    font-size: 13px;
    outline: none;
    transition: border-color 0.2s;
  }
  .search-inp:focus {
    border-color: rgb(var(--cg-gold-rgb) / 0.3);
  }
  .search-inp::placeholder {
    color: var(--cg-dim);
  }
  [dir='rtl'] .search-inp {
    padding: 10px 36px 10px 14px;
  }
  [dir='rtl'] .search-icon {
    inset-inline-start: auto;
    inset-inline-end: 12px;
  }

  /* ── Layout ── */
  .layout {
    display: grid;
    grid-template-columns: 1fr;
    gap: 24px;
    align-items: start;
    margin-top: 8px;
  }
  @media (min-width: 1080px) {
    .layout {
      grid-template-columns: 1fr 320px;
    }
  }

  /* ── Filter strip ── */
  .filter-strip {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    margin-bottom: 14px;
  }
  .filter-pill {
    padding: 6px 13px;
    border-radius: 999px;
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.08 * var(--cg-fg-k)));
    background: transparent;
    color: var(--cg-muted);
    font-family: 'Bellefair', serif;
    font-size: 12.5px;
    cursor: pointer;
    transition: all 0.2s;
  }
  .filter-pill:hover {
    border-color: rgb(var(--cg-gold-rgb) / 0.3);
    color: var(--cg-goldhi);
  }
  .filter-pill.on {
    border-color: rgb(var(--cg-pink-rgb) / 0.5);
    background: rgb(var(--cg-pink-rgb) / 0.12);
    color: var(--cg-pink);
  }

  /* ── Wish grid + cards ── */
  .wish-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 12px;
  }
  @media (min-width: 600px) {
    .wish-grid {
      grid-template-columns: repeat(2, 1fr);
      gap: 14px;
    }
  }
  @media (min-width: 1080px) {
    .wish-grid {
      grid-template-columns: 1fr;
      gap: 14px;
    }
  }
  @media (min-width: 1280px) {
    .wish-grid {
      grid-template-columns: repeat(2, 1fr);
      gap: 14px;
    }
  }

  .wish-card {
    text-align: start;
    cursor: pointer;
    position: relative;
    padding: 18px;
    background:
      linear-gradient(
        180deg,
        rgb(var(--cg-fg-rgb) / calc(0.015 * var(--cg-fg-k))),
        rgb(var(--cg-fg-rgb) / calc(0 * var(--cg-fg-k)))
      ),
      var(--cg-s1);
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.07 * var(--cg-fg-k)));
    border-radius: 18px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    transition:
      transform 0.25s,
      border-color 0.25s,
      box-shadow 0.25s;
    animation: fadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  .wish-card:hover {
    transform: translateY(-2px);
    border-color: rgb(var(--cg-gold-rgb) / 0.3);
    box-shadow:
      0 0 0 1px rgb(var(--cg-gold-rgb) / 0.1),
      0 14px 40px rgb(var(--cg-shade-rgb) / calc(0.5 * var(--cg-shade-k)));
  }
  .wish-card-glow {
    border-color: rgb(var(--cg-pink-rgb) / 0.32);
    box-shadow:
      0 0 0 1px rgb(var(--cg-pink-rgb) / 0.14),
      0 0 24px rgb(var(--cg-pink-rgb) / 0.1);
  }
  .wish-card-public {
    border-color: rgb(var(--cg-sky-rgb) / 0.18);
  }
  .wish-card-public:hover {
    border-color: rgb(var(--cg-sky-rgb) / 0.4);
  }

  .wc-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .wc-status {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-family: 'Cinzel', serif;
    font-size: 10px;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    font-weight: 700;
  }
  .wc-status-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
  }
  .wc-news {
    margin-inline-start: auto;
    margin-inline-end: 8px;
    padding: 2px 9px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
    color: var(--cg-on-pink);
    background: var(--cg-pink);
    box-shadow: 0 0 10px rgb(var(--cg-pink-rgb) / 0.45);
  }
  .empty-link {
    color: var(--cg-goldhi);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .wc-code {
    font-family: 'Fira Mono', monospace;
    font-size: 10.5px;
    color: var(--cg-muted);
    background: rgb(var(--cg-fg-rgb) / calc(0.04 * var(--cg-fg-k)));
    padding: 3px 8px;
    border-radius: 6px;
    letter-spacing: 0.06em;
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.08 * var(--cg-fg-k)));
  }

  .wc-author {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }
  .disc-tiny {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: linear-gradient(135deg, var(--cg-g-s3), var(--cg-g-s4));
    border: 2px solid rgb(var(--cg-sky-rgb) / 0.4);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-family: 'Cinzel', serif;
    color: var(--cg-sky);
    font-weight: 700;
    font-size: 10px;
    flex-shrink: 0;
  }
  .wc-author-meta {
    min-width: 0;
  }
  .wc-author-name {
    font-family: 'Bellefair', serif;
    font-size: 13px;
    color: var(--cg-ink);
    line-height: 1.1;
  }
  .wc-author-dist {
    font-family: 'Bellefair', serif;
    font-size: 10.5px;
    color: var(--cg-dim);
    margin-top: 2px;
  }

  .wc-title {
    font-family: 'Sababa', 'Heebo', sans-serif;
    font-size: clamp(17px, 3.8vw, 20px);
    font-weight: 700;
    color: var(--cg-ink);
    line-height: 1.2;
  }
  .wc-excerpt {
    font-family: 'Bellefair', serif;
    font-size: 13.5px;
    color: var(--cg-muted);
    line-height: 1.55;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .wc-meta {
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
    margin-top: 2px;
  }
  .metai-sm {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-family: 'Bellefair', serif;
    font-size: 12px;
    color: var(--cg-ink2);
  }

  .wc-values {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .val-pill-mini {
    padding: 3px 9px;
    border-radius: 999px;
    background: rgb(var(--cg-gold-rgb) / 0.06);
    border: 1px solid rgb(var(--cg-gold-rgb) / 0.18);
    color: var(--cg-goldhi);
    font-family: 'Bellefair', serif;
    font-size: 11px;
  }
  .val-pill-mini.tag {
    background: rgb(var(--cg-sky-rgb) / 0.06);
    border-color: rgb(var(--cg-sky-rgb) / 0.18);
    color: var(--cg-sky);
  }

  .wc-cov {
    margin-top: 6px;
  }
  .cov-track-sm {
    height: 4px;
    border-radius: 999px;
    background: rgb(var(--cg-fg-rgb) / calc(0.05 * var(--cg-fg-k)));
    overflow: hidden;
    margin-bottom: 8px;
  }
  .cov-fill-sm {
    height: 100%;
    background: linear-gradient(90deg, var(--cg-g-mint) 0%, var(--cg-g-goldhi) 60%, var(--cg-g-pink) 100%);
    border-radius: 999px;
    transition: width 0.6s ease;
  }
  .cov-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  .cov-pct {
    font-family: 'Cinzel', serif;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .cov-counts {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-family: 'Bellefair', serif;
    font-size: 11.5px;
    color: var(--cg-muted);
  }
  .ct-num {
    color: var(--cg-goldhi);
    font-weight: 700;
  }
  .ct-lbl {
    color: var(--cg-dim);
  }
  .ct-sep {
    color: var(--cg-dim);
  }

  .wc-bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 12px;
    margin-top: 4px;
    border-top: 1px solid rgb(var(--cg-fg-rgb) / calc(0.05 * var(--cg-fg-k)));
  }
  .wc-event {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
  }
  .wc-event-text {
    font-family: 'Bellefair', serif;
    font-size: 12px;
    color: var(--cg-ink2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .wc-event-time {
    font-family: 'Bellefair', serif;
    font-size: 11px;
    color: var(--cg-dim);
    flex-shrink: 0;
  }

  .offer-link {
    font-family: 'Cinzel', serif;
    font-size: 11px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--cg-sky);
  }

  /* ── Create new card ── */
  .wish-card-new {
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 6px;
    border: 1px dashed rgb(var(--cg-gold-rgb) / 0.28);
    background: repeating-linear-gradient(
      -45deg,
      rgb(var(--cg-fg-rgb) / calc(0.012 * var(--cg-fg-k))) 0 10px,
      transparent 10px 20px
    );
    min-height: 200px;
  }
  .wish-card-new:hover {
    border-color: rgb(var(--cg-gold-rgb) / 0.6);
    background: rgb(var(--cg-gold-rgb) / 0.04);
  }
  .new-icon {
    font-size: 28px;
    color: var(--cg-goldhi);
    text-shadow: 0 0 16px rgb(var(--cg-gold-rgb) / 0.6);
  }
  .new-title {
    font-family: 'Sababa', 'Heebo', sans-serif;
    font-size: 18px;
    font-weight: 700;
    color: var(--cg-goldhi);
  }
  .new-sub {
    font-family: 'Bellefair', serif;
    font-size: 12.5px;
    color: var(--cg-muted);
    max-width: 260px;
    line-height: 1.5;
  }

  /* ── Empty ── */
  .empty {
    padding: 42px 18px;
    border: 1px dashed rgb(var(--cg-fg-rgb) / calc(0.12 * var(--cg-fg-k)));
    border-radius: 18px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 8px;
    background: repeating-linear-gradient(
      -45deg,
      rgb(var(--cg-fg-rgb) / calc(0.012 * var(--cg-fg-k))) 0 8px,
      transparent 8px 16px
    );
  }
  .empty-icon {
    font-size: 28px;
    color: var(--cg-goldhi);
    opacity: 0.6;
  }
  .empty-title {
    font-family: 'Sababa', 'Heebo', sans-serif;
    font-size: 16px;
    color: var(--cg-ink);
  }
  .empty-sub {
    font-family: 'Bellefair', serif;
    font-size: 13px;
    color: var(--cg-muted);
    max-width: 380px;
    line-height: 1.5;
  }

  /* ── Right rail ── */
  .rail {
    display: flex;
    flex-direction: column;
  }
  @media (min-width: 1080px) {
    .rail {
      position: sticky;
      top: 80px;
    }
  }

  /* ── Panel ── */
  .panel {
    background: var(--cg-s2);
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.05 * var(--cg-fg-k)));
    border-radius: 18px;
    padding: 18px;
    margin-bottom: 14px;
  }
  .panel h4 {
    margin: 0 0 12px;
    font-family: 'Cinzel', serif;
    font-size: 12px;
    letter-spacing: 0.2em;
    color: var(--cg-goldhi);
    text-transform: uppercase;
  }

  /* ── Lev panel ── */
  .lev-panel {
    background:
      linear-gradient(
        180deg,
        rgb(var(--cg-sky-rgb) / 0.05),
        rgb(var(--cg-sky-rgb) / 0.01)
      ),
      var(--cg-s2);
    border-color: rgb(var(--cg-sky-rgb) / 0.18);
  }
  .lev-hdr {
    display: flex;
    align-items: center;
    gap: 11px;
    margin-bottom: 14px;
  }
  .lev-av-wrap {
    position: relative;
    flex-shrink: 0;
  }
  .lev-av {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    border: 2px solid rgb(var(--cg-sky-rgb) / 0.4);
  }
  .lev-online {
    position: absolute;
    bottom: -2px;
    inset-inline-end: -2px;
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: var(--cg-mint);
    border: 2px solid var(--cg-s2);
    box-shadow: 0 0 10px var(--cg-mint);
  }
  .lev-title-tiny {
    font-family: 'Cinzel', serif;
    font-size: 12px;
    letter-spacing: 0.2em;
    color: var(--cg-sky);
    text-transform: uppercase;
  }
  .lev-sub-tiny {
    font-family: 'Bellefair', serif;
    font-size: 11.5px;
    color: var(--cg-dim);
    margin-top: 2px;
  }

  .lev-tips {
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .lev-tip {
    display: flex;
    gap: 9px;
    padding: 10px 12px;
    border-radius: 11px;
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.05 * var(--cg-fg-k)));
    background: rgb(var(--cg-fg-rgb) / calc(0.02 * var(--cg-fg-k)));
  }
  .lev-tip.question {
    background: rgb(var(--cg-gold-rgb) / 0.04);
    border-color: rgb(var(--cg-gold-rgb) / 0.15);
  }
  .lev-tip.suggestion {
    background: rgb(var(--cg-sky-rgb) / 0.04);
    border-color: rgb(var(--cg-sky-rgb) / 0.15);
  }
  .lev-tip-icon {
    font-size: 11px;
    margin-top: 2px;
    flex-shrink: 0;
  }
  .lev-tip.question .lev-tip-icon {
    color: var(--cg-goldhi);
  }
  .lev-tip.suggestion .lev-tip-icon {
    color: var(--cg-sky);
  }
  .lev-tip-text {
    font-family: 'Bellefair', serif;
    font-size: 12.5px;
    color: var(--cg-ink);
    line-height: 1.55;
  }

  /* ── KPIs ── */
  .kpis {
    display: flex;
    flex-direction: column;
  }
  .kpi-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 0;
    border-bottom: 1px dashed rgb(var(--cg-gold-rgb) / 0.1);
  }
  .kpi-lbl {
    font-family: 'Bellefair', serif;
    font-size: 13px;
    color: var(--cg-muted);
  }
  .kpi-val {
    font-family: 'Cinzel', serif;
    font-size: 18px;
    font-weight: 700;
  }

  /* ── Privacy ── */
  .privacy {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    padding: 12px 14px;
    background: rgb(var(--cg-mint-rgb) / 0.03);
    border: 1px dashed rgb(var(--cg-mint-rgb) / 0.2);
    border-radius: 14px;
    margin-bottom: 14px;
  }
  .privacy-title {
    font-family: 'Cinzel', serif;
    font-size: 11px;
    letter-spacing: 0.18em;
    color: var(--cg-mint);
    text-transform: uppercase;
    margin-bottom: 4px;
  }
  .privacy-sub {
    font-family: 'Bellefair', serif;
    font-size: 12px;
    color: var(--cg-muted);
    line-height: 1.5;
  }

  /* ── Quick links ── */
  .quick {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .quick-link {
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 9px 12px;
    border-radius: 11px;
    background: rgb(var(--cg-fg-rgb) / calc(0.02 * var(--cg-fg-k)));
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.05 * var(--cg-fg-k)));
    color: var(--cg-ink2);
    font-family: 'Bellefair', serif;
    font-size: 13px;
    text-decoration: none;
    transition: all 0.2s;
  }
  .quick-link:hover {
    border-color: rgb(var(--cg-gold-rgb) / 0.25);
    background: rgb(var(--cg-gold-rgb) / 0.04);
    color: var(--cg-goldhi);
    transform: translateX(-2px);
  }
</style>
