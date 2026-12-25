<!--
  /split-profits - "How to split profits between partners", a search-led guide.

  Written for people who type the question into a search box: in Hebrew there
  is no real answer on the first page (only divorce calculators and expense
  splitters), and in English the "sweat equity / equity split" pages are all
  investor-shaped. It walks through the four common splits, works one example
  in numbers, and lands on the calculator at /partnership.

  Built like /its-yours: one route, one namespace, inline SVG with no words in
  it, Article + FAQPage JSON-LD, and a share bar. Every class is prefixed
  `sp-`: global `.top`/`.label` rules leak position into scoped styles.
-->
<script>
  import { onMount } from 'svelte';
  import { t, locale, isRtl } from '$lib/translations';
  import { registerHref } from '$lib/nav/registerHref.js';
  import { breadcrumbs, jsonLdBody } from '$lib/seo/jsonLd.js';

  const BASE = 'https://www.1lev1.com/split-profits';
  const OG_IMAGE = 'https://www.1lev1.com/og/split-profits.png';

  const METHODS = ['m1', 'm2', 'm3', 'm4'];
  const ROWS = ['hours', 'money', 'total', 'share', 'of', 'equal'];
  const STARTS = ['s1', 's2', 's3', 's4'];
  const FAQ = ['1', '2', '3', '4'];

  // Canonical is the bare path for Hebrew and ?lang=xx otherwise - the same
  // rule app.html's fallback canonical follows.
  let shareUrl = $derived($locale === 'he' ? BASE : `${BASE}?lang=${$locale}`);
  let startHref = $derived(registerHref($locale, '/split-profits'));
  let arrow = $derived($isRtl ? '←' : '→');

  let enc = $derived(encodeURIComponent(shareUrl));
  let encText = $derived(encodeURIComponent($t('splitProfits.meta.shareText')));
  let shareLinks = $derived([
    { key: 'whatsapp', href: `https://wa.me/?text=${encText}%20${enc}` },
    { key: 'facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${enc}` },
    { key: 'linkedin', href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc}` },
    { key: 'x', href: `https://twitter.com/intent/tweet?text=${encText}&url=${enc}` }
  ]);

  const crumbLd = $derived(
    breadcrumbs([
      { name: $t('home.crumb.home'), url: 'https://www.1lev1.com/' },
      { name: $t('splitProfits.hero.title'), url: BASE }
    ])
  );
  const articleLd = $derived({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: $t('splitProfits.hero.title'),
    description: $t('splitProfits.meta.description'),
    image: OG_IMAGE,
    inLanguage: $locale,
    datePublished: '2026-12-12',
    author: { '@type': 'Organization', name: '1💗1', url: 'https://www.1lev1.com' },
    publisher: { '@type': 'Organization', name: '1💗1', url: 'https://www.1lev1.com' },
    mainEntityOfPage: shareUrl
  });
  const faqLd = $derived({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((n) => ({
      '@type': 'Question',
      name: $t(`splitProfits.faq.q${n}`),
      acceptedAnswer: { '@type': 'Answer', text: $t(`splitProfits.faq.a${n}`) }
    }))
  });

  let canNativeShare = $state(false);
  let copied = $state(false);

  onMount(() => {
    canNativeShare = typeof navigator !== 'undefined' && !!navigator.share;
  });

  async function nativeShare() {
    try {
      await navigator.share({
        title: $t('splitProfits.hero.title'),
        text: $t('splitProfits.meta.shareText'),
        url: shareUrl
      });
    } catch {
      // The reader closed the sheet - nothing to do.
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      copied = true;
      setTimeout(() => (copied = false), 2200);
    } catch {
      copied = false;
    }
  }
</script>

<svelte:head>
  <title>{$t('splitProfits.meta.title')}</title>
  <meta name="description" content={$t('splitProfits.meta.description')} />
  <link rel="canonical" href={shareUrl} />
  <meta property="og:type" content="article" />
  <meta property="og:url" content={shareUrl} />
  <meta property="og:title" content={$t('splitProfits.meta.title')} />
  <meta property="og:description" content={$t('splitProfits.meta.description')} />
  <meta property="og:image" content={OG_IMAGE} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={$t('splitProfits.meta.title')} />
  <meta name="twitter:description" content={$t('splitProfits.meta.description')} />
  <meta name="twitter:image" content={OG_IMAGE} />
  {@html `<script type="application/ld+json">${jsonLdBody(articleLd)}<\/script>`}
  {@html `<script type="application/ld+json">${jsonLdBody(faqLd)}<\/script>`}
  {@html `<script type="application/ld+json">${jsonLdBody(crumbLd)}<\/script>`}
</svelte:head>

<article class="sp">
  <!-- ─── Hero ─────────────────────────────────────────────── -->
  <header class="sp-hero">
    <p class="sp-eyebrow">{$t('splitProfits.hero.eyebrow')}</p>
    <h1>{$t('splitProfits.hero.title')}</h1>
    <p class="sp-subtitle">{$t('splitProfits.hero.subtitle')}</p>
    <p class="sp-byline">
      <span>{$t('splitProfits.hero.byline')}</span>
      <span aria-hidden="true">·</span>
      <span>{$t('splitProfits.hero.readTime')}</span>
    </p>

    <!-- One coin, cut along two lines: the even half and the earned share. -->
    <svg class="sp-art" viewBox="0 0 240 140" aria-hidden="true">
      <circle class="sp-coin" cx="120" cy="70" r="56" />
      <path class="sp-slice" d="M120 70 L120 14 A56 56 0 1 1 74.7 102.9 Z" />
      <path class="sp-half" d="M120 10 V130" />
      <circle class="sp-dot" cx="120" cy="70" r="5" />
    </svg>
  </header>

  <!-- ─── Intro ────────────────────────────────────────────── -->
  <section class="sp-section">
    <p class="sp-lead">{$t('splitProfits.intro.p1')}</p>
    <p>{$t('splitProfits.intro.p2')}</p>
    <p>{$t('splitProfits.intro.p3')}</p>
  </section>

  <!-- ─── The four methods ─────────────────────────────────── -->
  <section class="sp-section">
    <p class="sp-kicker">{$t('splitProfits.methods.kicker')}</p>
    <h2>{$t('splitProfits.methods.title')}</h2>

    <ol class="sp-methods">
      {#each METHODS as m, i (m)}
        <li class="sp-method" class:sp-method-pick={m === 'm4'}>
          <h3><span class="sp-n">{i + 1}</span>{$t(`splitProfits.methods.${m}.title`)}</h3>
          <p>{$t(`splitProfits.methods.${m}.body`)}</p>
          {#if m === 'm4'}
            <p class="sp-formula">{$t('splitProfits.methods.m4.formula')}</p>
          {/if}
          <p>
            <strong>{$t('splitProfits.methods.works')}</strong>
            {$t(`splitProfits.methods.${m}.works`)}
          </p>
          {#if m === 'm4'}
            <p>
              <strong>{$t('splitProfits.methods.cost')}</strong>
              {$t('splitProfits.methods.m4.cost')}
            </p>
          {:else}
            <p>
              <strong>{$t('splitProfits.methods.breaks')}</strong>
              {$t(`splitProfits.methods.${m}.breaks`)}
            </p>
          {/if}
          {#if m === 'm1'}
            <p class="sp-beat">{$t('splitProfits.methods.m1.line')}</p>
          {/if}
        </li>
      {/each}
    </ol>
  </section>

  <!-- ─── Worked example ───────────────────────────────────── -->
  <section class="sp-section sp-panel">
    <p class="sp-kicker">{$t('splitProfits.example.kicker')}</p>
    <h2>{$t('splitProfits.example.title')}</h2>
    <p>{$t('splitProfits.example.lede')}</p>

    <div class="sp-table-wrap">
      <table class="sp-table">
        <thead>
          <tr>
            <th scope="col"><span class="sp-sr">{$t('splitProfits.example.kicker')}</span></th>
            <th scope="col">{$t('splitProfits.example.colA')}</th>
            <th scope="col">{$t('splitProfits.example.colB')}</th>
          </tr>
        </thead>
        <tbody>
          {#each ROWS as r (r)}
            <tr class:sp-row-key={r === 'share'} class:sp-row-muted={r === 'equal'}>
              <th scope="row">{$t(`splitProfits.example.${r}`)}</th>
              <td dir="auto">{$t(`splitProfits.example.${r}A`)}</td>
              <td dir="auto">{$t(`splitProfits.example.${r}B`)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <p class="sp-panel-close">{$t('splitProfits.example.close')}</p>
    <p>{$t('splitProfits.example.next')}</p>
  </section>

  <!-- ─── Hard to measure ──────────────────────────────────── -->
  <section class="sp-section">
    <h2>{$t('splitProfits.hard.title')}</h2>
    <p>{$t('splitProfits.hard.p1')}</p>
  </section>

  <!-- ─── How to start ─────────────────────────────────────── -->
  <section class="sp-section">
    <h2>{$t('splitProfits.start.title')}</h2>
    <ol class="sp-steps">
      {#each STARTS as s (s)}
        <li>{$t(`splitProfits.start.${s}`)}</li>
      {/each}
    </ol>
  </section>

  <!-- ─── In a rikma ───────────────────────────────────────── -->
  <section class="sp-section">
    <h2>{$t('splitProfits.rikma.title')}</h2>
    <p>{$t('splitProfits.rikma.p1')}</p>
    <p>{$t('splitProfits.rikma.p2')}</p>
  </section>

  <!-- ─── FAQ ──────────────────────────────────────────────── -->
  <section class="sp-section">
    <h2>{$t('splitProfits.faq.title')}</h2>
    <div class="sp-faq">
      {#each FAQ as n (n)}
        <details>
          <summary>{$t(`splitProfits.faq.q${n}`)}</summary>
          <p>{$t(`splitProfits.faq.a${n}`)}</p>
        </details>
      {/each}
    </div>
  </section>

  <!-- ─── Share ────────────────────────────────────────────── -->
  <div class="sp-share">
    <p class="sp-share-title">{$t('splitProfits.share.title')}</p>
    <div class="sp-share-row">
      {#if canNativeShare}
        <button type="button" class="sp-chip sp-chip-strong" onclick={nativeShare}>
          {$t('splitProfits.share.native')}
        </button>
      {/if}
      {#each shareLinks as s (s.key)}
        <a class="sp-chip" href={s.href} target="_blank" rel="noopener noreferrer">
          {$t(`splitProfits.share.${s.key}`)}
        </a>
      {/each}
      <button type="button" class="sp-chip" onclick={copyLink} aria-live="polite">
        {copied ? $t('splitProfits.share.copied') : $t('splitProfits.share.copy')}
      </button>
    </div>
  </div>

  <!-- ─── Closing ──────────────────────────────────────────── -->
  <section class="sp-close">
    <h2>{$t('splitProfits.close.title')}</h2>
    <p>{$t('splitProfits.close.p1')}</p>
    <div class="sp-ctas">
      <a class="sp-btn sp-btn-primary" href="/partnership" data-sveltekit-preload-data>
        {$t('splitProfits.close.ctaCalc')}
      </a>
      <a class="sp-btn" href={startHref} data-sveltekit-preload-data>
        {$t('splitProfits.close.ctaStart')}
      </a>
    </div>
    <a class="sp-more" href="/partner-not-contributing" data-sveltekit-preload-data>
      {$t('splitProfits.close.ctaMore')} <span aria-hidden="true">{arrow}</span>
    </a>
  </section>
</article>

<style>
  .sp {
    --sp-muted: var(--tm, #94a3b8);
    --sp-card: var(--s1, rgba(255, 255, 255, 0.06));
    --sp-card-2: var(--s2, rgba(255, 255, 255, 0.04));
    --sp-radius: var(--radius-theme, 0.9rem);

    max-width: 46rem;
    margin: 0 auto;
    padding: 2.5rem 1rem 5rem;
    color: var(--text);
    font-size: 1.07rem;
    line-height: 1.9;
  }

  /* ── hero ── */
  .sp-hero {
    text-align: center;
    margin-bottom: 3rem;
  }
  .sp-eyebrow,
  .sp-kicker {
    margin: 0 0 0.5rem;
    font-size: 0.85rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--barbi-pink);
  }
  h1 {
    margin: 0 0 0.6rem;
    font-family: 'Sababa', 'Heebo', sans-serif;
    font-size: clamp(2.2rem, 8vw, 4rem);
    font-weight: 800;
    line-height: 1.1;
    color: var(--gold);
  }
  .sp-subtitle {
    margin: 0 auto 1rem;
    max-width: 34rem;
    font-size: clamp(1.1rem, 3.2vw, 1.4rem);
    font-weight: 600;
    line-height: 1.5;
  }
  .sp-byline {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
    margin: 0 0 1.5rem;
    font-size: 0.92rem;
    color: var(--sp-muted);
  }
  .sp-art {
    display: block;
    width: 100%;
    max-width: 15rem;
    height: auto;
    margin: 0 auto;
  }
  .sp-coin {
    fill: var(--sp-card);
    stroke: var(--gold);
    stroke-width: 4;
  }
  .sp-slice {
    fill: var(--barbi-pink);
    opacity: 0.85;
  }
  .sp-half {
    stroke: var(--sp-muted);
    stroke-width: 3;
    stroke-dasharray: 6 6;
  }
  .sp-dot {
    fill: var(--gold);
  }

  /* ── text ── */
  .sp-section {
    margin-bottom: 3.25rem;
  }
  h2 {
    margin: 0 0 1rem;
    font-size: clamp(1.4rem, 4vw, 1.85rem);
    font-weight: 800;
    line-height: 1.3;
    color: var(--gold);
  }
  h3 {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    margin: 0 0 0.5rem;
    font-size: 1.15rem;
    font-weight: 800;
    line-height: 1.4;
  }
  p {
    margin: 0 0 1rem;
  }
  .sp-lead {
    font-size: 1.18rem;
    font-weight: 600;
  }
  .sp-beat {
    margin-top: 0.5rem;
    font-weight: 800;
    color: var(--barbi-pink);
  }

  /* ── methods ── */
  .sp-methods {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 1rem;
  }
  .sp-method {
    padding: 1.25rem 1.25rem 0.5rem;
    border-radius: var(--sp-radius);
    background: var(--sp-card);
    border: 1px solid transparent;
  }
  .sp-method-pick {
    border-color: var(--gold);
  }
  .sp-n {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 2rem;
    height: 2rem;
    border-radius: 999px;
    background: var(--barbi-pink);
    color: #fff;
    font-size: 1rem;
  }
  .sp-formula {
    padding: 0.75rem 1rem;
    border-radius: var(--sp-radius);
    background: var(--sp-card-2);
    border-inline-start: 4px solid var(--gold);
    font-weight: 800;
  }

  /* ── example ── */
  .sp-panel {
    padding: 1.5rem 1.25rem 0.75rem;
    border-radius: var(--sp-radius);
    background: var(--sp-card);
  }
  .sp-table-wrap {
    overflow-x: auto;
    margin: 0 0 1.25rem;
  }
  .sp-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.98rem;
    line-height: 1.5;
  }
  .sp-table th,
  .sp-table td {
    padding: 0.6rem 0.75rem;
    text-align: start;
    border-bottom: 1px solid var(--sp-card-2);
  }
  .sp-table thead th {
    color: var(--gold);
    font-weight: 800;
  }
  .sp-table tbody th {
    font-weight: 600;
    color: var(--sp-muted);
  }
  .sp-row-key td {
    font-size: 1.15rem;
    font-weight: 800;
    color: var(--barbi-pink);
  }
  .sp-row-muted td {
    color: var(--sp-muted);
    text-decoration: line-through;
  }
  .sp-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  .sp-panel-close {
    font-weight: 600;
  }

  /* ── steps ── */
  .sp-steps {
    margin: 0;
    padding-inline-start: 1.4rem;
  }
  .sp-steps li {
    margin-bottom: 0.4rem;
  }

  /* ── faq ── */
  .sp-faq details {
    margin-bottom: 0.75rem;
    padding: 0.9rem 1.1rem;
    border-radius: var(--sp-radius);
    background: var(--sp-card);
  }
  .sp-faq summary {
    cursor: pointer;
    font-weight: 800;
  }
  .sp-faq details p {
    margin: 0.6rem 0 0;
  }

  /* ── share ── */
  .sp-share {
    margin: 0 0 3rem;
    text-align: center;
  }
  .sp-share-title {
    margin-bottom: 0.75rem;
    font-weight: 800;
  }
  .sp-share-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
  }
  .sp-chip {
    padding: 0.4rem 0.95rem;
    border-radius: 999px;
    border: 1px solid var(--sp-muted);
    background: transparent;
    color: var(--text);
    font-size: 0.92rem;
    text-decoration: none;
    cursor: pointer;
  }
  .sp-chip-strong {
    border-color: var(--barbi-pink);
    background: var(--barbi-pink);
    color: #fff;
  }

  /* ── closing ── */
  .sp-close {
    padding: 2rem 1.25rem;
    border-radius: var(--sp-radius);
    background: var(--sp-card);
    text-align: center;
  }
  .sp-ctas {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.75rem;
    margin: 1.25rem 0 1rem;
  }
  .sp-btn {
    padding: 0.7rem 1.4rem;
    border-radius: 999px;
    border: 2px solid var(--gold);
    color: var(--gold);
    font-weight: 800;
    text-decoration: none;
  }
  .sp-btn-primary {
    background: var(--barbi-pink);
    border-color: var(--barbi-pink);
    color: #fff;
  }
  .sp-btn:hover {
    filter: brightness(1.1);
  }
  .sp-more:hover {
    text-decoration: underline;
  }
  .sp-more {
    color: var(--barbi-pink);
    font-weight: 700;
    text-decoration: none;
  }
</style>
