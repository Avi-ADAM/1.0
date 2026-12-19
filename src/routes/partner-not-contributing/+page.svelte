<!--
  /partner-not-contributing - "A partner who isn't contributing", a
  search-led guide.

  People search for this when the resentment has already built up. The page
  says why a partnership drifts out of balance (an even split rewards
  everyone the same, nobody counts, expectations were never said, life
  changes), gives four steps that need no blame, and leads to the
  contribution calculator at /partnership and the consent engine at
  /consensus. It deliberately stays out of the legal side: a partnership
  need not be incorporated, and the page is about the working relationship.

  Built like /split-profits: one route, one namespace, Article + FAQPage
  JSON-LD, a share bar. Every class is prefixed `pn-`.
-->
<script>
  import { onMount } from 'svelte';
  import { t, locale, isRtl } from '$lib/translations';
  import { registerHref } from '$lib/nav/registerHref.js';
  import { breadcrumbs, jsonLdBody } from '$lib/seo/jsonLd.js';

  const BASE = 'https://www.1lev1.com/partner-not-contributing';
  const OG_IMAGE = 'https://www.1lev1.com/og/partner-not-contributing.png';

  const REASONS = ['r1', 'r2', 'r3', 'r4'];
  const STEPS = ['s1', 's2', 's3', 's4'];
  const FAQ = ['1', '2', '3', '4'];

  // Canonical is the bare path for Hebrew and ?lang=xx otherwise - the same
  // rule app.html's fallback canonical follows.
  let shareUrl = $derived($locale === 'he' ? BASE : `${BASE}?lang=${$locale}`);
  let startHref = $derived(registerHref($locale, '/partner-not-contributing'));
  let arrow = $derived($isRtl ? '←' : '→');

  let enc = $derived(encodeURIComponent(shareUrl));
  let encText = $derived(encodeURIComponent($t('partnerNotContributing.meta.shareText')));
  let shareLinks = $derived([
    { key: 'whatsapp', href: `https://wa.me/?text=${encText}%20${enc}` },
    { key: 'facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${enc}` },
    { key: 'linkedin', href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc}` },
    { key: 'x', href: `https://twitter.com/intent/tweet?text=${encText}&url=${enc}` }
  ]);

  const crumbLd = $derived(
    breadcrumbs([
      { name: $t('home.crumb.home'), url: 'https://www.1lev1.com/' },
      { name: $t('partnerNotContributing.hero.title'), url: BASE }
    ])
  );
  const articleLd = $derived({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: $t('partnerNotContributing.hero.title'),
    description: $t('partnerNotContributing.meta.description'),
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
      name: $t(`partnerNotContributing.faq.q${n}`),
      acceptedAnswer: { '@type': 'Answer', text: $t(`partnerNotContributing.faq.a${n}`) }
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
        title: $t('partnerNotContributing.hero.title'),
        text: $t('partnerNotContributing.meta.shareText'),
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
  <title>{$t('partnerNotContributing.meta.title')}</title>
  <meta name="description" content={$t('partnerNotContributing.meta.description')} />
  <link rel="canonical" href={shareUrl} />
  <meta property="og:type" content="article" />
  <meta property="og:url" content={shareUrl} />
  <meta property="og:title" content={$t('partnerNotContributing.meta.title')} />
  <meta property="og:description" content={$t('partnerNotContributing.meta.description')} />
  <meta property="og:image" content={OG_IMAGE} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={$t('partnerNotContributing.meta.title')} />
  <meta name="twitter:description" content={$t('partnerNotContributing.meta.description')} />
  <meta name="twitter:image" content={OG_IMAGE} />
  {@html `<script type="application/ld+json">${jsonLdBody(articleLd)}<\/script>`}
  {@html `<script type="application/ld+json">${jsonLdBody(faqLd)}<\/script>`}
  {@html `<script type="application/ld+json">${jsonLdBody(crumbLd)}<\/script>`}
</svelte:head>

<article class="pn">
  <!-- ─── Hero ─────────────────────────────────────────────── -->
  <header class="pn-hero">
    <p class="pn-eyebrow">{$t('partnerNotContributing.hero.eyebrow')}</p>
    <h1>{$t('partnerNotContributing.hero.title')}</h1>
    <p class="pn-subtitle">{$t('partnerNotContributing.hero.subtitle')}</p>
    <p class="pn-byline">
      <span>{$t('partnerNotContributing.hero.byline')}</span>
      <span aria-hidden="true">·</span>
      <span>{$t('partnerNotContributing.hero.readTime')}</span>
    </p>

    <!-- Two figures at one table: one bent under a heavy load, one beside an
         empty hand - and between them a scale that has not tipped yet. -->
    <svg class="pn-art" viewBox="0 0 240 140" aria-hidden="true">
      <path class="pn-beam" d="M40 52 H200 M120 52 V118 M92 118 H148" />
      <path class="pn-pan" d="M40 52 l-18 30 h36 Z" />
      <path class="pn-pan" d="M200 52 l-18 30 h36 Z" />
      <rect class="pn-load" x="28" y="62" width="24" height="18" rx="3" />
      <circle class="pn-dot" cx="120" cy="52" r="6" />
    </svg>
  </header>

  <!-- ─── Intro ────────────────────────────────────────────── -->
  <section class="pn-section">
    <p class="pn-lead">{$t('partnerNotContributing.intro.p1')}</p>
    <p>{$t('partnerNotContributing.intro.p2')}</p>
    <p class="pn-beat">{$t('partnerNotContributing.intro.p3')}</p>
  </section>

  <!-- ─── Why it happens ───────────────────────────────────── -->
  <section class="pn-section">
    <p class="pn-kicker">{$t('partnerNotContributing.why.kicker')}</p>
    <h2>{$t('partnerNotContributing.why.title')}</h2>
    <ul class="pn-reasons">
      {#each REASONS as r (r)}
        <li>
          <strong>{$t(`partnerNotContributing.why.${r}.title`)}</strong>
          {$t(`partnerNotContributing.why.${r}.body`)}
        </li>
      {/each}
    </ul>
  </section>

  <!-- ─── Four steps ───────────────────────────────────────── -->
  <section class="pn-section">
    <p class="pn-kicker">{$t('partnerNotContributing.steps.kicker')}</p>
    <h2>{$t('partnerNotContributing.steps.title')}</h2>
    <ol class="pn-methods">
      {#each STEPS as s, i (s)}
        <li class="pn-method">
          <h3><span class="pn-n">{i + 1}</span>{$t(`partnerNotContributing.steps.${s}.title`)}</h3>
          <p>{$t(`partnerNotContributing.steps.${s}.p1`)}</p>
          <p>{$t(`partnerNotContributing.steps.${s}.p2`)}</p>
          {#if s === 's3'}
            <a class="pn-inline" href="/partnership" data-sveltekit-preload-data>
              {$t('partnerNotContributing.close.ctaCalc')} <span aria-hidden="true">{arrow}</span>
            </a>
          {:else if s === 's4'}
            <a class="pn-inline" href="/consensus" data-sveltekit-preload-data>
              {$t('partnerNotContributing.close.ctaConsensus')} <span aria-hidden="true">{arrow}</span>
            </a>
          {:else if s === 's2'}
            <a class="pn-inline" href="/its-yours" data-sveltekit-preload-data>
              {$t('partnerNotContributing.close.ctaMine')} <span aria-hidden="true">{arrow}</span>
            </a>
          {/if}
        </li>
      {/each}
    </ol>
  </section>

  <!-- ─── If it still doesn't work ─────────────────────────── -->
  <section class="pn-section pn-panel">
    <h2>{$t('partnerNotContributing.ending.title')}</h2>
    <p>{$t('partnerNotContributing.ending.p1')}</p>
  </section>

  <!-- ─── FAQ ──────────────────────────────────────────────── -->
  <section class="pn-section">
    <h2>{$t('partnerNotContributing.faq.title')}</h2>
    <div class="pn-faq">
      {#each FAQ as n (n)}
        <details>
          <summary>{$t(`partnerNotContributing.faq.q${n}`)}</summary>
          <p>{$t(`partnerNotContributing.faq.a${n}`)}</p>
        </details>
      {/each}
    </div>
  </section>

  <!-- ─── Share ────────────────────────────────────────────── -->
  <div class="pn-share">
    <p class="pn-share-title">{$t('partnerNotContributing.share.title')}</p>
    <div class="pn-share-row">
      {#if canNativeShare}
        <button type="button" class="pn-chip pn-chip-strong" onclick={nativeShare}>
          {$t('partnerNotContributing.share.native')}
        </button>
      {/if}
      {#each shareLinks as s (s.key)}
        <a class="pn-chip" href={s.href} target="_blank" rel="noopener noreferrer">
          {$t(`partnerNotContributing.share.${s.key}`)}
        </a>
      {/each}
      <button type="button" class="pn-chip" onclick={copyLink} aria-live="polite">
        {copied ? $t('partnerNotContributing.share.copied') : $t('partnerNotContributing.share.copy')}
      </button>
    </div>
  </div>

  <!-- ─── Closing ──────────────────────────────────────────── -->
  <section class="pn-close">
    <h2>{$t('partnerNotContributing.close.title')}</h2>
    <p>{$t('partnerNotContributing.close.p1')}</p>
    <div class="pn-ctas">
      <a class="pn-btn pn-btn-primary" href="/partnership" data-sveltekit-preload-data>
        {$t('partnerNotContributing.close.ctaCalc')}
      </a>
      <a class="pn-btn" href={startHref} data-sveltekit-preload-data>
        {$t('partnerNotContributing.close.ctaStart')}
      </a>
    </div>
    <a class="pn-more" href="/split-profits" data-sveltekit-preload-data>
      {$t('partnerNotContributing.close.ctaMore')} <span aria-hidden="true">{arrow}</span>
    </a>
  </section>
</article>

<style>
  .pn {
    --pn-muted: var(--tm, #94a3b8);
    --pn-card: var(--s1, rgba(255, 255, 255, 0.06));
    --pn-card-2: var(--s2, rgba(255, 255, 255, 0.04));
    --pn-radius: var(--radius-theme, 0.9rem);

    max-width: 46rem;
    margin: 0 auto;
    padding: 2.5rem 1rem 5rem;
    color: var(--text);
    font-size: 1.07rem;
    line-height: 1.9;
  }

  /* ── hero ── */
  .pn-hero {
    text-align: center;
    margin-bottom: 3rem;
  }
  .pn-eyebrow,
  .pn-kicker {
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
  .pn-subtitle {
    margin: 0 auto 1rem;
    max-width: 34rem;
    font-size: clamp(1.1rem, 3.2vw, 1.4rem);
    font-weight: 600;
    line-height: 1.5;
  }
  .pn-byline {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
    margin: 0 0 1.5rem;
    font-size: 0.92rem;
    color: var(--pn-muted);
  }
  .pn-art {
    display: block;
    width: 100%;
    max-width: 15rem;
    height: auto;
    margin: 0 auto;
  }
  .pn-beam {
    fill: none;
    stroke: var(--gold);
    stroke-width: 4;
    stroke-linecap: round;
  }
  .pn-pan {
    fill: none;
    stroke: var(--pn-muted);
    stroke-width: 3;
    stroke-linejoin: round;
  }
  .pn-load {
    fill: var(--barbi-pink);
  }
  .pn-dot {
    fill: var(--gold);
  }

  /* ── text ── */
  .pn-section {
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
  .pn-lead {
    font-size: 1.18rem;
    font-weight: 600;
  }
  .pn-beat {
    margin-top: 0.5rem;
    font-weight: 800;
    color: var(--barbi-pink);
  }

  /* ── methods ── */
  .pn-methods {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 1rem;
  }
  .pn-method {
    padding: 1.25rem 1.25rem 0.5rem;
    border-radius: var(--pn-radius);
    background: var(--pn-card);
    border: 1px solid transparent;
  }
  .pn-n {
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
  .pn-panel {
    padding: 1.5rem 1.25rem 0.75rem;
    border-radius: var(--pn-radius);
    background: var(--pn-card);
  }
  .pn-panel {
    padding: 1.5rem 1.25rem 0.75rem;
    border-radius: var(--pn-radius);
    background: var(--pn-card);
  }
  .pn-reasons {
    margin: 0;
    padding-inline-start: 1.2rem;
  }
  .pn-reasons li {
    margin-bottom: 0.8rem;
  }
  .pn-inline {
    display: inline-block;
    margin: 0 0 1rem;
    color: var(--barbi-pink);
    font-weight: 700;
    text-decoration: none;
  }
  .pn-inline:hover {
    text-decoration: underline;
  }

  /* ── faq ── */
  .pn-faq details {
    margin-bottom: 0.75rem;
    padding: 0.9rem 1.1rem;
    border-radius: var(--pn-radius);
    background: var(--pn-card);
  }
  .pn-faq summary {
    cursor: pointer;
    font-weight: 800;
  }
  .pn-faq details p {
    margin: 0.6rem 0 0;
  }

  /* ── share ── */
  .pn-share {
    margin: 0 0 3rem;
    text-align: center;
  }
  .pn-share-title {
    margin-bottom: 0.75rem;
    font-weight: 800;
  }
  .pn-share-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
  }
  .pn-chip {
    padding: 0.4rem 0.95rem;
    border-radius: 999px;
    border: 1px solid var(--pn-muted);
    background: transparent;
    color: var(--text);
    font-size: 0.92rem;
    text-decoration: none;
    cursor: pointer;
  }
  .pn-chip-strong {
    border-color: var(--barbi-pink);
    background: var(--barbi-pink);
    color: #fff;
  }

  /* ── closing ── */
  .pn-close {
    padding: 2rem 1.25rem;
    border-radius: var(--pn-radius);
    background: var(--pn-card);
    text-align: center;
  }
  .pn-ctas {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.75rem;
    margin: 1.25rem 0 1rem;
  }
  .pn-btn {
    padding: 0.7rem 1.4rem;
    border-radius: 999px;
    border: 2px solid var(--gold);
    color: var(--gold);
    font-weight: 800;
    text-decoration: none;
  }
  .pn-btn-primary {
    background: var(--barbi-pink);
    border-color: var(--barbi-pink);
    color: #fff;
  }
  .pn-btn:hover {
    filter: brightness(1.1);
  }
  .pn-more:hover {
    text-decoration: underline;
  }
  .pn-more {
    color: var(--barbi-pink);
    font-weight: 700;
    text-decoration: none;
  }
</style>
