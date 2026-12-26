<!--
  The plugin store's front: the plugins a rikma can add, what every rikma
  already has, and the way in for whoever wants to write the next one.
  Design: the "חנות התוספים של 1lev1" canvas in Claude Design.
  Public and indexed, like the plugins' own pages.
-->
<script lang="ts">
  import { page } from '$app/state';
  import { locale, t } from '$lib/translations';
  import { storePath } from '$lib/plugins/about';
  import { breadcrumbs, jsonLdBody, listPageLd } from '$lib/seo/jsonLd.js';
  import { SITE, askedLang, canonicalFor, sitePageImage } from '$lib/seo/shareMeta.js';
  import { INCLUDED_PLUGINS, STORE_PLUGINS } from '$lib/plugins/builtin';
  import { doorOfTool } from '$lib/moach/nav';
  import PluginGem from '$lib/components/plugins/PluginGem.svelte';
  import { hueOfDoor } from '$lib/components/plugins/gem';

  let { data } = $props();

  /** The bars beside the first plugin: an example, and said to be one. */
  const SAMPLE = [
    { key: 'a', views: 4200 },
    { key: 'b', views: 2850 },
    { key: 'c', views: 1980 },
    { key: 'd', views: 760 }
  ];
  const STEPS = ['write', 'review', 'run'] as const;
  const host = (url: string) => new URL(url).hostname;

  let lang = $derived(askedLang(page.url));
  let url = $derived(canonicalFor('/plugins', lang));
  let ld = $derived([
    breadcrumbs([
      { name: $t('home.crumb.home'), url: `${SITE}/` },
      { name: $t('store.title'), url }
    ]),
    listPageLd({
      name: $t('store.title'),
      url,
      items: STORE_PLUGINS.map((p) => ({ name: $t(`store.p.${p.key}.title`), url: canonicalFor(storePath(p.key), lang) }))
    })
  ]);
</script>

<svelte:head>
  <title>{$t('store.meta.title')}</title>
  <meta name="description" content={$t('store.meta.description')} />
  <meta property="og:title" content="{$t('store.title')} · 1lev1" />
  <meta property="og:description" content={$t('store.intro')} />
  <meta property="og:image" content={sitePageImage('plugins', $locale)} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  {#each ld as block, i (i)}
    {@html `<script type="application/ld+json">${jsonLdBody(block)}<\/script>`}
  {/each}
</svelte:head>

<div class="min-h-screen bg-surface px-4 pb-32 pt-10 text-start text-surfaceInk sm:px-8 lg:pt-14">
  <div class="mx-auto flex max-w-6xl flex-col gap-10 lg:gap-14">
    <header class="flex max-w-3xl flex-col gap-3">
      <h1 class="text-4xl font-extrabold leading-tight text-goldink sm:text-6xl">{$t('store.title')}</h1>
      <p class="text-lg sm:text-xl">{$t('store.intro')}</p>
    </header>

    <div class="flex flex-col gap-6">
      {#each STORE_PLUGINS as plugin (plugin.key)}
        <article class="grid overflow-hidden rounded-3xl border border-surfaceLine bg-surface2 lg:grid-cols-[1.15fr_1fr]">
          <div class="flex flex-col items-start gap-5 p-6 sm:p-10">
            <div class="flex items-center gap-4 sm:gap-5">
              <span class="sm:hidden"><PluginGem hue={plugin.store?.shelf} glyph={plugin.store?.glyph} size={76} /></span>
              <span class="hidden sm:block"><PluginGem hue={plugin.store?.shelf} glyph={plugin.store?.glyph} size={112} /></span>
              <div>
                <p class="font-bold text-goldink">{$t('store.by', { name: plugin.store?.author })}</p>
                <h2 class="text-3xl font-extrabold leading-tight sm:text-4xl">{$t(`store.p.${plugin.key}.title`)}</h2>
              </div>
            </div>
            <p class="max-w-prose text-lg">{$t(`store.p.${plugin.key}.about`)}</p>
            <div class="flex flex-wrap gap-3">
              <a class="cta gold" href="{storePath(plugin.key)}#add">{$t('store.add')}</a>
              <a class="cta" href={storePath(plugin.key)}>{$t('store.look')}</a>
            </div>
          </div>
          {#if plugin.key === 'promo'}
            <figure class="flex flex-col justify-center gap-4 border-t border-surfaceLine bg-surface p-6 sm:p-10 lg:border-s lg:border-t-0">
              <figcaption class="text-surfaceMuted">{$t('store.sample.caption')}</figcaption>
              {#each SAMPLE as s (s.key)}
                <div>
                  <p>{$t(`store.sample.${s.key}`)}</p>
                  <div class="mt-1 flex items-center gap-3">
                    <span class="h-3 flex-1"><span class="block h-3 rounded-e bg-barbi" style:width="{(s.views / 4200) * 100}%"></span></span>
                    <span class="w-14 font-bold tabular-nums">{s.views.toLocaleString('en')}</span>
                  </div>
                </div>
              {/each}
            </figure>
          {:else}
            <!-- No sample to draw: what it does, in the words of its own page. -->
            <ul class="flex flex-col justify-center gap-4 border-t border-surfaceLine bg-surface p-6 sm:p-10 lg:border-s lg:border-t-0">
              {#each plugin.store?.adds ?? [] as add (add)}
                <li class="flex gap-3">
                  <span class="font-extrabold text-goldink" aria-hidden="true">✓</span>
                  <b>{$t(`store.p.${plugin.key}.adds.${add}.title`)}</b>
                </li>
              {/each}
            </ul>
          {/if}
        </article>
      {/each}
    </div>

    {#if data.outside.length}
      <section class="flex flex-col gap-4">
        <div>
          <h2 class="text-2xl font-extrabold sm:text-3xl">{$t('store.outside.title')}</h2>
          <p class="text-surfaceMuted">{$t('store.outside.text')}</p>
        </div>
        <ul class="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {#each data.outside as p (p.key)}
            <li id={p.key} class="flex scroll-mt-6 items-start gap-4 rounded-xl py-2 target:bg-surface2 target:px-3">
              {#if p.icon}
                <img class="h-11 w-11 flex-none rounded-xl object-cover" src={p.icon} alt="" width="44" height="44" loading="lazy" referrerpolicy="no-referrer" />
              {:else}<PluginGem glyph="puzzle" size={44} />{/if}
              <div class="min-w-0">
                <p class="font-bold" dir="auto">{p.name}</p>
                {#if p.description}<p class="text-surfaceMuted" dir="auto">{p.description}</p>{/if}
                <p class="text-surfaceMuted"><bdi dir="ltr">{host(p.page)}</bdi></p>
                {#if p.source}<a class="font-bold underline underline-offset-4" href={p.source} target="_blank" rel="noopener noreferrer ugc">{$t('store.outside.about')}</a>{/if}
              </div>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    <section class="flex flex-col gap-4">
      <div>
        <h2 class="text-2xl font-extrabold sm:text-3xl">{$t('store.included.title')}</h2>
        <p class="text-surfaceMuted">{$t('store.included.text')}</p>
      </div>
      <ul class="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {#each INCLUDED_PLUGINS as plugin (plugin.key)}
          <li class="flex items-center gap-4 py-2.5">
            <PluginGem hue={hueOfDoor(doorOfTool(plugin.tools[0])?.id)} size={44} />
            <span>
              <b class="block">{$t(`moach.layout.${plugin.tools[0]}`)}</b>
              <span class="text-surfaceMuted">{$t(`moach.nav.desc.${plugin.tools[0]}`)}</span>
            </span>
          </li>
        {/each}
      </ul>
    </section>

    <section class="grid items-center gap-8 rounded-3xl border border-surfaceLine bg-surface2 p-6 sm:p-10 lg:grid-cols-[1fr_1.3fr] lg:gap-12">
      <div class="flex flex-col items-start gap-4">
        <PluginGem glyph="puzzle" size={72} />
        <h2 class="text-2xl font-extrabold sm:text-3xl">{$t('store.builder.title')}</h2>
        <p>{$t('store.builder.text')}</p>
        <a class="cta" href="/plugins/develop">{$t('store.builder.cta')}</a>
      </div>
      <ol class="divide-y divide-surfaceLine">
        {#each STEPS as step, i (step)}
          <li class="flex gap-4 py-4">
            <span class="w-8 flex-none text-3xl font-extrabold leading-none text-goldink">{i + 1}</span>
            <span>
              <b class="block text-lg">{$t(`store.builder.${step}.title`)}</b>
              <span class="text-surfaceMuted">{$t(`store.builder.${step}.text`)}</span>
            </span>
          </li>
        {/each}
      </ol>
    </section>
  </div>
</div>

<style>
  .cta {
    display: inline-flex;
    align-items: center;
    min-height: 2.9rem;
    padding-inline: 1.5rem;
    border-radius: 9999px;
    font-weight: 700;
    box-shadow: inset 0 0 0 1px var(--surface-muted);
    transition:
      transform 0.2s,
      box-shadow 0.2s;
  }
  .cta.gold {
    background: var(--gold);
    color: #1a1408;
    box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.12);
  }
  /* In the business theme `gold` is the near-white side of the pair. */
  :global(.business) .cta.gold {
    background: var(--barbi-pink);
    color: var(--gold);
  }
  .cta:hover {
    transform: translateY(-1px);
  }
  .cta.gold:hover {
    box-shadow: 0 6px 22px rgb(240 192 64 / 0.35);
  }
  .cta:focus-visible {
    outline: 2px solid var(--goldink);
    outline-offset: 2px;
  }
  @media (prefers-reduced-motion: reduce) {
    .cta {
      transition: none;
    }
  }
</style>
