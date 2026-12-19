<script>
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { t, isRtl } from '$lib/translations';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import { idPr } from '$lib/stores/idPr';
  import LangSwitch from '$lib/components/onboard/LangSwitch.svelte';
  import { chromeExtensionUrl } from '$lib/timers/chromeExtension.js';
  import { HOWTO_CATS, HOWTO_TOPICS, topicSlug, topicBySlug } from '$lib/guide/registry.js';
  import { jsonLdBody, faqPage, breadcrumbs } from '$lib/seo/jsonLd.js';

  /**
   * "How do I...?" — the short, task-first companion to the full guide (/guid).
   *
   * Two modes on one route:
   *  - `/guid/how` lists every question, with search, topic chips and answers
   *    that open in place. All answers are in the markup (closed ones are
   *    `hidden`), so a crawler reads every step and every link.
   *  - `/guid/how/<question>` is one question on a page of its own, with its
   *    own title, description and HowTo data, so a search result or an AI
   *    agent can send a member straight to it. The language is `?lang=xx`,
   *    like every other page of the site.
   *
   * Text lives in the `howto` namespace; which questions exist, their groups,
   * step counts and buttons live in $lib/guide/registry.js.
   *
   * Nothing is saved: the search, the open answers and the ticked steps live
   * in this page's state only.
   */

  /** @typedef {import('$lib/guide/registry.js').HowtoTopic} HowtoTopic */

  const SITE = 'https://www.1lev1.com';

  /** @type {'rtl' | 'ltr'} */
  let dir = $derived($isRtl ? 'rtl' : 'ltr');

  /** Currently selected rikma, if any — makes the rikma links land in context. */
  let pid = $derived($idPr && $idPr !== 0 ? $idPr : null);

  /** @param {HowtoTopic} tp */
  const hrefOf = (tp) =>
    tp.chrome
      ? chromeExtensionUrl('howto')
      : tp.tab
        ? pid
          ? `/moach/${pid}/${tp.tab}`
          : '/moach'
        : (tp.href ?? '/');

  /** The question this address names, or null on the list. */
  let single = $derived(topicBySlug(page.params.topic));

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

  /** The searchable text of a question, in the current language. */
  let haystack = $derived(
    Object.fromEntries(
      HOWTO_TOPICS.map((tp) => [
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

  /** Every word of the query has to appear somewhere in the question. */
  let words = $derived(norm(query).split(/\s+/).filter(Boolean));
  let matching = $derived(
    HOWTO_TOPICS.filter((tp) => words.every((w) => haystack[tp.key].includes(w)))
  );
  let shown = $derived(cat === 'all' ? matching : matching.filter((tp) => tp.cat === cat));
  /** @param {string} c */
  const countIn = (c) =>
    c === 'all' ? matching.length : matching.filter((tp) => tp.cat === c).length;

  let allOpen = $derived(shown.length > 0 && shown.every((tp) => open[tp.key]));

  function toggleAll() {
    const next = !allOpen;
    for (const tp of shown) open[tp.key] = next;
  }

  /** Other questions in the same group, for the single-question page. */
  let related = $derived(
    single ? HOWTO_TOPICS.filter((tp) => tp.cat === single.cat && tp.key !== single.key) : []
  );

  /** @param {HowtoTopic} tp */
  const doneCount = (tp) => stepNums(tp.steps).filter((n) => ticked[`${tp.key}.${n}`]).length;

  /** @param {HowtoTopic} tp */
  const pageOf = (tp) => `/guid/how/${topicSlug(tp.key)}`;

  /** @param {HowtoTopic} tp */
  async function copyLink(tp) {
    const lang = page.url.searchParams.get('lang');
    const url = `${location.origin}${pageOf(tp)}${lang ? `?lang=${lang}` : ''}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard refused (an old browser, or no permission): open the page,
      // whose address can then be copied from the bar.
      location.href = url;
      return;
    }
    copiedKey = tp.key;
    setTimeout(() => {
      if (copiedKey === tp.key) copiedKey = '';
    }, 2000);
  }

  /** Older links (`/guid/how#timer`): open that question on the list. */
  function openFromHash() {
    if (single) return;
    const key = decodeURIComponent(location.hash.slice(1));
    if (!HOWTO_TOPICS.some((tp) => tp.key === key)) return;
    cat = 'all';
    query = '';
    open[key] = true;
    requestAnimationFrame(() =>
      document.getElementById(key)?.scrollIntoView({ block: 'start' })
    );
  }

  onMount(() => {
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  });

  /* Structured data: the list is a set of questions and answers; one question
     is a HowTo with its steps. Both carry a breadcrumb back to the guide. */
  let listLd = $derived(
    single
      ? null
      : faqPage(
          HOWTO_TOPICS.map((tp) => ({
            question: $t(`howto.topics.${tp.key}.q`),
            answer: [
              $t(`howto.topics.${tp.key}.a`),
              ...stepNums(tp.steps).map((n) => `${n}. ${$t(`howto.topics.${tp.key}.s${n}`)}`)
            ].join(' ')
          }))
        )
  );
  let howToLd = $derived(
    single
      ? {
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          name: $t(`howto.topics.${single.key}.q`),
          description: $t(`howto.topics.${single.key}.a`),
          url: `${SITE}${pageOf(single)}`,
          step: stepNums(single.steps).map((n) => ({
            '@type': 'HowToStep',
            position: n,
            text: $t(`howto.topics.${single.key}.s${n}`)
          }))
        }
      : null
  );
  let crumbLd = $derived(
    breadcrumbs([
      { name: $t('guide.title'), url: `${SITE}/guid` },
      { name: $t('howto.title'), url: `${SITE}/guid/how` },
      ...(single ? [{ name: $t(`howto.topics.${single.key}.q`), url: `${SITE}${pageOf(single)}` }] : [])
    ])
  );
</script>

<svelte:head>
  {#if single}
    <title>{$t(`howto.topics.${single.key}.q`)} · 1💗1</title>
    <meta name="description" content={$t(`howto.topics.${single.key}.a`)} />
    {#if howToLd}
      {@html `<script type="application/ld+json">${jsonLdBody(howToLd)}<\/script>`}
    {/if}
  {:else}
    <title>{$t('howto.meta.title')}</title>
    <meta name="description" content={$t('howto.meta.description')} />
    {#if listLd}
      {@html `<script type="application/ld+json">${jsonLdBody(listLd)}<\/script>`}
    {/if}
  {/if}
  {@html `<script type="application/ld+json">${jsonLdBody(crumbLd)}<\/script>`}
</svelte:head>

<!-- One answer: its steps, progress, the button to the screen and the link to
     the question's own page. Shared by the list and the single page. -->
{#snippet answer(/** @type {HowtoTopic} */ tp, /** @type {boolean} */ onList)}
  {@const done = doneCount(tp)}
  <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">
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

  {#if tp.tab && !pid}
    <p class="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
      {$t('howto.labels.pickRikma')}
    </p>
  {/if}

  <div class="mt-4 flex flex-wrap items-center gap-3">
    <a
      href={hrefOf(tp)}
      target={tp.chrome ? '_blank' : undefined}
      rel={tp.chrome ? 'noreferrer' : undefined}
      class="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
    >
      {$t(`howto.topics.${tp.key}.go`)}
      {#if tp.chrome}
        <span class="sr-only">{$t('howto.labels.external')}</span>
      {/if}
      <span aria-hidden="true">{$isRtl ? '←' : '→'}</span>
    </a>
    {#if onList}
      <a
        href={pageOf(tp)}
        class="text-sm font-semibold text-rose-700 underline-offset-4 hover:underline"
      >
        {$t('howto.labels.page')}
      </a>
    {/if}
    <button
      type="button"
      onclick={() => copyLink(tp)}
      class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-rose-400 hover:text-rose-700"
    >
      <EntityIcon kind="link" size={14} />
      <span aria-live="polite">
        {copiedKey === tp.key ? $t('howto.labels.copied') : $t('howto.labels.copy')}
      </span>
    </button>
  </div>
{/snippet}

<div class="howto min-h-screen bg-slate-50 text-slate-800" {dir}>
  <div class="mx-auto max-w-3xl px-4 py-10 sm:px-6">
    {#if single}
      <!-- ── One question ───────────────────────────────────────── -->
      <header id="top" class="mb-8">
        <div class="flex items-center justify-between gap-3">
          <nav class="flex flex-wrap items-center gap-2 text-sm font-semibold text-rose-700">
            <a href="/guid" class="underline-offset-4 hover:underline">{$t('guide.title')}</a>
            <span aria-hidden="true" class="text-slate-300">/</span>
            <a href="/guid/how" class="underline-offset-4 hover:underline">{$t('howto.title')}</a>
          </nav>
          <div dir="ltr"><LangSwitch /></div>
        </div>
        <p class="mt-6 text-sm font-semibold text-slate-500">
          <EntityIcon kind={single.icon} size={16} />
          {$t(`howto.cats.${single.cat}`)}
        </p>
        <h1 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          {$t(`howto.topics.${single.key}.q`)}
        </h1>
        <p class="mt-3 text-lg leading-relaxed text-slate-600">
          {$t(`howto.topics.${single.key}.a`)}
        </p>
      </header>

      <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        {@render answer(single, false)}
      </article>

      {#if related.length}
        <section class="mt-10">
          <h2 class="text-lg font-bold text-slate-900">{$t('howto.labels.related')}</h2>
          <ul class="mt-3 grid gap-2 sm:grid-cols-2">
            {#each related as tp (tp.key)}
              <li>
                <a
                  href={pageOf(tp)}
                  class="flex h-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-rose-300 hover:bg-rose-50/60"
                >
                  <EntityIcon kind={tp.icon} size={18} />
                  <span class="font-semibold text-slate-800">{$t(`howto.topics.${tp.key}.q`)}</span>
                </a>
              </li>
            {/each}
          </ul>
          <a
            href="/guid/how"
            class="mt-4 inline-block text-sm font-semibold text-rose-700 underline-offset-4 hover:underline"
          >
            {$t('howto.labels.allQuestions')}
          </a>
        </section>
      {/if}
    {:else}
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
          <span
            class="pointer-events-none absolute inset-y-0 start-3 flex items-center text-slate-400"
          >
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

        <div
          class="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label={$t('howto.cats.label')}
        >
          {#each ['all', ...HOWTO_CATS] as c (c)}
            <button
              type="button"
              onclick={() => (cat = c)}
              aria-pressed={cat === c}
              class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold transition {cat ===
              c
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
            <li
              id={tp.key}
              class="scroll-mt-40 rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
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
                    <span class="mt-0.5 block text-sm text-slate-500">
                      {$t(`howto.topics.${tp.key}.a`)}
                    </span>
                  </span>
                  {#if done > 0}
                    <span
                      class="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800"
                    >
                      {done}/{tp.steps}
                    </span>
                  {/if}
                  <span
                    aria-hidden="true"
                    class="shrink-0 text-slate-400 transition-transform {isOpen ? 'rotate-180' : ''}"
                    >▾</span
                  >
                </button>
              </h2>

              <!-- Closed answers stay in the markup (hidden), so a crawler
                   reads every step and follows every link. -->
              <div
                id="{tp.key}-a"
                role="region"
                aria-labelledby="{tp.key}-q"
                hidden={!isOpen}
                class="px-4 pb-5"
              >
                {@render answer(tp, true)}
              </div>
            </li>
          {/each}
        </ul>
      {/if}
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
