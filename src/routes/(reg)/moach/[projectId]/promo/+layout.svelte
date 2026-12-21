<!-- The promo tracker's frame: its name, its four screens, and "new item". -->
<script lang="ts">
  import { page } from '$app/state';
  import { t } from '$lib/translations';
  import { isPluginOn } from '$lib/plugins/toolset';
  import { PROMO_KEY } from '$lib/plugins/hosted/promo/plugin';
  import PluginGem from '$lib/components/plugins/PluginGem.svelte';

  let { data, children } = $props();

  let base = $derived(`/moach/${data.projectId}/promo`);
  const TABS = [
    ['overview', ''],
    ['items', '/items'],
    ['prep', '/prep'],
    ['import', '/import']
  ] as const;
  let on = $derived(isPluginOn(data.toolset, PROMO_KEY));
</script>

<section class="promo mx-auto my-4 max-w-6xl rounded-2xl border border-surfaceLine bg-surface p-4 text-start text-surfaceInk sm:p-7">
  <header class="flex flex-wrap items-center justify-between gap-4">
    <div class="flex items-center gap-4">
      <PluginGem hue="reach" glyph="broadcast" size={60} />
      <h1 class="text-2xl font-extrabold sm:text-3xl">{$t('promo.title')}</h1>
    </div>
    {#if on && data.readable}<a class="btn gold" href="{base}/item/new">{$t('promo.newItem')}</a>{/if}
  </header>

  <nav class="mt-5 flex gap-6 overflow-x-auto border-b border-surfaceLine" aria-label={$t('promo.title')}>
    {#each TABS as [key, path] (key)}
      {@const here = page.url.pathname === base + path}
      <a
        class="flex-none border-b-[3px] px-0.5 py-2.5 font-bold {here ? 'border-goldink' : 'border-transparent text-surfaceMuted'}"
        aria-current={here ? 'page' : undefined}
        href={base + path}>{$t(`promo.tab.${key}`)}</a
      >
    {/each}
  </nav>

  <div class="mt-6">
    {#if data.readable}
      {#if !on}<p class="mb-5 rounded-xl bg-surface2 p-3">{$t('promo.readOnly')}</p>{/if}
      {@render children?.()}
    {:else}
      <p class="rounded-xl bg-surface2 p-4" role="alert">{$t('promo.unreadable')}</p>
    {/if}
  </div>
</section>

<style>
  /* The controls every screen of the tracker shares. */
  .promo :global {
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 2.75rem;
      padding-inline: 1.25rem;
      border-radius: 9999px;
      font-family: inherit;
      font-weight: 700;
      box-shadow: inset 0 0 0 1px var(--surface-muted);
      transition: transform 0.2s;
    }
    .btn.gold {
      background: var(--gold);
      color: #1a1408;
      box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.12);
    }
    /* In the business theme `gold` is the near-white side of the pair. */
    .business & .btn.gold {
      background: var(--barbi-pink);
      color: var(--gold);
    }
    .btn:hover:not(:disabled) {
      transform: translateY(-1px);
    }
    .btn:disabled {
      opacity: 0.6;
    }
    h3 {
      font-family: inherit;
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      font-weight: 700;
    }
    .field :is(input, select, textarea) {
      width: 100%;
      min-height: 2.75rem;
      padding: 0.55rem 0.75rem;
      border: 1px solid var(--surface-muted);
      border-radius: 0.6rem;
      background: var(--surface);
      color: var(--surface-ink);
      font-weight: 400;
    }
    :is(.btn, a, input, select, textarea, summary):focus-visible {
      outline: 2px solid var(--goldink);
      outline-offset: 2px;
    }
    .link {
      font-family: inherit;
      font-weight: 700;
      text-decoration: underline;
      text-underline-offset: 4px;
    }
  }
</style>
