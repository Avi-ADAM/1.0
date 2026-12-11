<!--
  /exhibit — 1💗1 as an interactive installation for an art and makers' fair
  (docs/inprogress/PLAN_EXHIBITION_MODE.md). Full screen, mouse and keyboard, he/en,
  no site header or footer (the root layout steps aside on this route), and a
  sandbox that lives in memory: nothing a visitor does reaches a real member.
  The same story for the site's own visitors is /play.
-->
<script>
  import { t } from '$lib/translations';
  import { ExhibitSandbox } from '$lib/exhibit/sandbox.svelte';
  import ExhibitStory from '$lib/components/exhibit/ExhibitStory.svelte';

  let { data } = $props();

  const sandbox = new ExhibitSandbox();
</script>

<svelte:head>
  <title>{$t('exhibit.meta.title')}</title>
  <meta name="robots" content="noindex, nofollow" />
  <link
    rel="stylesheet"
    href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&display=swap"
  />
</svelte:head>

<ExhibitStory {sandbox} mode="kiosk" pass={data.pass} idleSeconds={data.idleSeconds} fullscreen={data.fullscreen} />
