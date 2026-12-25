<!--
  /support - how to get help.

  Linked from the guest menu and the MCP page, and given as the support link
  when the MCP connector is listed in an AI assistant's app directory (the
  ChatGPT app directory asks for one). Kept short and factual: the site bot
  (the floating Bot in the root layout, full-page at /chat), the team's email
  address, what to send when an AI assistant connection fails, and the policies.
  The address itself lives in `support.email.address`, so it changes in one
  place per locale.
-->
<script>
  import { t } from '$lib/translations';
  import { openReport } from '$lib/report/state.svelte';
</script>

<svelte:head>
  <title>{$t('support.meta.title')}</title>
  <meta name="description" content={$t('support.meta.description')} />
  <meta property="og:title" content={$t('support.meta.title')} />
  <meta property="og:description" content={$t('support.meta.description')} />
</svelte:head>

<article class="sp-wrap">
  <header class="sp-hero">
    <p class="sp-eyebrow">{$t('support.hero.eyebrow')}</p>
    <h1>{$t('support.hero.title')}</h1>
    <p class="sp-lede">{$t('support.hero.lede')}</p>
  </header>

  <section id="report" aria-labelledby="sp-report">
    <h2 id="sp-report">{$t('report.bot.bug')}</h2>
    <p>{$t('report.dialog.whatLabel')}</p>
    <p><button type="button" class="sp-cta" onclick={() => openReport('bug')}>{$t('report.open')}</button></p>
  </section>

  <section id="bot" aria-labelledby="sp-bot">
    <h2 id="sp-bot">{$t('support.bot.title')}</h2>
    <p>{$t('support.bot.p1')}</p>
    <p><a href="/chat" class="sp-cta">{$t('support.bot.link')}</a></p>
  </section>

  <section id="email" aria-labelledby="sp-email">
    <h2 id="sp-email">{$t('support.email.title')}</h2>
    <p>
      {$t('support.email.p1')}
      <a href="mailto:{$t('support.email.address')}" dir="ltr">{$t('support.email.address')}</a>
    </p>
    <p>{$t('support.email.p2')}</p>
  </section>

  <section id="agents" aria-labelledby="sp-agents">
    <h2 id="sp-agents">{$t('support.agents.title')}</h2>
    <p>{$t('support.agents.p1')}</p>
    <ul>
      <li><a href="/mcp">{$t('support.agents.guide')}</a></li>
      <li><a href="/me/settings/mcp">{$t('support.agents.settings')}</a></li>
    </ul>
  </section>

  <section id="policies" aria-labelledby="sp-policies">
    <h2 id="sp-policies">{$t('support.policies.title')}</h2>
    <ul>
      <li><a href="/terms">{$t('support.policies.terms')}</a></li>
      <li><a href="/privacy">{$t('support.policies.privacy')}</a></li>
    </ul>
  </section>
</article>

<style>
  .sp-wrap {
    max-width: 46rem;
    margin: 0 auto;
    padding: 3rem 1.25rem 5rem;
    color: var(--text);
    font-size: 1.02rem;
    line-height: 1.8;
  }

  .sp-hero {
    margin-bottom: 2.5rem;
  }

  .sp-eyebrow {
    margin: 0 0 0.5rem;
    font-size: 0.85rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--barbi-pink);
  }

  h1 {
    margin: 0 0 1.25rem;
    font-size: clamp(1.7rem, 5vw, 2.4rem);
    font-weight: 800;
    line-height: 1.25;
    color: var(--gold);
  }

  .sp-lede {
    margin: 0;
    font-size: 1.12rem;
  }

  h2 {
    margin: 0 0 0.75rem;
    font-size: clamp(1.2rem, 3vw, 1.45rem);
    font-weight: 800;
    line-height: 1.35;
    color: var(--gold);
  }

  section {
    margin-bottom: 2.25rem;
  }

  p {
    margin: 0 0 0.9rem;
  }

  ul {
    margin: 0 0 0.9rem;
    padding-inline-start: 1.25rem;
    list-style: disc;
  }

  li {
    margin-bottom: 0.5rem;
  }

  a {
    color: var(--gold);
    text-decoration: underline;
  }

  .sp-cta {
    color: var(--gold);
    cursor: pointer;
    display: inline-block;
    padding: 0.4rem 1.1rem;
    border: 1px solid var(--gold);
    border-radius: var(--radius-theme, 0.75rem);
    font-weight: 700;
    text-decoration: none;
  }
</style>
