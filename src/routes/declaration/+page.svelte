<script>
  import '$lib/styles/onboard.css';
  import { onMount } from 'svelte';
  import { enhance } from '$app/forms';
  import DeclarationScroll from '$lib/components/declaration/DeclarationScroll.svelte';
  import LangSwitch from '$lib/components/onboard/LangSwitch.svelte';
  import { t } from '$lib/translations';
  import { track } from '$lib/analytics/track.js';
  import { DECLARATION_VERSION } from '$lib/declaration/version.js';

  /** @type {{ data: { name: string, from: string, worldwide: import('$lib/server/worldwide.js').Worldwide } }} */
  let { data } = $props();

  /** Naming an action replaces the page's query, so the way back is named again. */
  let from = $derived(encodeURIComponent(data.from));

  let loading = $state(false);
  onMount(() => track('declaration_member', { step: 'view' }));

  /** @param {'confirm' | 'later'} step */
  const sending = (step) => () => {
    loading = true;
    track('declaration_member', { step });
    return async (/** @type {{ result: import('$app/forms').ActionResult, update: () => Promise<void> }} */ { result, update }) => {
      // This tab was opened before the wording changed: show today's.
      if (result.type === 'success') return location.reload();
      await update();
      loading = false;
    };
  };
</script>

<svelte:head>
  <title>{$t('declaration.pageTitle')}</title>
  <meta name="robots" content="noindex" />
  <!-- What the button agrees to follows the checkbox; without scripts it cannot. -->
  <noscript><style>.needs-js { display: none !important; }</style></noscript>
</svelte:head>

<div class="onboard-root">
  <div class="screen">
    <div class="lang" dir="ltr"><LangSwitch /></div>
    <div class="why">
      <strong>{$t('declaration.memberTitle')}</strong>
      <p>{$t('declaration.memberIntro')}</p>
    </div>

    <DeclarationScroll name={data.name} worldwide={data.worldwide} form="declaration-form" member>
      <form id="declaration-form" method="POST" action="?/confirm&from={from}" use:enhance={sending('confirm')}>
        <input type="hidden" name="version" value={DECLARATION_VERSION} />
        <button type="submit" class="declaration-confirm" disabled={loading}>{$t('declaration.confirm')}</button>
      </form>
    </DeclarationScroll>

    <form method="POST" action="?/later&from={from}" use:enhance={sending('later')}>
      <button type="submit" class="declaration-aside" disabled={loading}>{$t('declaration.later')}</button>
    </form>
  </div>
</div>

<style>
  .lang {
    position: relative;
    z-index: 5;
  }
  .why {
    position: relative;
    z-index: 4;
    width: min(100%, 560px);
    text-align: center;
    font-size: 16px;
    line-height: 1.55;
    color: #4a3408;
  }
  .why strong {
    font-size: 18px;
  }
  .why p {
    margin: 4px 0 0;
  }
</style>
