<!--
  /terms - the terms of service, in every language of the site.

  Each section is a title and its paragraphs in the `terms` namespace. A change
  of what the terms say changes every locale, `terms.hero.updated` in all of
  them, and the page's `lastmod` in sitemap.xml/+server.js.
-->
<script>
  import { t } from '$lib/translations';

  let { data } = $props();

  // Shown once content reports are open (PLAN_REPORTS stage 3), the AI's look at them while it is on, and its look at
  // what was just published (PLAN_PUBLISH_SCAN) while that is on.
  const reports = $derived(
    data.contentReports ? ['p2', ...(data.contentReview ? ['p3'] : []), ...(data.publishScan ? ['p4'] : [])] : []
  );

  const SECTIONS = $derived([
    { id: 'service', body: ['p1'] },
    { id: 'account', body: ['p1'] },
    { id: 'partners', body: ['p1'] },
    { id: 'agents', body: ['p1'] },
    { id: 'use', body: ['p1', ...reports] },
    { id: 'changes', body: ['p1'] }
  ]);
</script>

<svelte:head>
  <title>{$t('terms.meta.title')}</title>
  <meta name="description" content={$t('terms.meta.description')} />
  <meta property="og:title" content={$t('terms.meta.title')} />
  <meta property="og:description" content={$t('terms.meta.description')} />
</svelte:head>

<article class="terms-wrap">
  <header>
    <p class="eyebrow">{$t('terms.hero.eyebrow')}</p>
    <h1>{$t('terms.hero.title')}</h1>
    <p class="updated">{$t('terms.hero.updated')}</p>
  </header>

  {#each SECTIONS as s, i (s.id)}
    <section id={s.id} aria-labelledby={`terms-${s.id}`}>
      <h2 id={`terms-${s.id}`}>{i + 1}. {$t(`terms.${s.id}.title`)}</h2>
      {#each s.body as p (p)}
        <p>{$t(`terms.${s.id}.${p}`)}</p>
      {/each}
    </section>
  {/each}

  <section id="contact" aria-labelledby="terms-contact">
    <h2 id="terms-contact">{SECTIONS.length + 1}. {$t('terms.contact.title')}</h2>
    <p>
      {$t('terms.contact.emailBefore')}<a href="mailto:notifications@1lev1.com" dir="ltr">notifications@1lev1.com</a
      >{$t('terms.contact.emailAfter')}
    </p>
    <p>
      {$t('terms.contact.privacyBefore')}<a href="/privacy">{$t('terms.contact.privacy')}</a
      >{$t('terms.contact.privacyAfter')}
    </p>
  </section>
</article>

<style>
  .terms-wrap {
    max-width: 46rem;
    margin: 0 auto;
    padding: 3rem 1.25rem 5rem;
    color: var(--text);
    font-size: 1.02rem;
    line-height: 1.8;
  }

  header {
    margin-bottom: 2.5rem;
  }

  .eyebrow {
    margin: 0 0 0.5rem;
    color: var(--barbi-pink);
    font-size: 0.85rem;
    font-weight: 700;
    letter-spacing: 0.08em;
  }

  h1,
  h2 {
    color: var(--gold);
    font-weight: 800;
  }

  h1 {
    margin: 0 0 0.5rem;
    font-size: clamp(1.7rem, 5vw, 2.4rem);
    line-height: 1.25;
  }

  h2 {
    margin: 0 0 0.75rem;
    font-size: clamp(1.2rem, 3vw, 1.45rem);
    line-height: 1.35;
  }

  .updated {
    margin: 0;
    color: var(--tm, #94a3b8);
    font-size: 0.9rem;
  }

  section {
    margin-bottom: 2.25rem;
  }

  p {
    margin: 0;
  }

  section p + p {
    margin-top: 0.9rem;
  }

  a {
    color: var(--gold);
    text-decoration: underline;
  }
</style>
