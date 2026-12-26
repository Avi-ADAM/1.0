<!--
  Every tool of the rikma in one place, with search (sketch B of the moach UX
  redesign). Each row is a link to the same route the tool always had; the
  drawer only changes how a member finds it. What the rikma does not have is
  listed last, so a search for it leads to adding it instead of to nothing.
  Ctrl/⌘ K opens it from anywhere in the moach.
-->
<script lang="ts">
  import { goto } from '$app/navigation';
  import { t } from '$lib/translations';
  import { navOf, searchTools } from '$lib/moach/nav';
  import { BUILTIN_PLUGINS } from '$lib/plugins/builtin';
  import { storePath } from '$lib/plugins/about';
  import { customTool, isPluginOn, unreadToolset } from '$lib/plugins/toolset';
  import type { Toolset } from '$lib/plugins/types';
  import { tick } from 'svelte';

  let {
    projectId,
    activeTool = '',
    badges = {},
    toolset = unreadToolset(),
    open = $bindable(false)
  }: {
    projectId: string;
    activeTool?: string;
    badges?: Record<string, number>;
    /** What this rikma has: its own tools in, the ones it put away out. */
    toolset?: Toolset;
    open?: boolean;
  } = $props();

  let query = $state('');
  let input = $state<HTMLInputElement | null>(null);

  // A tool of the rikma's own carries its members' words, not a translation key.
  const label = (tool: string) => customTool(toolset, tool)?.name ?? $t(`moach.layout.${tool}`);
  const desc = (tool: string) => {
    const own = customTool(toolset, tool);
    return own ? own.description : $t(`moach.nav.desc.${tool}`);
  };

  let all = $derived(navOf(toolset).sections);
  let matches = $derived(
    new Set(searchTools(query, (tool) => `${label(tool)} ${desc(tool)}`, all.flatMap((s) => s.tools)))
  );
  let sections = $derived(
    all.map((s) => ({ ...s, tools: s.tools.filter((tool) => matches.has(tool)) })).filter(
      (s) => s.tools.length
    )
  );

  /** A store plugin leads to its page; one that was put away, to the card that brings it back. */
  let addable = $derived.by(() => {
    const off = BUILTIN_PLUGINS.filter((p) => !isPluginOn(toolset, p.key)).map((p) => ({
      tool: p.tools[0],
      href: p.store ? storePath(p.key) : `/moach/${projectId}/${p.tools[0]}`
    }));
    const found = new Set(searchTools(query, (tool) => `${label(tool)} ${desc(tool)}`, off.map((o) => o.tool)));
    return off.filter((o) => found.has(o.tool));
  });

  function sectionTitle(id: string) {
    if (id === 'settings') return $t('moach.nav.section.settings');
    return $t(`moach.nav.door.${id}`);
  }

  $effect(() => {
    if (open) {
      query = '';
      tick().then(() => input?.focus());
    }
  });

  function close() {
    open = false;
  }

  function onKey(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      open = !open;
      return;
    }
    if (open && e.key === 'Escape') close();
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    const first = sections[0]?.tools[0];
    const href = first ? `/moach/${projectId}/${first}` : addable[0]?.href;
    if (href) {
      close();
      goto(href);
    }
  }
</script>

<svelte:window onkeydown={onKey} />

{#if open}
  <div class="fixed inset-0 z-50 flex justify-center bg-black/60 p-3 pt-[8vh] backdrop-blur-sm sm:p-6 sm:pt-[10vh]">
    <button type="button" class="absolute inset-0 cursor-default" aria-label={$t('moach.nav.close')} onclick={close}></button>
    <div
      class="relative flex max-h-[80vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-gold/40 bg-slate-950/95 text-start shadow-2xl shadow-black/60"
      role="dialog"
      aria-modal="true"
      aria-label={$t('moach.nav.allToolsTitle')}
    >
      <form class="flex items-center gap-3 border-b border-white/10 p-4" onsubmit={onSubmit}>
        <svg class="h-5 w-5 shrink-0 text-gold" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
        </svg>
        <input
          bind:this={input}
          bind:value={query}
          type="text"
          enterkeyhint="search"
          autocomplete="off"
          class="min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-slate-400 focus:outline-none"
          placeholder={$t('moach.nav.search')}
          aria-label={$t('moach.nav.search')}
        />
        <kbd class="hidden rounded-md border border-white/15 px-2 py-0.5 font-mono text-xs text-slate-400 sm:inline" dir="ltr">Ctrl K</kbd>
        <button
          type="button"
          class="rounded-full p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          aria-label={$t('moach.nav.close')}
          onclick={close}
        >
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </form>

      <div class="overflow-y-auto p-4">
        {#if !sections.length && !addable.length}
          <p class="py-8 text-center text-sm text-slate-400">{$t('moach.nav.noResults')}</p>
        {:else}
          <div class="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {#each sections as section (section.id)}
              <section>
                <h3 class="mb-1.5 text-xs font-black uppercase tracking-wide text-gold/80">{sectionTitle(section.id)}</h3>
                <ul class="space-y-0.5">
                  {#each section.tools as tool (tool)}
                    <li>
                      <a
                        href="/moach/{projectId}/{tool}"
                        onclick={close}
                        class="flex items-start gap-2 rounded-xl px-2.5 py-2 transition-colors hover:bg-white/10
                          {activeTool === tool ? 'bg-gold/10 ring-1 ring-gold/50' : ''}"
                      >
                        <span class="min-w-0 flex-1">
                          <span class="block text-sm font-bold text-white" dir={tool.startsWith('x/') ? 'auto' : undefined}>{label(tool)}</span>
                          <span class="block text-xs text-slate-400" dir={tool.startsWith('x/') ? 'auto' : undefined}>{desc(tool)}</span>
                        </span>
                        {#if (badges[tool] ?? 0) > 0}
                          <span class="mt-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-barbi px-1 text-xs font-bold text-gold">
                            {badges[tool]}
                          </span>
                        {/if}
                      </a>
                    </li>
                  {/each}
                </ul>
              </section>
            {/each}
            {#if addable.length}
              <section>
                <h3 class="mb-1.5 text-xs font-black uppercase tracking-wide text-gold/80">{$t('moach.nav.section.addable')}</h3>
                <ul class="space-y-0.5">
                  {#each addable as { tool, href } (tool)}
                    <li>
                      <a {href} onclick={close} class="flex items-start gap-2 rounded-xl px-2.5 py-2 transition-colors hover:bg-white/10">
                        <span class="mt-0.5 text-sm font-bold leading-none text-gold" aria-hidden="true">+</span>
                        <span class="min-w-0 flex-1">
                          <span class="block text-sm font-bold text-white">{label(tool)}</span>
                          <span class="block text-xs text-slate-400">{desc(tool)}</span>
                        </span>
                      </a>
                    </li>
                  {/each}
                </ul>
              </section>
            {/if}
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}
