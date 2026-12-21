<!--
  A tool of the rikma's own (PLAN_PLUGINS): a page on somebody else's server,
  in a sandboxed frame. `customPageUrl` never lets one of our own hosts in, so
  `allow-same-origin` gives the page its own origin (never ours): it gets no
  cookies of ours and cannot reach our pages, but it can keep its own storage
  and be addressed by origin.

  It is handed one thing: a short signed token (frameToken.ts) that names the
  rikma, the member and the tool, meant for this page's origin alone. It is
  posted to that origin only, when the frame loads and whenever the page asks
  for it with `{ type: '1lev1:token?' }`. The page checks it against
  /.well-known/1lev1-plugin-keys.json.
-->
<script lang="ts">
  import { page } from '$app/state';
  import { invalidate } from '$app/navigation';
  import { t } from '$lib/translations';
  import { customTool } from '$lib/plugins/toolset';

  let { data } = $props();
  let tool = $derived(customTool(data.toolset, `x/${page.params.key}`));
  let frameEl: HTMLIFrameElement | undefined = $state();

  function postToken() {
    const f = data.frame;
    if (!f || !frameEl?.contentWindow) return;
    frameEl.contentWindow.postMessage({ type: '1lev1:token', token: f.token, exp: f.exp }, f.origin);
  }

  // A fresh token a minute before this one runs out, handed on at once.
  $effect(() => {
    const f = data.frame;
    if (!f) return;
    const ms = Math.max(30_000, f.exp * 1000 - Date.now() - 60_000);
    const timer = setTimeout(() => invalidate('plugin:frame-token'), ms);
    postToken();
    return () => clearTimeout(timer);
  });

  $effect(() => {
    const onMessage = (e: MessageEvent) => {
      const f = data.frame;
      if (!f || e.source !== frameEl?.contentWindow || e.origin !== f.origin) return;
      if (e.data?.type === '1lev1:token?') postToken();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  });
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
        bind:this={frameEl}
        onload={postToken}
        title={tool.name}
        src={tool.page}
        class="h-[75vh] w-full rounded-2xl border border-surfaceLine bg-white"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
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
