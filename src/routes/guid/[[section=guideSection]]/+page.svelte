<script>
  import { page } from '$app/state';
  import { t, isRtl, locale } from '$lib/translations';
  import { loveMapUrl } from '$lib/i18n/loveMap.js';
  import { GUIDE_SECTIONS, sectionBySlug } from '$lib/guide/registry.js';
  import { jsonLdBody, breadcrumbs } from '$lib/seo/jsonLd.js';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import { idPr } from '$lib/stores/idPr';
  import { pageKey, roomKey } from '$lib/nav/siteMap';
  // Reused, not copied: this atom already handles all five locales, writes the
  // `lang` cookie with `path=/` (a cookie written without it would scope to
  // /guid and never apply site-wide); `<html dir/lang>` then follow `locale`
  // from the root layout.
  // `locale.set` inside it re-triggers the loader for this route, so the
  // route-gated `guide` namespace arrives in the new language.
  import LangSwitch from '$lib/components/onboard/LangSwitch.svelte';
  import WatchVideoButton from '$lib/components/main/WatchVideoButton.svelte';
  import { VIDEO_IDEA_TO_RIKMA } from '$lib/videos.js';
  import { chromeExtensionUrl } from '$lib/timers/chromeExtension.js';

  /**
   * The user-facing guide.
   *
   * Two rules this page follows on purpose:
   *  1. **No screenshot placeholders.** The old version reserved an empty
   *     "[screenshot: …]" box under every step. A precise sentence plus a link
   *     that lands on the actual screen is more useful than a picture we do not
   *     have — and it never goes stale.
   *  2. **Every card links somewhere real.** Project-scoped links resolve
   *     against the currently selected rikma (`idPr`) and fall back to the
   *     rikma picker when none is selected, so no link is ever dead.
   *
   * The agent guide lives at /guid/ai and is deliberately not advertised in the
   * visible layout — see the skip-style link at the end of the page.
   *
   * Each chapter is also a page of its own, `/guid/<chapter>` (the slugs are in
   * $lib/guide/registry.js), so a search engine can index it and an agent can
   * send a member straight to it. That page shows the one chapter under its
   * own title and description; the bare /guid shows them all.
   */

  /** The chapter this address names, or null on the full guide. */
  let sectionKey = $derived(sectionBySlug(page.params.section)?.key ?? null);
  /** @param {string} key */
  const show = (key) => !sectionKey || sectionKey === key;

  const SITE = 'https://www.1lev1.com';
  let crumbLd = $derived(
    sectionKey
      ? breadcrumbs([
          { name: $t('guide.title'), url: `${SITE}/guid` },
          { name: $t(`guide.${sectionKey}.title`), url: `${SITE}/guid/${page.params.section}` }
        ])
      : null
  );

  /** @type {'rtl' | 'ltr'} */
  let dir = $derived($isRtl ? 'rtl' : 'ltr');

  /** Currently selected rikma, if any — makes the moach links land in context. */
  let pid = $derived($idPr && $idPr !== 0 ? $idPr : null);
  let moachTab = $derived(
    /** @param {string} tab */ (tab) => (pid ? `/moach/${pid}/${tab}` : '/moach')
  );

  /**
   * One registry for every destination the guide points at. Descriptions come
   * from `guide.map.links.*`, so an entry can be reused in the site map, inside
   * an object card, and as a flow CTA without duplicating any text.
   *
   * `name` is where its name is: a screen that is in the menu is called here what
   * the menu calls it. One without it has a label of its own beside its description.
   */
  /** @type {Record<string, { href: string, icon: import('$lib/celim/icons/entityIcons').EntityIconKind, name?: string, external?: boolean }>} */
  let LINKS = $derived({
    hub: { href: '/hub', icon: 'hub', name: roomKey('home') },
    lev: { href: '/lev', icon: 'lev', name: roomKey('lev') },
    myacts: { href: '/myacts', icon: 'tasks', name: roomKey('acts') },
    timers: { href: '/timers', icon: 'timer', name: roomKey('timers') },
    calendar: { href: '/me/calendar', icon: 'calendar', name: roomKey('month') },
    meeting: { href: 'https://meetings.1lev1.com/meeting', icon: 'video', name: 'nav.ui.meetings' },
    moach: { href: pid ? `/moach/${pid}/main` : '/moach', icon: 'moach', name: roomKey('rikmas') },
    moachCreate: { href: moachTab('create'), icon: 'add' },
    moachWork: { href: moachTab('progress'), icon: 'mission' },
    moachFlows: { href: moachTab('processes'), icon: 'link' },
    moachMoney: { href: moachTab('sales'), icon: 'money' },
    moachOpps: { href: moachTab('wishes'), icon: 'opportunity' },
    moachVotes: { href: moachTab('votes'), icon: 'votes' },
    projectPublic: { href: pid ? `/project/${pid}` : '/project', icon: 'rikmaPage' },
    demand: { href: '/demand', icon: 'map', name: pageKey('demandMap') },
    projects: { href: '/project', icon: 'rikma', name: pageKey('foundRikmas') },
    products: { href: '/gift', icon: 'product' },
    missions: { href: '/availableMission', icon: 'mission', name: pageKey('foundMissions') },
    resources: { href: '/availiableResorce', icon: 'resource', name: pageKey('foundResources') },
    concierge: { href: '/concierge', icon: 'concierge', name: roomKey('wishes') },
    newWish: { href: '/wish/new', icon: 'wish', name: pageKey('newWish') },
    bought: { href: '/deals?view=bought', icon: 'deals', name: roomKey('bought') },
    sold: { href: '/deals?view=sold', icon: 'money', name: roomKey('sold') },
    salesCenter: { href: '/deals/sales-center', icon: 'receipt', name: pageKey('myProducts') },
    dealsRequest: { href: '/deals/request', icon: 'mail' },
    profile: { href: '/me', icon: 'person', name: roomKey('profile') },
    settings: { href: '/me/settings', icon: 'settings', name: roomKey('settings') },
    offerings: { href: '/me/offerings', icon: 'offerings', name: roomKey('missions') },
    security: { href: '/me/settings/security', icon: 'devices', name: pageKey('security') },
    onboard: { href: '/onboard', icon: 'onboard' },
    faq: { href: '/faq', icon: 'faq', name: pageKey('faq') },
    consensus: { href: '/consensus', icon: 'maagad', name: pageKey('consensus') },
    agreement: { href: 'https://agreement.1lev1.com', icon: 'agreement', external: true },
    love: { href: loveMapUrl($locale), icon: 'world', external: true },
    opportunities: { href: '/hub/opportunities', icon: 'opportunity', name: roomKey('chances') },
    myShifts: { href: '/me/calendar?show=shifts', icon: 'calendar', name: pageKey('shifts') },
    moachShop: { href: moachTab('sales/manage'), icon: 'store' },
    moachLeads: { href: moachTab('sales/manage/pipeline'), icon: 'inbox' },
    moachShifts: { href: moachTab('shifts'), icon: 'calendar' },
    moachEvents: { href: moachTab('events'), icon: 'video' },
    moachProspects: { href: moachTab('prospects'), icon: 'target' },
    moachTools: { href: moachTab('tools'), icon: 'settings' },
    shop: { href: '/shop', icon: 'store' },
    supplierJoin: { href: '/join/supplier', icon: 'service' },
    mcp: { href: '/mcp', icon: 'ai' },
    agentSettings: { href: '/me/settings/mcp', icon: 'ai', name: pageKey('agentKeys') },
    aiKey: { href: '/me/settings/ai', icon: 'key', name: pageKey('aiKey') },
    chromeTimer: { href: chromeExtensionUrl('guide'), icon: 'timer', external: true },
    download: { href: '/download', icon: 'devices', name: pageKey('app') },
    structure: { href: '/structure', icon: 'map', name: pageKey('structure') },
    support: { href: '/support', icon: 'support', name: pageKey('support') },
    howto: { href: '/guid/how', icon: 'faq', name: pageKey('howto') },
    login: { href: '/login', icon: 'signup', name: roomKey('login') }
  });

  /** What a screen is called, here as in the menu. @param {string} key */
  const nameOf = (key) => $t(LINKS[key].name ?? `guide.map.links.${key}.label`);

  /** @type {{ key: string, icon: import('$lib/celim/icons/entityIcons').EntityIconKind, href: string }[]} */
  const QUICK_STEPS = [
    { key: 'signup', icon: 'signup', href: '/signup' },
    { key: 'profile', icon: 'profile', href: '/me' },
    { key: 'offerings', icon: 'offerings', href: '/me/offerings' },
    { key: 'rikma', icon: 'rikma', href: '/me?action=createproject' },
    { key: 'lev', icon: 'lev', href: '/lev' },
    { key: 'hub', icon: 'hub', href: '/hub' }
  ];

  const MAP_GROUPS = [
    {
      key: 'daily',
      links: ['hub', 'lev', 'myacts', 'timers', 'calendar', 'meeting', 'opportunities', 'myShifts']
    },
    {
      key: 'rikma',
      links: [
        'moach',
        'moachCreate',
        'moachWork',
        'moachFlows',
        'moachMoney',
        'moachOpps',
        'moachVotes',
        'moachShop',
        'moachLeads',
        'moachShifts',
        'moachEvents',
        'moachProspects',
        'moachTools',
        'projectPublic'
      ]
    },
    {
      key: 'discover',
      links: ['demand', 'projects', 'products', 'missions', 'resources', 'shop', 'supplierJoin']
    },
    { key: 'wish', links: ['concierge', 'newWish'] },
    { key: 'money', links: ['bought', 'sold', 'salesCenter', 'dealsRequest'] },
    { key: 'connect', links: ['mcp', 'agentSettings', 'aiKey', 'chromeTimer', 'download'] },
    {
      key: 'me',
      links: ['profile', 'settings', 'offerings', 'security', 'onboard', 'login']
    },
    {
      key: 'learn',
      links: ['howto', 'faq', 'structure', 'support', 'consensus', 'agreement', 'love']
    }
  ];

  /** The object catalogue. `links` are keys into LINKS — reused labels, no new keys. */
  /** @type {{ key: string, icon: import('$lib/celim/icons/entityIcons').EntityIconKind, links: string[] }[]} */
  const OBJECTS = [
    { key: 'rikma', icon: 'rikma', links: ['moach', 'projectPublic', 'projects'] },
    { key: 'user', icon: 'profile', links: ['profile', 'offerings'] },
    { key: 'mission', icon: 'mission', links: ['moachCreate', 'moachWork', 'missions'] },
    { key: 'resource', icon: 'resource', links: ['moachCreate', 'resources', 'demand'] },
    { key: 'product', icon: 'product', links: ['moachMoney', 'products'] },
    { key: 'sale', icon: 'money', links: ['salesCenter', 'moachMoney', 'lev'] },
    { key: 'split', icon: 'split', links: ['moachMoney', 'lev'] },
    { key: 'decision', icon: 'votes', links: ['moachVotes', 'lev', 'consensus'] },
    { key: 'nego', icon: 'maagad', links: ['lev', 'consensus'] },
    { key: 'wish', icon: 'wish', links: ['newWish', 'concierge', 'demand'] },
    { key: 'maagad', icon: 'maagad', links: ['demand', 'moachOpps'] },
    { key: 'service', icon: 'service', links: ['bought', 'sold', 'dealsRequest', 'products'] },
    { key: 'timer', icon: 'timer', links: ['timers', 'myacts'] },
    { key: 'process', icon: 'link', links: ['moachFlows', 'moachWork'] },
    { key: 'order', icon: 'cart', links: ['moachShop', 'products'] },
    { key: 'lead', icon: 'inbox', links: ['moachLeads', 'moachProspects'] },
    { key: 'event', icon: 'video', links: ['moachEvents'] },
    { key: 'shift', icon: 'calendar', links: ['moachShifts', 'myShifts'] },
    { key: 'opportunity', icon: 'opportunity', links: ['opportunities'] }
  ];

  /**
   * "What's new": recent features, newest areas first. Each card points at a
   * key in LINKS (its label becomes the button), or at nothing when the
   * feature lives everywhere (the menu, the language switch).
   */
  /** @type {{ key: string, icon: import('$lib/celim/icons/entityIcons').EntityIconKind, link?: string }[]} */
  const WHATS_NEW = [
    { key: 'menu', icon: 'hub' },
    { key: 'moachDoors', icon: 'moach', link: 'moach' },
    { key: 'rikmaTools', icon: 'settings', link: 'moachTools' },
    { key: 'chromeTimer', icon: 'timer', link: 'chromeTimer' },
    { key: 'prospects', icon: 'target', link: 'moachProspects' },
    { key: 'opportunities', icon: 'opportunity', link: 'opportunities' },
    { key: 'aiKey', icon: 'key', link: 'aiKey' },
    { key: 'googleLogin', icon: 'signup', link: 'login' },
    { key: 'languages', icon: 'language' },
    { key: 'shop', icon: 'store', link: 'moachShop' },
    { key: 'leads', icon: 'inbox', link: 'moachLeads' },
    { key: 'events', icon: 'video', link: 'moachEvents' },
    { key: 'supplier', icon: 'service', link: 'supplierJoin' },
    { key: 'shifts', icon: 'calendar', link: 'myShifts' },
    { key: 'agents', icon: 'ai', link: 'mcp' },
    { key: 'desktop', icon: 'devices', link: 'download' }
  ];

  /** @type {{ key: string, icon: import('$lib/celim/icons/entityIcons').EntityIconKind, href: string }[]} */
  let FLOWS = $derived([
    { key: 'open_rikma', icon: 'rikma', href: '/me?action=createproject' },
    { key: 'create_task', icon: 'add', href: moachTab('create') },
    { key: 'negotiation', icon: 'maagad', href: moachTab('votes') },
    { key: 'auto_approve', icon: 'waiting', href: '/lev' },
    { key: 'execution', icon: 'timer', href: '/timers' },
    { key: 'finish', icon: 'done', href: '/lev' },
    { key: 'money', icon: 'money', href: '/deals/sales-center' }
  ]);

  const PRINCIPLES = ['noHardNo', 'silence', 'oneEngine', 'saleHolder', 'sovereignty'];


  /** "a → b → c" from the JSON, rendered as a chain of chips. */
  const asStages = (/** @type {string} */ s) =>
    s
      .split('→')
      .map((p) => p.trim())
      .filter(Boolean);
</script>

<svelte:head>
  {#if sectionKey}
    <title>{$t(`guide.${sectionKey}.title`)} · {$t('guide.title')}</title>
    <meta name="description" content={$t(`guide.${sectionKey}.desc`)} />
    {#if crumbLd}
      {@html `<script type="application/ld+json">${jsonLdBody(crumbLd)}<\/script>`}
    {/if}
  {:else}
    <title>{$t('guide.title')}</title>
    <meta name="description" content={$t('guide.tagline')} />
  {/if}
  <!-- Machine-discoverable pointer to the agent guide; see the note above. -->
  <link rel="help" href="/guid/ai" />
</svelte:head>

<div class="guide min-h-screen bg-slate-50 text-slate-800" {dir}>
  <div class="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
    <!-- ── Header ─────────────────────────────────────────────── -->
    <header id="top" class="mb-10 text-center">
      {#if sectionKey}
        <a
          href="/guid"
          class="text-sm font-semibold text-rose-700 underline-offset-4 hover:underline"
        >
          {$t('guide.title')}
        </a>
        <h1 class="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          {$t(`guide.${sectionKey}.title`)}
        </h1>
        <p class="mx-auto mt-3 max-w-3xl text-lg text-slate-600">
          {$t(`guide.${sectionKey}.desc`)}
        </p>
      {:else}
      <h1 class="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
        {$t('guide.title')}
      </h1>
      <p class="mt-3 text-lg text-rose-700 sm:text-xl">{$t('guide.tagline')}</p>
      <p class="mt-4">
        <WatchVideoButton
          video={VIDEO_IDEA_TO_RIKMA}
          cta={$t('home.videos.ideaToRikmaCta')}
          label={$t('home.videos.ideaToRikmaLabel')}
          class="inline-flex items-center gap-2 rounded-full bg-rose-700 px-5 py-2 font-semibold text-white shadow-sm hover:bg-rose-800"
        />
      </p>
      <div class="mx-auto mt-6 max-w-3xl space-y-3 text-start text-base leading-relaxed text-slate-700">
        <p>{$t('guide.intro')}</p>
        <p class="text-slate-500">{$t('guide.intro2')}</p>
      </div>
      <!-- The short "How do I...?" guide, for readers who came with one question. -->
      <a
        href="/guid/how"
        class="mx-auto mt-6 flex max-w-3xl items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-start transition hover:border-rose-400 hover:bg-rose-100"
      >
        <EntityIcon kind="faq" size={22} />
        <span class="min-w-0 flex-1">
          <span class="block font-bold text-rose-900">{$t('guide.howto.title')}</span>
          <span class="block text-sm leading-snug text-rose-950/80">{$t('guide.howto.text')}</span>
        </span>
        <span class="shrink-0 font-semibold text-rose-700">
          {$t('guide.howto.cta')}
          <span aria-hidden="true">{$isRtl ? '←' : '→'}</span>
        </span>
      </a>
      {/if}
    </header>

    <!-- ── Table of contents ──────────────────────────────────── -->
    <nav
      aria-label={$t('guide.toc.title')}
      class="sticky top-0 z-20 -mx-4 mb-12 border-y border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border"
    >
      <div class="flex flex-wrap items-center justify-center gap-2">
        <ul class="flex flex-wrap items-center justify-center gap-2">
          <!-- On the full guide a chapter is an anchor on this page; on a
               chapter's own page the others are pages of their own. -->
          {#each GUIDE_SECTIONS as section (section.key)}
            <li>
              <a
                href={sectionKey ? `/guid/${section.slug}` : `#${section.key}`}
                aria-current={sectionKey === section.key ? 'page' : undefined}
                class="inline-block rounded-full border px-3 py-1.5 text-sm font-semibold transition {sectionKey ===
                section.key
                  ? 'border-rose-600 bg-rose-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-rose-400 hover:text-rose-700'}"
              >
                {$t(`guide.toc.${section.key}`)}
              </a>
            </li>
          {/each}
        </ul>
        <!-- The guide is a standalone document with no app header, so without
             this there is no way to read it in another language. -->
        <div class="ms-auto" dir="ltr"><LangSwitch /></div>
      </div>
    </nav>

    <!-- ── 1. Quick start ─────────────────────────────────────── -->
    {#if show('quickstart')}
    <section id="quickstart" class="mb-16 scroll-mt-20">
      {#if !sectionKey}
        <h2 class="text-2xl font-bold text-slate-900 sm:text-3xl">
          <a href="/guid/quickstart" class="transition hover:text-rose-700">{$t('guide.quickstart.title')}</a>
        </h2>
        <p class="mt-2 text-slate-600">{$t('guide.quickstart.desc')}</p>
      {/if}

      <ol class="mt-6 grid gap-4 sm:grid-cols-2">
        {#each QUICK_STEPS as step, i (step.key)}
          <li class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div class="flex items-baseline gap-2">
              <span
                class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-100 text-sm font-bold text-rose-700"
                aria-hidden="true">{i + 1}</span
              >
              <h3 class="text-lg font-bold text-slate-900">
                <EntityIcon kind={step.icon} size={15} />
                {$t(`guide.quickstart.steps.${step.key}.title`)}
              </h3>
            </div>
            <p class="mt-2 text-sm leading-relaxed text-slate-600">
              {$t(`guide.quickstart.steps.${step.key}.text`)}
            </p>
            <a
              href={step.href}
              class="mt-3 inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-rose-700"
            >
              {$t(`guide.quickstart.steps.${step.key}.cta`)}
              <span aria-hidden="true">{$isRtl ? '←' : '→'}</span>
            </a>
          </li>
        {/each}
      </ol>
    </section>
    {/if}

    <!-- ── What's new ─────────────────────────────────────────── -->
    {#if show('whatsNew')}
    <section id="whatsNew" class="mb-16 scroll-mt-20">
      {#if !sectionKey}
        <h2 class="text-2xl font-bold text-slate-900 sm:text-3xl">
          <a href="/guid/whats-new" class="transition hover:text-rose-700">{$t('guide.whatsNew.title')}</a>
        </h2>
        <p class="mt-2 text-slate-600">{$t('guide.whatsNew.desc')}</p>
      {/if}

      <ul class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each WHATS_NEW as item (item.key)}
          {@const link = item.link ? LINKS[item.link] : null}
          <li class="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 class="text-base font-bold text-slate-900">
              <EntityIcon kind={item.icon} size={15} />
              {$t(`guide.whatsNew.items.${item.key}.title`)}
            </h3>
            <p class="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
              {$t(`guide.whatsNew.items.${item.key}.text`)}
            </p>
            {#if link && item.link}
              <a
                href={link.href}
                target={link.external ? '_blank' : undefined}
                rel={link.external ? 'noreferrer' : undefined}
                class="mt-3 inline-flex items-center gap-1 self-start rounded-lg border border-rose-300 px-3 py-1.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-600 hover:text-white"
              >
                {nameOf(item.link)}
                <span aria-hidden="true">{$isRtl ? '←' : '→'}</span>
              </a>
            {/if}
          </li>
        {/each}
      </ul>
    </section>
    {/if}

    <!-- ── 2. Site map ────────────────────────────────────────── -->
    {#if show('map')}
    <section id="map" class="mb-16 scroll-mt-20">
      {#if !sectionKey}
        <h2 class="text-2xl font-bold text-slate-900 sm:text-3xl">
          <a href="/guid/map" class="transition hover:text-rose-700">{$t('guide.map.title')}</a>
        </h2>
        <p class="mt-2 text-slate-600">{$t('guide.map.desc')}</p>
      {/if}

      <div class="mt-6 space-y-6">
        {#each MAP_GROUPS as group (group.key)}
          <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 class="text-lg font-bold text-slate-900">
              {$t(`guide.map.groups.${group.key}.title`)}
            </h3>
            <p class="mt-1 text-sm text-slate-500">
              {$t(`guide.map.groups.${group.key}.desc`)}
            </p>
            <ul class="mt-4 grid gap-2 sm:grid-cols-2">
              {#each group.links as key (key)}
                {@const link = LINKS[key]}
                <li>
                  <a
                    href={link.href}
                    target={link.external ? '_blank' : undefined}
                    rel={link.external ? 'noreferrer' : undefined}
                    class="flex h-full items-start gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-rose-300 hover:bg-rose-50/60"
                  >
                    <EntityIcon kind={link.icon} size={20} />
                    <span class="min-w-0">
                      <span class="block font-semibold text-slate-800">
                        {nameOf(key)}
                      </span>
                      <span class="block text-sm leading-snug text-slate-500">
                        {$t(`guide.map.links.${key}.desc`)}
                      </span>
                    </span>
                  </a>
                </li>
              {/each}
            </ul>
          </div>
        {/each}
      </div>
    </section>
    {/if}

    <!-- ── 3. Object catalogue ────────────────────────────────── -->
    {#if show('objects')}
    <section id="objects" class="mb-16 scroll-mt-20">
      {#if !sectionKey}
        <h2 class="text-2xl font-bold text-slate-900 sm:text-3xl">
          <a href="/guid/objects" class="transition hover:text-rose-700">{$t('guide.objects.title')}</a>
        </h2>
        <p class="mt-2 max-w-3xl text-slate-600">{$t('guide.objects.desc')}</p>
      {/if}

      <div class="mt-6 space-y-5">
        {#each OBJECTS as obj (obj.key)}
          <article
            id="object-{obj.key}"
            class="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <header class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 class="text-xl font-bold text-slate-900">
                <EntityIcon kind={obj.icon} size={15} />
                {$t(`guide.objects.items.${obj.key}.name`)}
              </h3>
              <code class="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-500" dir="ltr">
                {$t(`guide.objects.items.${obj.key}.code`)}
              </code>
            </header>

            <p class="mt-3 leading-relaxed text-slate-700">
              {$t(`guide.objects.items.${obj.key}.what`)}
            </p>

            <!-- Life cycle: the JSON stores one "a → b → c" string; splitting it
                 here keeps the translations readable and the chips consistent. -->
            <div class="mt-4">
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {$t('guide.labels.lifecycle')}
              </p>
              <ol class="mt-2 flex flex-wrap items-center gap-1.5">
                {#each asStages($t(`guide.objects.items.${obj.key}.stages`)) as stage, i (i)}
                  {#if i > 0}
                    <li class="text-slate-300" aria-hidden="true">{$isRtl ? '←' : '→'}</li>
                  {/if}
                  <li
                    class="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900"
                  >
                    {stage}
                  </li>
                {/each}
              </ol>
            </div>

            <dl class="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt class="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {$t('guide.labels.where')}
                </dt>
                <dd class="mt-1 text-sm leading-relaxed text-slate-600">
                  {$t(`guide.objects.items.${obj.key}.where`)}
                </dd>
              </div>
              <div>
                <dt class="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {$t('guide.labels.actions')}
                </dt>
                <dd class="mt-1 text-sm leading-relaxed text-slate-600">
                  {$t(`guide.objects.items.${obj.key}.do`)}
                </dd>
              </div>
            </dl>

            <ul class="mt-4 flex flex-wrap gap-2">
              {#each obj.links as key (key)}
                {@const link = LINKS[key]}
                <li>
                  <a
                    href={link.href}
                    target={link.external ? '_blank' : undefined}
                    rel={link.external ? 'noreferrer' : undefined}
                    class="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-sm font-semibold text-rose-800 transition hover:border-rose-400 hover:bg-rose-100"
                  >
                    <EntityIcon kind={link.icon} size={14} />
                    {nameOf(key)}
                  </a>
                </li>
              {/each}
            </ul>
          </article>
        {/each}
      </div>
    </section>
    {/if}

    <!-- ── 4. Core flows ──────────────────────────────────────── -->
    {#if show('flows')}
    <section id="flows" class="mb-16 scroll-mt-20">
      {#if !sectionKey}
        <h2 class="text-2xl font-bold text-slate-900 sm:text-3xl">
          <a href="/guid/flows" class="transition hover:text-rose-700">{$t('guide.flows.title')}</a>
        </h2>
        <p class="mt-2 text-slate-600">{$t('guide.flows.desc')}</p>
      {/if}

      <ol class="mt-6 space-y-4">
        {#each FLOWS as flow, i (flow.key)}
          <li
            class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm border-s-4 border-s-rose-500"
          >
            <h3 class="text-lg font-bold text-slate-900">
              <span class="me-1 text-slate-400">{i + 1}.</span>
              <EntityIcon kind={flow.icon} size={15} />
              {$t(`guide.flows.steps.${flow.key}.title`)}
            </h3>
            <p class="mt-2 leading-relaxed text-slate-700">
              {$t(`guide.flows.steps.${flow.key}.text`)}
            </p>
            <p class="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
              <span class="font-semibold text-slate-500">{$t('guide.labels.howto')}:</span>
              {$t(`guide.flows.steps.${flow.key}.where`)}
            </p>
            <a
              href={flow.href}
              class="mt-3 inline-flex items-center gap-1 rounded-lg border border-rose-300 px-3 py-1.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-600 hover:text-white"
            >
              {$t(`guide.flows.steps.${flow.key}.cta`)}
              <span aria-hidden="true">{$isRtl ? '←' : '→'}</span>
            </a>
          </li>
        {/each}
      </ol>
    </section>
    {/if}

    <!-- ── 5. Governing principles ────────────────────────────── -->
    {#if show('principles')}
    <section id="principles" class="mb-16 scroll-mt-20">
      {#if !sectionKey}
        <h2 class="text-2xl font-bold text-slate-900 sm:text-3xl">
          <a href="/guid/principles" class="transition hover:text-rose-700">{$t('guide.principles.title')}</a>
        </h2>
        <p class="mt-2 max-w-3xl text-slate-600">{$t('guide.principles.desc')}</p>
      {/if}

      <div class="mt-6 grid gap-4 sm:grid-cols-2">
        {#each PRINCIPLES as key (key)}
          <div class="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
            <h3 class="text-lg font-bold text-amber-900">
              {$t(`guide.principles.items.${key}.title`)}
            </h3>
            <p class="mt-2 text-sm leading-relaxed text-amber-950/80">
              {$t(`guide.principles.items.${key}.text`)}
            </p>
          </div>
        {/each}
      </div>
    </section>
    {/if}

    <!-- ── Help ───────────────────────────────────────────────── -->
    <section class="mb-12 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
      <h2 class="text-xl font-bold text-slate-900">{$t('guide.help.title')}</h2>
      <p class="mx-auto mt-2 max-w-2xl text-slate-600">{$t('guide.help.text')}</p>
      <div class="mt-4 flex flex-wrap justify-center gap-3">
        <a
          href="/guid/how"
          class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-rose-400 hover:text-rose-700"
        >
          {nameOf('howto')}
        </a>
        <a
          href="/faq"
          class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-rose-400 hover:text-rose-700"
        >
          {$t('guide.help.faq')}
        </a>
        <a
          href="/concierge"
          class="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
        >
          {$t('guide.help.concierge')}
        </a>
      </div>
    </section>

    <footer class="pb-24 text-center text-sm text-slate-400">
      <a href="#top" class="underline-offset-4 hover:underline">{$t('guide.backToTop')}</a>
      <p class="mt-2">{$t('guide.footer')}</p>
      <!-- The agent guide is reachable and crawlable but intentionally not
           surfaced in the visible layout yet; Tab reveals it. -->
      <a
        href="/guid/ai"
        class="sr-only mt-3 focus:not-sr-only focus:inline-block focus:rounded-lg focus:border focus:border-slate-300 focus:px-3 focus:py-1.5 focus:text-slate-600"
      >
        {$t('guide.ai.cta')}
      </a>
    </footer>
  </div>
</div>

<style>
  /* The guide is a document, not an app screen — a plain light canvas keeps the
     long-form text readable even where the app shell is dark. */
  .guide :global(code) {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
</style>
