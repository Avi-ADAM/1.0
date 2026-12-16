<!--
  A tool of the rikma's own (PLAN_PLUGINS): a page on somebody else's server,
  in a frame that is sealed on purpose. Without `allow-same-origin` it has an
  origin of its own: no cookies, no storage, no way to our pages. It is handed
  nothing about the rikma either — not even the address it is shown at.
-->
<script lang="ts">
  import { page } from '$app/state';
  import { t } from '$lib/translations';
  import { customTool } from '$lib/plugins/toolset';

  let { data } = $props();
  let tool = $derived(customTool(data.toolset, `x/${page.params.key}`));
</script>

{#if tool}
  <section class="text-start">
    <header class="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <div class="min-w-0">
        <h2 class="text-xl font-extrabold text-gold" dir="auto">{tool.name}</h2>
        {#if tool.description}<p class="text-sm text-slate-300" dir="auto">{tool.description}</p>{/if}
      </div>
      <p class="text-sm text-slate-300">
        {$t('moach.tools.frame.outside')} <bdi dir="ltr">{new URL(tool.page).hostname}</bdi> ·
        <a class="font-bold underline" href={tool.page} target="_blank" rel="noopener noreferrer"
          >{$t('moach.tools.frame.newTab')}</a
        >
      </p>
    </header>
    {#key tool.page}
      <iframe
        title={tool.name}
        src={tool.page}
        class="h-[75vh] w-full rounded-2xl border border-surfaceLine bg-white"
        sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
        referrerpolicy="no-referrer"
      ></iframe>
    {/key}
    <p class="mt-2 text-sm text-slate-300">{$t('moach.tools.frame.blank')}</p>
  </section>
{:else}
  <p class="py-10 text-slate-300">
    {$t('moach.tools.frame.missing')}
    <a class="font-bold underline" href="/moach/{data.projectId}/tools">{$t('moach.layout.tools')}</a>
  </p>
{/if}
