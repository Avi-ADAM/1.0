<!-- A store plugin's page: what a rikma gets, how an agent uses it, and "add to a rikma". -->
<script lang="ts">
  import { t } from '$lib/translations';
  import AddToRikma from '$lib/components/plugins/AddToRikma.svelte';
  import CopyLine from '$lib/components/plugins/CopyLine.svelte';
  import PluginGem from '$lib/components/plugins/PluginGem.svelte';

  let { data } = $props();
  let p = $derived(`store.p.${data.key}`);
  const FACTS = ['code', 'data', 'remove'] as const;
</script>

<svelte:head><title>{$t(`${p}.title`)} · {$t('store.title')}</title></svelte:head>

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
          <a class="self-start font-bold text-goldink underline underline-offset-4" href="/me/settings/mcp">{$t('store.agent.connect')}</a>
        </section>
      {/if}
    </div>

    <aside id="add" class="scroll-mt-6 self-start rounded-3xl border border-surfaceLine bg-surface2 p-6 sm:p-7 lg:sticky lg:top-6">
      <h2 class="mb-3 text-2xl font-extrabold">{$t('store.pick.title')}</h2>
      <AddToRikma plugin={data.key} tool={data.tool} rikmas={data.rikmas} />
      <dl class="mt-5 grid gap-3 border-t border-surfaceLine pt-5">
        {#each FACTS as fact (fact)}
          <div>
            <dt class="font-bold">{$t(`store.facts.${fact}.title`)}</dt>
            <dd class="text-surfaceMuted">{$t(`store.facts.${fact}.text`)}</dd>
          </div>
        {/each}
      </dl>
    </aside>
  </div>
</div>
