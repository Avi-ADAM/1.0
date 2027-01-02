<!--
  The moach navigation, shared by both themes: "+ create", five doors and
  conversations, "plugins" once the rikma added one, and "all tools". The
  active door shows its tools in a row below. A door returns to the tool last
  visited behind it. Badges appear only when something waits for the member:
  never a zero.

  `orbs` (the personal theme, next to the docked badge): on a wide screen the
  doors are small circles in the colours they have on the rikma's home.
-->
<script lang="ts">
  import { browser } from '$app/env';
  import { t } from '$lib/translations';
  import { untrack } from 'svelte';
  import { navOf, doorOfTool, doorTarget, type Door } from '$lib/moach/nav';
  import { readLastDoors, writeLastDoors } from '$lib/moach/lastDoors';
  import { customTool } from '$lib/plugins/toolset';
  import { unreadToolset } from '$lib/plugins/toolset';
  import type { Toolset } from '$lib/plugins/types';
  import RikmaChatsButton from './RikmaChatsButton.svelte';

  let {
    projectId,
    projectName = '',
    activeTool,
    pendingTool = null,
    toolBadges = {},
    orbs = false,
    toolset = unreadToolset(),
    onOpenTools
  }: {
    projectId: string;
    projectName?: string;
    activeTool: string;
    pendingTool?: string | null;
    toolBadges?: Record<string, number>;
    orbs?: boolean;
    /** What this rikma has: its own tools in, the ones it put away out. */
    toolset?: Toolset;
    onOpenTools: () => void;
  } = $props();

  let nav = $derived(navOf(toolset));
  let activeDoor = $derived(doorOfTool(activeTool, nav.doors));
  let pendingDoor = $derived(pendingTool ? doorOfTool(pendingTool, nav.doors) : null);
  // A drawer-only tool (code, api, …) shows its own section's tools as the row below.
  let rowTools = $derived(
    activeDoor?.tools ?? nav.sections.find((s) => s.tools.includes(activeTool))?.tools ?? []
  );

  /** The page that shows the same as this tool, from every rikma I am in (PLAN_TWO_SIDES §5.4). */
  const ACROSS: Record<string, string> = {
    votes: '/lev',
    progress: '/me/offerings',
    acts: '/myacts',
    timers: '/timers',
    shifts: '/me/calendar?show=shifts',
    resources: '/me/calendar',
    sales: '/deals?view=sold',
    split: '/me/income'
  };

  const doorBadge = (door: Door) => door.tools.reduce((sum, tool) => sum + (toolBadges[tool] ?? 0), 0);

  // Remember the last tool visited behind each door, per rikma.
  let lastTools = $state<Record<string, string>>({});
  $effect(() => {
    if (!browser || !projectId) return;
    lastTools = readLastDoors(projectId);
  });
  $effect(() => {
    if (!browser || !projectId || !activeDoor) return;
    const did = activeDoor.id;
    const tool = activeTool;
    untrack(() => {
      if (lastTools[did] !== tool) {
        lastTools = { ...lastTools, [did]: tool };
        writeLastDoors(projectId, lastTools);
      }
    });
  });

  // The doors row scrolls sideways on a phone. No scrollbar: the side with more
  // doors fades out instead, and the active door is always scrolled into view.
  let scroller = $state<HTMLElement | null>(null);
  let fade = $state({ left: false, right: false });
  function measure() {
    const el = scroller;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === 'rtl';
    const moved = Math.abs(el.scrollLeft);
    const atStart = moved < 4;
    const atEnd = moved + el.clientWidth >= el.scrollWidth - 4;
    fade = rtl ? { left: !atEnd, right: !atStart } : { left: !atStart, right: !atEnd };
  }
  $effect(() => {
    const el = scroller;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  });
  $effect(() => {
    const id = activeDoor?.id;
    const el = scroller;
    if (!el || !id) return;
    const door = el.querySelector<HTMLElement>(`[data-moach-tour="door-${id}"]`);
    if (!door) return;
    // Only the row moves, never the page.
    const box = el.getBoundingClientRect();
    const d = door.getBoundingClientRect();
    el.scrollBy({ left: d.left + d.width / 2 - (box.left + box.width / 2), behavior: 'smooth' });
  });
  let mask = $derived.by(() => {
    if (!fade.left && !fade.right) return '';
    const g = `linear-gradient(to right, ${fade.left ? 'transparent' : '#000'} 0, #000 28px, #000 calc(100% - 28px), ${fade.right ? 'transparent' : '#000'} 100%)`;
    return `-webkit-mask-image:${g};mask-image:${g}`;
  });

  /** The circle's drawing and colour; the colours are the home circles' own. */
  const ORB: Record<string, { color: string; path: string }> = {
    pulse: { color: '#eee8aa', path: 'M3 12h4l3-8 4 16 3-8h4' },
    agree: { color: '#ff0092', path: 'M7 11l4 4 8-8M3 12l4 4' },
    doing: { color: '#12b886', path: 'M14 7l3-3 3 3-3 3M17 4 6 15l-2 5 5-2L20 7' },
    value: { color: '#d4af37', path: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v10' },
    people: { color: '#e2437f', path: 'M9 4.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7M2.5 20a6.5 6.5 0 0 1 13 0M17 11v6M14 14h6' },
    plugins: { color: '#b197fc', path: 'M4 8h4.4a2.8 2.8 0 1 1 4.6 0h4.4v4.4a2.8 2.8 0 1 1 0 4.6v4.4H4z' }
  };

  const doorClass =
    'door relative flex items-center gap-1.5 px-3 sm:px-4 py-2 text-sm sm:text-lg font-bold whitespace-nowrap border-b-2 transition-colors';
</script>

<div
  class="doors-scroll overflow-x-auto pt-1 sm:pt-2"
  class:orbs
  bind:this={scroller}
  onscroll={measure}
  style={mask}
>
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

    {#each nav.doors as door (door.id)}
      {#if door.id === 'chats'}
        <span data-moach-tour="door-chats" class="inline-flex" style="--c:#4aa8ff">
          <RikmaChatsButton
            {projectId}
            {projectName}
            variant="door"
            inDock={orbs}
            triggerClass="{doorClass} text-slate-300 border-transparent hover:text-gold"
          />
        </span>
      {:else}
        {@const isActive = activeDoor?.id === door.id}
        {@const badge = doorBadge(door)}
        <a
          data-moach-tour="door-{door.id}"
          style="--c:{ORB[door.id]?.color}"
          href="/moach/{projectId}/{doorTarget(door, lastTools)}"
          aria-current={isActive ? 'page' : undefined}
          class="{doorClass}
          {isActive ? 'border-gold text-gold' : 'border-transparent text-slate-300 hover:text-gold'}
          {pendingDoor?.id === door.id ? 'animate-pulse opacity-70' : ''}"
        >
          {#if orbs}
            <svg class="hidden lg:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d={ORB[door.id]?.path} />
            </svg>
          {/if}
          {$t(`moach.nav.door.${door.id}`)}
          {#if badge > 0}
            <span
              class="door-badge absolute -top-1 -start-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-barbi px-1 text-xs font-bold text-gold ring-2 ring-white shadow-lg"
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
      style="--c:#b8b285"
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
  <div class="doors-scroll overflow-x-auto">
    <div class="mx-auto flex w-max gap-2 px-2 py-1 {orbs ? 'lg:me-0' : ''}">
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
          {#if customTool(toolset, tool)}<bdi>{customTool(toolset, tool)?.name}</bdi>{:else}{$t(`moach.layout.${tool}`)}{/if}
          {#if (toolBadges[tool] ?? 0) > 0}
            <span class="ms-1 rounded-full bg-barbi px-1.5 text-[10px] font-bold text-gold">{toolBadges[tool]}</span>
          {/if}
        </a>
      {/each}
      {#if ACROSS[activeTool]}
        <a
          href={ACROSS[activeTool]}
          class="flex items-center gap-1 whitespace-nowrap px-2 py-1 text-xs text-slate-300 underline decoration-slate-500 underline-offset-4 transition-colors hover:text-gold sm:text-sm"
        >
          {$t('nav.ui.allMine')}
          <span class="inline-block ltr:-scale-x-100" aria-hidden="true">←</span>
        </a>
      {/if}
    </div>
  </div>
{/if}

<style>
  @media (min-width: 1024px) {
    .orbs nav {
      gap: 0.35rem;
      margin-inline-end: 0;
      border: 0;
      padding-block: 0.4rem 0.1rem;
    }
    .orbs :global(.door) {
      flex-direction: column;
      gap: 0.3rem;
      min-width: 4rem;
      padding: 0 0.25rem;
      border: 0;
      font-family: inherit;
      font-size: 0.8rem;
      line-height: 1.2;
    }
    /* The drawing is the circle: its padding is the room around the lines. */
    .orbs :global(.door > svg) {
      width: 3rem;
      height: 3rem;
      padding: 0.75rem;
      border-radius: 9999px;
      border: 2px solid var(--c);
      background: #0e0d0c;
      color: var(--c);
      transition: box-shadow 0.2s;
    }
    .orbs :global(.door:hover > svg),
    .orbs :global(.door[aria-current='page'] > svg) {
      box-shadow: 0 0 14px color-mix(in srgb, var(--c) 60%, transparent);
    }
    .orbs :global(.door[aria-current='page'] > svg) {
      background: radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--c) 40%, #0e0d0c), #0e0d0c 78%);
    }
    .orbs .door-badge {
      top: -0.3rem;
      inset-inline-start: calc(50% + 0.7rem);
    }
  }
  .doors-scroll {
    scrollbar-width: none;
  }
  .doors-scroll::-webkit-scrollbar {
    display: none;
  }
</style>
