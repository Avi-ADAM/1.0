<script>
  import { onMount } from 'svelte';
  import { t, isRtl } from '$lib/translations';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import { idPr } from '$lib/stores/idPr';
  import LangSwitch from '$lib/components/onboard/LangSwitch.svelte';
  import { chromeExtensionUrl } from '$lib/timers/chromeExtension.js';

  /**
   * "How do I...?" — the short, task-first companion to the full guide (/guid).
   *
   * Each topic is one question, a one-line answer, three or four steps and a
   * button that lands on the real screen. Text lives in the `howto` namespace
   * (`howto.topics.<key>.{q,a,s1..s4,go}`); this file only says which category
   * a topic belongs to, how many steps it has and where its button goes.
   *
   * Interactive on purpose, but nothing is saved: the search, the open answers
   * and the ticked steps live in this page's state only. A link to a question
   * is the page address with `#<key>`, which opens that answer on arrival.
   */

  /** @type {'rtl' | 'ltr'} */
  let dir = $derived($isRtl ? 'rtl' : 'ltr');

  /** Currently selected rikma, if any — makes the rikma links land in context. */
  let pid = $derived($idPr && $idPr !== 0 ? $idPr : null);
  let moachTab = $derived(
    /** @param {string} tab */ (tab) => (pid ? `/moach/${pid}/${tab}` : '/moach')
  );

  const CATS = ['start', 'rikma', 'work', 'money', 'customers', 'agents'];

  /**
   * @typedef {{ key: string, cat: string, icon: import('$lib/celim/icons/entityIcons').EntityIconKind,
   *   steps: number, href: string, inRikma?: boolean, external?: boolean }} Topic
   */
  /** @type {Topic[]} */
  let TOPICS = $derived([
    { key: 'signup', cat: 'start', icon: 'signup', steps: 3, href: '/signup' },
    { key: 'profile', cat: 'start', icon: 'profile', steps: 3, href: '/me' },
    { key: 'offerings', cat: 'start', icon: 'offerings', steps: 3, href: '/me/offerings' },
    { key: 'openRikma', cat: 'rikma', icon: 'rikma', steps: 4, href: '/me?action=createproject' },
    { key: 'joinRikma', cat: 'rikma', icon: 'members', steps: 3, href: '/project' },
    { key: 'invite', cat: 'rikma', icon: 'add', steps: 3, href: moachTab('create'), inRikma: true },
    { key: 'vote', cat: 'rikma', icon: 'votes', steps: 3, href: '/lev' },
    { key: 'tools', cat: 'rikma', icon: 'settings', steps: 3, href: moachTab('tools'), inRikma: true },
    { key: 'disagree', cat: 'rikma', icon: 'maagad', steps: 3, href: '/consensus' },
    { key: 'createMission', cat: 'rikma', icon: 'mission', steps: 4, href: moachTab('create'), inRikma: true },
    { key: 'takeMission', cat: 'work', icon: 'mission', steps: 3, href: '/availableMission' },
    { key: 'timer', cat: 'work', icon: 'timer', steps: 3, href: '/timers' },
    { key: 'chromeTimer', cat: 'work', icon: 'timer', steps: 3, href: chromeExtensionUrl('howto'), external: true },
    { key: 'finish', cat: 'work', icon: 'done', steps: 3, href: moachTab('progress'), inRikma: true },
    { key: 'shifts', cat: 'work', icon: 'calendar', steps: 3, href: '/me/shifts' },
    { key: 'reportSale', cat: 'money', icon: 'money', steps: 3, href: moachTab('sales/new'), inRikma: true },
    { key: 'createProduct', cat: 'money', icon: 'product', steps: 3, href: moachTab('sales/manage/products'), inRikma: true },
    { key: 'split', cat: 'money', icon: 'split', steps: 3, href: moachTab('split'), inRikma: true },
    { key: 'shop', cat: 'money', icon: 'store', steps: 4, href: moachTab('sales/manage/connect'), inRikma: true },
    { key: 'promotion', cat: 'money', icon: 'star', steps: 3, href: moachTab('sales/manage/promotions'), inRikma: true },
    { key: 'wish', cat: 'customers', icon: 'wish', steps: 3, href: '/wish/new' },
    { key: 'leads', cat: 'customers', icon: 'inbox', steps: 3, href: moachTab('sales/manage/pipeline'), inRikma: true },
    { key: 'prospects', cat: 'customers', icon: 'target', steps: 4, href: moachTab('prospects'), inRikma: true },
    { key: 'event', cat: 'customers', icon: 'video', steps: 3, href: moachTab('events'), inRikma: true },
    { key: 'supplier', cat: 'customers', icon: 'service', steps: 3, href: '/join/supplier' },
    { key: 'connectAgent', cat: 'agents', icon: 'ai', steps: 3, href: '/mcp' },
    { key: 'aiKey', cat: 'agents', icon: 'key', steps: 3, href: '/me/settings/ai' },
    { key: 'opportunities', cat: 'agents', icon: 'opportunity', steps: 3, href: '/hub/opportunities' },
    { key: 'desktop', cat: 'agents', icon: 'devices', steps: 3, href: '/download' }
  ]);

  /** @param {number} n */
  const stepNums = (n) => Array.from({ length: n }, (_, i) => i + 1);

  /**
   * Lower-case, accents and Hebrew/Arabic vowel marks removed, so "café",
   * "cafe" and a pointed Hebrew word all match their plain spelling.
   * @param {string} s
   */
  const norm = (s) =>
    s
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLocaleLowerCase()
      .trim();

  let query = $state('');
  let cat = $state('all');
  /** @type {Record<string, boolean>} */
  let open = $state({});
  /** @type {Record<string, boolean>} */
  let ticked = $state({});
  let copiedKey = $state('');

  /** The searchable text of a topic, in the current language. */
  let haystack = $derived(
    Object.fromEntries(
      TOPICS.map((tp) => [
        tp.key,
        norm(
          [
            $t(`howto.topics.${tp.key}.q`),
            $t(`howto.topics.${tp.key}.a`),
            ...stepNums(tp.steps).map((n) => $t(`howto.topics.${tp.key}.s${n}`))
          ].join(' ')
        )
      ])
    )
  );

  /** Every word of the query has to appear somewhere in the topic. */
  let words = $derived(norm(query).split(/\s+/).filter(Boolean));
  let matching = $derived(
    TOPICS.filter((tp) => words.every((w) => haystack[tp.key].includes(w)))
  );
  let shown = $derived(cat === 'all' ? matching : matching.filter((tp) => tp.cat === cat));
  /** @param {string} c */
  const countIn = (c) => (c === 'all' ? matching.length : matching.filter((tp) => tp.cat === c).length);

  let allOpen = $derived(shown.length > 0 && shown.every((tp) => open[tp.key]));

  function toggleAll() {
    const next = !allOpen;
    for (const tp of shown) open[tp.key] = next;
  }

  /** @param {Topic} tp */
  const doneCount = (tp) => stepNums(tp.steps).filter((n) => ticked[`${tp.key}.${n}`]).length;

  /** @param {string} key */
  async function copyLink(key) {
    const url = `${location.origin}${location.pathname}#${key}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard refused (an old browser, or no permission): at least put the
      // address in the bar, where it can be copied by hand.
      history.replaceState(history.state, '', `#${key}`);
    }
    copiedKey = key;
    setTimeout(() => {
      if (copiedKey === key) copiedKey = '';
    }, 2000);
  }

  /** Open the question named in the address (`/guid/how#timer`) and bring it into view. */
  function openFromHash() {
    const key = decodeURIComponent(location.hash.slice(1));
    if (!TOPICS.some((tp) => tp.key === key)) return;
    cat = 'all';
    query = '';
    open[key] = true;
    requestAnimationFrame(() => document.getElementById(key)?.scrollIntoView({ block: 'start' }));
  }

  onMount(() => {
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  });
</script>

<svelte:head>
  <title>{$t('howto.meta.title')}</title>
  <meta name="description" content={$t('howto.meta.description')} />
</svelte:head>

<div class="howto min-h-screen bg-slate-50 text-slate-800" {dir}>
  <div class="mx-auto max-w-3xl px-4 py-10 sm:px-6">
    <!-- ── Header ─────────────────────────────────────────────── -->
    <header id="top" class="mb-8">
      <div class="flex items-center justify-between gap-3">
        <a
          href="/guid"
          class="text-sm font-semibold text-rose-700 underline-offset-4 hover:underline"
        >
          {$t('howto.kicker')}
        </a>
        <div dir="ltr"><LangSwitch /></div>
      </div>
      <h1 class="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        {$t('howto.title')}
      </h1>
      <p class="mt-3 text-lg leading-relaxed text-slate-600">{$t('howto.lede')}</p>
    </header>

    <!-- ── Search and topics ──────────────────────────────────── -->
    <div
      class="sticky top-0 z-20 -mx-4 mb-6 border-b border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border"
    >
      <label for="howto-search" class="sr-only">{$t('howto.search.label')}</label>
      <div class="relative">
        <span class="pointer-events-none absolute inset-y-0 start-3 flex items-center text-slate-400">
          <EntityIcon kind="search" size={18} />
        </span>
        <input
          id="howto-search"
          type="search"
          bind:value={query}
          placeholder={$t('howto.search.placeholder')}
          autocomplete="off"
          class="w-full rounded-xl border border-slate-300 bg-white py-2.5 pe-10 ps-10 text-base text-slate-800 placeholder:text-slate-400 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-200"
        />
        {#if query}
          <button
            type="button"
            onclick={() => (query = '')}
            class="absolute inset-y-0 end-2 my-auto h-8 rounded-lg px-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            aria-label={$t('howto.search.clear')}
          >
            <span aria-hidden="true">✕</span>
          </button>
        {/if}
      </div>

      <div class="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={$t('howto.cats.label')}>
        {#each ['all', ...CATS] as c (c)}
          <button
            type="button"
            onclick={() => (cat = c)}
            aria-pressed={cat === c}
            class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold transition {cat === c
              ? 'border-rose-600 bg-rose-600 text-white'
              : 'border-slate-300 bg-white text-slate-700 hover:border-rose-400 hover:text-rose-700'}"
          >
            {$t(`howto.cats.${c}`)}
            <span class="text-xs opacity-75">{countIn(c)}</span>
          </button>
        {/each}
      </div>
    </div>

    <div class="mb-3 flex items-center justify-between gap-3 text-sm text-slate-500">
      <p aria-live="polite">{$t('howto.search.results', { count: shown.length })}</p>
      {#if shown.length > 0}
        <button
          type="button"
          onclick={toggleAll}
          class="font-semibold text-rose-700 underline-offset-4 hover:underline"
        >
          {allOpen ? $t('howto.labels.hideAll') : $t('howto.labels.showAll')}
        </button>
      {/if}
    </div>

    <!-- ── Questions ──────────────────────────────────────────── -->
    {#if shown.length === 0}
      <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <p class="font-semibold text-slate-700">{$t('howto.search.none')}</p>
        <p class="mt-1 text-sm text-slate-500">{$t('howto.search.noneHint')}</p>
        <a
          href="/guid"
          class="mt-4 inline-flex rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
        >
          {$t('howto.fullGuide.cta')}
        </a>
      </div>
    {:else}
      <ul class="space-y-3">
        {#each shown as tp (tp.key)}
          {@const isOpen = !!open[tp.key]}
          {@const done = doneCount(tp)}
          <li id={tp.key} class="scroll-mt-40 rounded-2xl border border-slate-200 bg-white shadow-sm">
            <h2>
              <button
                type="button"
                id="{tp.key}-q"
                aria-expanded={isOpen}
                aria-controls="{tp.key}-a"
                onclick={() => (open[tp.key] = !isOpen)}
                class="flex w-full items-center gap-3 rounded-2xl p-4 text-start transition hover:bg-rose-50/60"
              >
                <EntityIcon kind={tp.icon} size={20} />
                <span class="min-w-0 flex-1">
                  <span class="block text-base font-bold text-slate-900 sm:text-lg">
                    {$t(`howto.topics.${tp.key}.q`)}
                  </span>
                  {#if !isOpen}
                    <span class="mt-0.5 block text-sm text-slate-500">{$t(`howto.topics.${tp.key}.a`)}</span>
                  {/if}
                </span>
                {#if done > 0}
                  <span class="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                    {done}/{tp.steps}
                  </span>
                {/if}
                <span
                  aria-hidden="true"
                  class="shrink-0 text-slate-400 transition-transform {isOpen ? 'rotate-180' : ''}">▾</span
                >
              </button>
            </h2>

            {#if isOpen}
              <div id="{tp.key}-a" role="region" aria-labelledby="{tp.key}-q" class="px-4 pb-5">
                <p class="text-slate-700">{$t(`howto.topics.${tp.key}.a`)}</p>

                <p class="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {$t('howto.labels.steps')}
                </p>
                <ol class="mt-2 space-y-2">
                  {#each stepNums(tp.steps) as n (n)}
                    {@const id = `${tp.key}-s${n}`}
                    <li class="flex items-start gap-3">
                      <input
                        {id}
                        type="checkbox"
                        bind:checked={ticked[`${tp.key}.${n}`]}
                        title={$t('howto.labels.markStep')}
                        class="mt-1 h-5 w-5 shrink-0 rounded border-slate-300 text-rose-600 focus:ring-rose-300"
                      />
                      <label
                        for={id}
                        class="leading-relaxed {ticked[`${tp.key}.${n}`]
                          ? 'text-slate-400 line-through'
                          : 'text-slate-700'}"
                      >
                        <span class="me-1 font-semibold text-rose-700">{n}.</span>
                        {$t(`howto.topics.${tp.key}.s${n}`)}
                      </label>
                    </li>
                  {/each}
                </ol>

                <p class="mt-3 text-sm text-slate-500" aria-live="polite">
                  {done === tp.steps
                    ? $t('howto.labels.allDone')
                    : $t('howto.labels.progress', { done, total: tp.steps })}
                </p>

                {#if tp.inRikma && !pid}
                  <p class="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    {$t('howto.labels.pickRikma')}
                  </p>
                {/if}

                <div class="mt-4 flex flex-wrap items-center gap-3">
                  <a
                    href={tp.href}
                    target={tp.external ? '_blank' : undefined}
                    rel={tp.external ? 'noreferrer' : undefined}
                    class="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
                  >
                    {$t(`howto.topics.${tp.key}.go`)}
                    {#if tp.external}
                      <span class="sr-only">{$t('howto.labels.external')}</span>
                    {/if}
                    <span aria-hidden="true">{$isRtl ? '←' : '→'}</span>
                  </a>
                  <button
                    type="button"
                    onclick={() => copyLink(tp.key)}
                    class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-rose-400 hover:text-rose-700"
                  >
                    <EntityIcon kind="link" size={14} />
                    <span aria-live="polite">
                      {copiedKey === tp.key ? $t('howto.labels.copied') : $t('howto.labels.copy')}
                    </span>
                  </button>
                </div>
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}

    <!-- ── Full guide ─────────────────────────────────────────── -->
    <section class="mt-12 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
      <h2 class="text-xl font-bold text-slate-900">{$t('howto.fullGuide.title')}</h2>
      <p class="mx-auto mt-2 max-w-xl text-slate-600">{$t('howto.fullGuide.text')}</p>
      <div class="mt-4 flex flex-wrap justify-center gap-3">
        <a
          href="/guid"
          class="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
        >
          {$t('howto.fullGuide.cta')}
        </a>
        <a
          href="/faq"
          class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-rose-400 hover:text-rose-700"
        >
          {$t('howto.fullGuide.help')}
        </a>
      </div>
    </section>
  </div>
</div>
