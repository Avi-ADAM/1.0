<!--
  /play — "play it and see what would happen if you were part of 1💗1".

  The fair's story (/exhibit, docs/inprogress/PLAN_EXHIBITION_MODE.md §10) as
  a public page the site sends people to, like its landing pages and videos:
  phone first, a computer as well. The same five steps on the same in-memory
  sandbox, so nothing a visitor does reaches a real member — until the last
  screen, where the rikma they built becomes a draft attached to their signup.
-->
<script>
  import { t } from '$lib/translations';
  import { ExhibitSandbox } from '$lib/exhibit/sandbox.svelte';
  import ExhibitStory from '$lib/components/exhibit/ExhibitStory.svelte';

  const sandbox = new ExhibitSandbox();
</script>

<svelte:head>
  <title>{$t('exhibit.play.metaTitle')}</title>
  <meta name="description" content={$t('exhibit.play.metaDescription')} />
  <meta property="og:title" content={$t('exhibit.play.metaTitle')} />
  <meta property="og:description" content={$t('exhibit.play.metaDescription')} />
  <link
    rel="stylesheet"
    href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&display=swap"
  />
</svelte:head>

<ExhibitStory {sandbox} mode="play" />
