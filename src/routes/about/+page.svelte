<!--
  /about - what 1lev1 is in two sentences, and the pages that say the rest.

  Until 2026-12-27 this address held the text on the agreement on peace and
  security, from the days when the site was mostly that agreement (it has its
  own site now, linked last). It stays a short door on purpose: a thing that has
  a page of its own is linked here, not told again.
-->
<script>
  import { t } from '$lib/translations';

  const LINKS = [
    { key: 'how', href: '/structure' },
    { key: 'why', href: '/why' },
    { key: 'split', href: '/partnership' },
    // The site's own rikma.
    { key: 'team', href: '/project/1' },
    { key: 'faq', href: '/faq' },
    { key: 'treaty', href: 'https://agreement.1lev1.com', away: true }
  ];
</script>

<svelte:head>
  <title>{$t('about.meta.title')}</title>
  <meta name="description" content={$t('about.meta.description')} />
</svelte:head>

<article class="ab">
  <h1>{$t('about.title')}</h1>
  <p class="ab-lede">{$t('about.p1')}</p>
  <p>{$t('about.p2')}</p>

  <h2>{$t('about.linksTitle')}</h2>
  <ul class="ab-links">
    {#each LINKS as l (l.key)}
      <li>
        <a href={l.href} target={l.away ? '_blank' : undefined} rel={l.away ? 'noopener' : undefined}>
          <strong>{$t(`about.links.${l.key}.title`)}</strong>
          <span>{$t(`about.links.${l.key}.text`)}</span>
        </a>
      </li>
    {/each}
  </ul>

  <p class="ab-contact">{$t('about.contact', { email: 'baruch@1lev1.com' })}</p>
</article>

<style>
  .ab {
    max-width: 52rem;
    margin: 0 auto;
    padding: 3rem 1.25rem 5rem;
    color: var(--text);
    font-size: 1.07rem;
    line-height: 1.8;
  }

  h1 {
    margin: 0 0 0.75rem;
    font-size: clamp(2rem, 7vw, 3rem);
    font-weight: 800;
    line-height: 1.2;
    color: var(--gold);
  }

  h2 {
    margin: 2.5rem 0 1rem;
    font-size: clamp(1.3rem, 4vw, 1.6rem);
    font-weight: 800;
    line-height: 1.35;
    color: var(--gold);
  }

  p {
    margin: 0 0 0.75rem;
  }

  .ab-lede {
    font-size: 1.2rem;
    font-weight: 600;
  }

  .ab-links {
    display: grid;
    gap: 0.9rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .ab-links a {
    display: grid;
    gap: 0.2rem;
    height: 100%;
    align-content: start;
    padding: 1rem 1.15rem;
    border: 1px solid color-mix(in srgb, var(--gold) 45%, transparent);
    border-radius: var(--radius-theme, 0.75rem);
    background: var(--s1, rgba(255, 255, 255, 0.06));
    color: var(--text);
    line-height: 1.6;
    text-decoration: none;
  }

  .ab-links a:hover,
  .ab-links a:focus-visible {
    border-color: var(--gold);
  }

  .ab-links strong {
    font-size: 1.1rem;
    color: var(--gold);
  }

  .ab-contact {
    margin-top: 2.5rem;
  }

  @media (min-width: 640px) {
    .ab-links {
      grid-template-columns: 1fr 1fr;
    }
  }
</style>
