<!--
  A site outside 1lev1 asks whether its visitor is a member of the rikma. The
  member sees where they go and what is passed on, and presses once.
  A plain form: the answer is a redirect to another site.
-->
<script lang="ts">
  import { t } from '$lib/translations';

  let { data } = $props();
</script>

<svelte:head>
  <title>{$t('store.siteLogin.title', { host: data.host ?? '' })}</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<main class="flex min-h-screen items-center justify-center bg-surface px-4 py-12 text-start text-surfaceInk">
  <div class="flex w-full max-w-md flex-col gap-5 rounded-2xl p-6 ring-1 ring-inset ring-surfaceMuted/40">
    {#if data.problem}
      <h1 class="text-2xl font-extrabold">{$t('store.siteLogin.problem.title')}</h1>
      <p role="alert">{$t(`store.siteLogin.problem.${data.problem}`, { host: data.host ?? '', rikma: data.rikma ?? '' })}</p>
      <a class="self-start font-bold underline underline-offset-4" href="/">{$t('store.siteLogin.home')}</a>
    {:else}
      <h1 class="text-2xl font-extrabold text-goldink">{$t('store.siteLogin.title', { host: data.host ?? '' })}</h1>
      <p>{$t('store.siteLogin.ask', { site: data.site ?? '', rikma: data.rikma ?? '' })}</p>
      <p class="text-surfaceMuted">{$t('store.siteLogin.passed')}</p>
      <form method="POST">
        <button
          type="submit"
          class="min-h-[2.75rem] w-full rounded-full bg-gold px-6 py-3 font-bold text-[#1a1408] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-goldink [.business_&]:bg-barbi [.business_&]:text-gold"
        >
          {$t('store.siteLogin.go', { host: data.host ?? '' })}
        </button>
      </form>
      <a class="self-center text-surfaceMuted underline underline-offset-4" href="/">{$t('store.siteLogin.cancel')}</a>
    {/if}
  </div>
</main>
