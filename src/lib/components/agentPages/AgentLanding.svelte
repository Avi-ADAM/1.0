<!--
  The shell of the two pages about people's own AI agents
  (docs/inprogress/PLAN_CONCIERGE_AGENT_DISCOVERY.md A8): /ask-your-agent for
  whoever needs something, /get-found-by-ai for whoever provides it.

  Same order on both, because both are read by a person and by an agent
  answering that person: a direct answer first, then the one thing to do, then
  what fits and what does not. Everything is plain text in the served HTML.
-->
<script>
  import { t } from '$lib/translations';
  import { breadcrumbs, faqPage, jsonLdBody } from '$lib/seo/jsonLd.js';

  /**
   * @type {{
   *   kind: 'ask' | 'found',
   *   path: string,
   *   other: string,
   *   action: import('svelte').Snippet,
   *   extra?: import('svelte').Snippet
   * }}
   */
  let { kind, path, other, action, extra } = $props();

  const STEPS = [1, 2, 3];
  const FIT = [1, 2, 3, 4];
  const NOT = [1, 2, 3];
  const FAQ = [1, 2, 3, 4];

  /** @param {string} key */
  const tx = (key) => $t(`agentPages.${kind}.${key}`);

  const ld = $derived([
    breadcrumbs([
      { name: $t('home.crumb.home'), url: 'https://www.1lev1.com/' },
      { name: tx('title'), url: `https://www.1lev1.com${path}` }
    ]),
    faqPage(FAQ.map((i) => ({ question: tx(`q${i}`), answer: tx(`a${i}`) })))
  ]);
</script>

<svelte:head>
  <title>{tx('title')}</title>
  <meta name="description" content={tx('desc')} />
  <meta property="og:title" content={tx('title')} />
  <meta property="og:description" content={tx('desc')} />
  <meta property="og:type" content="website" />
  {#each ld as block, i (i)}
    {@html `<script type="application/ld+json">${jsonLdBody(block)}<\/script>`}
  {/each}
</svelte:head>

<main class="ap">
  <section class="ap-hero">
    <p class="ap-kicker">{tx('kicker')}</p>
    <h1>{tx('h1')}</h1>
    <p class="ap-lead">{tx('lead')}</p>
    <div class="ap-action">{@render action()}</div>
    <p class="ap-note">{tx('note')}</p>
  </section>

  <section class="ap-sec">
    <h2>{$t('agentPages.how')}</h2>
    <ol class="ap-steps">
      {#each STEPS as i (i)}
        <li>
          <h3>{tx(`s${i}t`)}</h3>
          <p>{tx(`s${i}d`)}</p>
        </li>
      {/each}
    </ol>
  </section>

  <section class="ap-sec ap-two">
    <div>
      <h2>{tx('fitTitle')}</h2>
      <ul class="ap-yes">
        {#each FIT as i (i)}<li>{tx(`fit${i}`)}</li>{/each}
      </ul>
    </div>
    <div>
      <h2>{tx('notTitle')}</h2>
      <ul class="ap-not">
        {#each NOT as i (i)}<li>{tx(`not${i}`)}</li>{/each}
      </ul>
    </div>
  </section>

  <section class="ap-sec">
    <h2>{$t('agentPages.faq')}</h2>
    {#each FAQ as i (i)}
      <details>
        <summary>{tx(`q${i}`)}</summary>
        <p>{tx(`a${i}`)}</p>
      </details>
    {/each}
  </section>

  {#if extra}<section class="ap-sec">{@render extra()}</section>{/if}

  <p class="ap-other"><a href={other}>{tx('other')}</a></p>
</main>

<style>
  .ap {
    --ivory: #fbf7ef;
    --paper: #fffdf8;
    --ink: #1f1620;
    --ink-soft: #5b4d57;
    --gold: #8a6519;
    --rose: #b3124f;
    --line: rgba(176, 134, 43, 0.32);
    min-height: 100vh;
    padding: clamp(2.5rem, 7vw, 5rem) 1rem 6rem;
    background: var(--ivory);
    color: var(--ink);
    font-family: 'Assistant', 'Rubik', system-ui, sans-serif;
    line-height: 1.65;
  }
  .ap > * {
    max-width: 46rem;
    margin-inline: auto;
  }
  .ap h1,
  .ap h2,
  .ap h3 {
    margin: 0;
    /* A global tiptap rule paints h1-h3 with an inherited background. */
    background: none;
    line-height: 1.2;
  }
  .ap p {
    margin: 0;
  }
  .ap-kicker {
    font-weight: 700;
    color: var(--gold);
  }
  .ap-hero h1 {
    margin-top: 0.6rem;
    font-size: clamp(2rem, 5.5vw, 3.2rem);
    font-weight: 700;
    text-wrap: balance;
  }
  .ap-hero .ap-lead {
    margin-top: 1.1rem;
    font-size: clamp(1.08rem, 1.8vw, 1.22rem);
    color: var(--ink-soft);
  }
  .ap-action {
    margin-top: 1.75rem;
    padding: clamp(1rem, 3vw, 1.5rem);
    border: 1px solid var(--line);
    border-radius: 18px;
    background: var(--paper);
  }
  .ap-hero .ap-note {
    margin-top: 0.9rem;
    font-size: 0.95rem;
    color: var(--ink-soft);
  }
  .ap-sec {
    margin-top: clamp(2.5rem, 6vw, 4rem);
  }
  .ap-sec h2 {
    font-size: 1.5rem;
    font-weight: 700;
  }
  .ap-steps {
    margin: 1.1rem 0 0;
    padding: 0;
    list-style: none;
    counter-reset: step;
    display: grid;
    gap: 1.25rem;
  }
  .ap-steps li {
    counter-increment: step;
    position: relative;
    padding-inline-start: 3rem;
  }
  .ap-steps li::before {
    content: counter(step);
    position: absolute;
    inset-inline-start: 0;
    top: 0;
    width: 2rem;
    height: 2rem;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--ink);
    color: var(--paper);
    font-weight: 700;
  }
  .ap-steps h3 {
    font-size: 1.1rem;
    font-weight: 700;
    line-height: 2rem;
  }
  .ap-steps p,
  .ap details p {
    color: var(--ink-soft);
  }
  .ap-two {
    display: grid;
    gap: 2rem;
  }
  @media (min-width: 640px) {
    .ap-two {
      grid-template-columns: 1fr 1fr;
    }
  }
  .ap-two ul {
    margin: 0.9rem 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.55rem;
  }
  .ap-two li {
    display: flex;
    gap: 0.6rem;
  }
  .ap-yes li::before {
    content: '✓';
    color: #2f6b52;
    font-weight: 700;
  }
  .ap-not li::before {
    content: '–';
    color: var(--ink-soft);
    font-weight: 700;
  }
  .ap details {
    border-bottom: 1px solid var(--line);
  }
  .ap summary {
    min-height: 44px;
    padding: 0.7rem 0;
    font-weight: 600;
    cursor: pointer;
  }
  .ap details p {
    padding-bottom: 1rem;
  }
  .ap-other {
    margin-top: 3rem !important;
    font-weight: 600;
  }

  /* The form pieces both pages put in the action box. */
  .ap :global(a) {
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: var(--rose);
    text-underline-offset: 4px;
  }
  .ap :global(.ap-label) {
    display: block;
    font-weight: 700;
  }
  .ap :global(.ap-field) {
    display: block;
    width: 100%;
    margin-top: 0.5rem;
    padding: 0.8rem 0.9rem;
    border: 1px solid #9a8a72;
    border-radius: 12px;
    background: #fff;
    color: var(--ink);
    font: inherit;
  }
  .ap :global(.ap-field::placeholder) {
    color: #766a72;
  }
  .ap :global(.ap-row) {
    margin-top: 0.9rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.9rem 1.4rem;
  }
  .ap :global(.ap-btn) {
    min-height: 46px;
    padding: 0.7rem 1.6rem;
    border: 0;
    border-radius: 999px;
    background: var(--ink);
    color: var(--paper);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
  .ap :global(.ap-btn:hover) {
    background: #3a2a3c;
  }
  .ap :global(:is(a, button, summary, input, textarea):focus-visible) {
    outline: 2px solid var(--rose);
    outline-offset: 3px;
  }
  .ap :global(.ap-pre) {
    margin: 0.9rem 0;
    padding: 0.9rem 1rem;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--paper);
    font-size: 0.95rem;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .ap :global(.ap-code) {
    font-family: ui-monospace, Consolas, monospace;
    font-size: 0.85rem;
  }
</style>
