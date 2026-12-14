<!--
  The moach navigation, shared by both themes: "+ create", five doors and
  conversations, and "all tools". The active door shows its tools in a row
  below. A door returns to the tool last visited behind it. Badges appear only
  when something waits for the member: never a zero.
-->
<script lang="ts">
  import { browser } from '$app/environment';
  import { t } from '$lib/translations';
  import { untrack } from 'svelte';
  import { DOORS, SECTIONS, doorOfTool, doorTarget, type Door } from '$lib/moach/nav';
  import RikmaChatsButton from './RikmaChatsButton.svelte';

  let {
    projectId,
    projectName = '',
    activeTool,
    pendingTool = null,
    toolBadges = {},
    onOpenTools
  }: {
    projectId: string;
    projectName?: string;
    activeTool: string;
    pendingTool?: string | null;
    toolBadges?: Record<string, number>;
    onOpenTools: () => void;
  } = $props();

  let activeDoor = $derived(doorOfTool(activeTool));
  let pendingDoor = $derived(pendingTool ? doorOfTool(pendingTool) : null);
  // A drawer-only tool (code, api, …) shows its own section's tools as the row below.
  let rowTools = $derived(
    activeDoor?.tools ?? SECTIONS.find((s) => s.tools.includes(activeTool))?.tools ?? []
  );

  const doorBadge = (door: Door) => door.tools.reduce((sum, tool) => sum + (toolBadges[tool] ?? 0), 0);

  // Remember the last tool visited behind each door, per rikma.
  let lastTools = $state<Record<string, string>>({});
  $effect(() => {
    if (!browser || !projectId) return;
    try {
      lastTools = JSON.parse(localStorage.getItem(`moachLastDoors_${projectId}`) || '{}');
    } catch {
      lastTools = {};
    }
  });
  $effect(() => {
    if (!browser || !projectId || !activeDoor) return;
    const did = activeDoor.id;
    const tool = activeTool;
    untrack(() => {
      if (lastTools[did] !== tool) {
        lastTools = { ...lastTools, [did]: tool };
        localStorage.setItem(`moachLastDoors_${projectId}`, JSON.stringify(lastTools));
      }
    });
  });

  const doorClass =
    'relative flex items-center gap-1.5 px-3 sm:px-4 py-2 text-sm sm:text-lg font-bold whitespace-nowrap border-b-2 transition-colors';
</script>

<div class="overflow-x-auto pt-2">
  <nav
    class="mx-auto flex w-max items-center gap-1 border-b border-slate-500/60 px-2 sm:gap-2"
    data-moach-tour="nav"
  >
    <a
      data-moach-tour="create"
      href="/moach/{projectId}/create"
      class="my-1 flex items-center gap-1 whitespace-nowrap rounded-full bg-gold px-4 py-1.5 text-sm font-bold text-slate-900 transition-colors hover:bg-barbi hover:text-gold sm:text-base
      {activeTool === 'create' ? 'ring-2 ring-white' : ''}
      {pendingTool === 'create' ? 'animate-pulse opacity-70' : ''}"
    >
      <span class="text-lg leading-none">+</span>
      {$t('moach.layout.create')}
    </a>

    {#each DOORS as door (door.id)}
      {#if door.id === 'chats'}
        <span data-moach-tour="door-chats" class="inline-flex">
          <RikmaChatsButton
            {projectId}
            {projectName}
            variant="door"
            triggerClass="{doorClass} text-slate-300 border-transparent hover:text-gold"
          />
        </span>
      {:else}
        {@const isActive = activeDoor?.id === door.id}
        {@const badge = doorBadge(door)}
        <a
          data-moach-tour="door-{door.id}"
          href="/moach/{projectId}/{doorTarget(door, lastTools)}"
          aria-current={isActive ? 'page' : undefined}
          class="{doorClass}
          {isActive ? 'border-gold text-gold' : 'border-transparent text-slate-300 hover:text-gold'}
          {pendingDoor?.id === door.id ? 'animate-pulse opacity-70' : ''}"
        >
          {$t(`moach.nav.door.${door.id}`)}
          {#if badge > 0}
            <span
              class="absolute -top-1 -start-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-barbi px-1 text-xs font-bold text-gold ring-2 ring-white shadow-lg"
            >
              {badge}
            </span>
          {/if}
        </a>
      {/if}
    {/each}

    <button
      type="button"
      data-moach-tour="allTools"
      onclick={onOpenTools}
      class="{doorClass} border-transparent text-slate-300 hover:text-gold"
      title="{$t('moach.nav.allTools')} (Ctrl K)"
    >
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
      </svg>
      {$t('moach.nav.allTools')}
    </button>
  </nav>
</div>

{#if rowTools.length > 1}
  <div class="overflow-x-auto">
    <div class="mx-auto flex w-max gap-2 px-2 py-1">
      {#each rowTools as tool (tool)}
        <a
          href="/moach/{projectId}/{tool}"
          aria-current={activeTool === tool ? 'page' : undefined}
          class="relative whitespace-nowrap rounded-full border px-3 py-1 text-xs transition-colors sm:text-sm
          {activeTool === tool
            ? 'border-gold font-bold text-gold'
            : 'border-slate-500 text-slate-300 hover:border-gold hover:text-gold'}
          {pendingTool === tool ? 'animate-pulse opacity-70' : ''}"
        >
          {$t(`moach.layout.${tool}`)}
          {#if (toolBadges[tool] ?? 0) > 0}
            <span class="ms-1 rounded-full bg-barbi px-1.5 text-[10px] font-bold text-gold">{toolBadges[tool]}</span>
          {/if}
        </a>
      {/each}
    </div>
  </div>
{/if}
