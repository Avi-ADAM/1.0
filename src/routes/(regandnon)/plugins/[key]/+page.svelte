<!--
  A store plugin's page: what a rikma gets, how an agent uses it, and "add to a
  rikma". Public and indexed: the vote on adding it links here, and so does
  whoever shares it. Its head, sitemap entry and share card need only the words
  in `store.p.<key>` (docs/HOWTO_ADD_PLUGIN.md §6).
-->
<script lang="ts">
  import { page } from '$app/state';
  import { locale, t } from '$lib/translations';
  import { registerHref } from '$lib/nav/registerHref.js';
  import { storePath } from '$lib/plugins/about';
  import { breadcrumbs, jsonLdBody, pluginLd } from '$lib/seo/jsonLd.js';
  import { SITE, askedLang, canonicalFor, ogImageFor } from '$lib/seo/shareMeta.js';
  import AddToRikma from '$lib/components/plugins/AddToRikma.svelte';
  import CopyLine from '$lib/components/plugins/CopyLine.svelte';
  import PluginGem from '$lib/components/plugins/PluginGem.svelte';

  let { data } = $props();
  let p = $derived(`store.p.${data.key}`);
  const FACTS = ['place', 'code', 'data', 'remove'] as const;

  let path = $derived(storePath(data.key));
  let lang = $derived(askedLang(page.url));
  let url = $derived(canonicalFor(path, lang));
  let image = $derived(ogImageFor('plugin', data.key, $locale));
  let ld = $derived([
    breadcrumbs([
      { name: $t('home.crumb.home'), url: `${SITE}/` },
      { name: $t('store.title'), url: canonicalFor('/plugins', lang) },
      { name: $t(`${p}.title`), url }
    ]),
    pluginLd({
      name: $t(`${p}.title`),
      description: $t(`${p}.about`),
      url,
      image,
      lang: $locale,
      author: data.listing.author,
      features: data.listing.adds.map((add) => $t(`${p}.adds.${add}.title`))
    })
  ]);
</script>

<svelte:head>
  <title>{$t(`${p}.meta.title`)}</title>
  <meta name="description" content={$t(`${p}.meta.description`)} />
  <meta property="og:title" content="{$t(`${p}.title`)} · {$t('store.title')}" />
  <meta property="og:description" content={$t(`${p}.about`)} />
  <meta property="og:image" content={image} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content={$t(`${p}.title`)} />
  {#each ld as block, i (i)}
    {@html `<script type="application/ld+json">${jsonLdBody(block)}<\/script>`}
  {/each}
</svelte:head>

<div class="min-h-screen bg-surface px-4 pb-32 pt-8 text-start text-surfaceInk sm:px-8 lg:pt-12">
  <div class="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
    <div class="flex flex-col gap-9">
      <a class="self-start font-bold text-surfaceMuted underline underline-offset-4" href="/plugins">{$t('store.back')}</a>
      <header class="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
        <PluginGem hue={data.listing.shelf} glyph={data.listing.glyph} size={128} />
        <div>
          <h1 class="text-4xl font-extrabold leading-tight text-goldink sm:text-5xl">{$t(`${p}.title`)}</h1>
          <p class="mt-2 text-lg">{$t(`${p}.tagline`)}</p>
          <p class="mt-1 text-surfaceMuted">{$t('store.by', { name: data.listing.author })}</p>
        </div>
      </header>
      <!-- On a phone "add" is far below: one press to it from the top. -->
      <a class="inline-flex min-h-[2.9rem] items-center self-start rounded-full bg-gold px-6 font-bold text-slate-900 [.business_&]:bg-barbi [.business_&]:text-gold ring-1 ring-inset ring-black/10 lg:hidden" href="#add"
        >{$t('store.add')}</a
      >

      <section>
        <h2 class="mb-4 text-2xl font-extrabold">{$t('store.gets')}</h2>
        <dl class="grid gap-x-9 gap-y-6 sm:grid-cols-2">
          {#each data.listing.adds as add (add)}
            <div class="border-t border-surfaceMuted/40 pt-3">
              <dt class="text-lg font-bold">{$t(`${p}.adds.${add}.title`)}</dt>
              <dd class="mt-1 text-surfaceMuted">{$t(`${p}.adds.${add}.text`)}</dd>
            </div>
          {/each}
        </dl>
      </section>

      {#if data.agentTools}
        <section class="flex flex-col gap-3 rounded-3xl border border-surfaceLine bg-surface2 p-6 sm:p-8">
          <h2 class="text-2xl font-extrabold">{$t('store.agent.title')}</h2>
          <CopyLine text={$t(`${p}.ask`)} />
          <p class="text-surfaceMuted">{$t(`${p}.agentNote`)}</p>
          <a class="self-start font-bold text-goldink underline underline-offset-4" href={data.uid ? '/me/settings/mcp' : '/mcp'}>{$t('store.agent.connect')}</a>
        </section>
      {/if}
    </div>

    <aside id="add" class="scroll-mt-6 self-start rounded-3xl border border-surfaceLine bg-surface2 p-6 sm:p-7 lg:sticky lg:top-6">
      <h2 class="mb-3 text-2xl font-extrabold">{$t('store.pick.title')}</h2>
      {#if data.uid}
        <AddToRikma plugin={data.key} tool={data.tool} rikmas={data.rikmas} />
      {:else}
        <p>{$t('store.guest.text')}</p>
        <div class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <a
            class="inline-flex min-h-[2.9rem] items-center rounded-full bg-gold px-6 font-bold text-slate-900 ring-1 ring-inset ring-black/10 [.business_&]:bg-barbi [.business_&]:text-gold"
            href={registerHref($locale, path)}>{$t('store.guest.join')}</a
          >
          <a class="font-bold text-goldink underline underline-offset-4" href="/login?from={path}">{$t('store.guest.login')}</a>
        </div>
      {/if}
      <dl class="mt-5 grid gap-3 border-t border-surfaceLine pt-5">
        {#each FACTS as fact (fact)}
          <div>
            <dt class="font-bold">{$t(`store.facts.${fact}.title`)}</dt>
            <dd class="text-surfaceMuted">{$t(`store.facts.${fact}.text`, { door: $t(`moach.nav.door.${data.listing.door ?? 'plugins'}`) })}</dd>
          </div>
        {/each}
      </dl>
    </aside>
  </div>
</div>
