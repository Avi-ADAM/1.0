/**
 * The shared moach navigation (step 1 of the moach redesign): five doors and
 * conversations, the active door's tools below it, badges only when something
 * waits, and the "all tools" drawer with search and Ctrl K.
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/svelte';
import { readable } from 'svelte/store';
import { flushSync } from 'svelte';

vi.mock('$lib/translations', () => ({
  t: readable((key: string) => key),
  isRtl: readable(true)
}));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$app/env', () => ({ browser: true }));
vi.mock('$lib/client/actionClient', () => ({ executeAction: vi.fn() }));
vi.mock('$lib/translation/memberName', () => ({ nameOf: readable(() => '') }));

import MoachDoors from './MoachDoors.svelte';
import AllToolsDrawer from './AllToolsDrawer.svelte';
import { ALL_TOOLS } from '$lib/moach/nav';
import { STORE_PLUGINS } from '$lib/plugins/builtin';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const tourIds = () => [...document.querySelectorAll('[data-moach-tour]')].map((el) => (el as HTMLElement).dataset.moachTour);
const rowLinks = () =>
  [...document.querySelectorAll('a[href^="/moach/7/"]')]
    .map((a) => a.getAttribute('href'))
    .filter((h) => h !== '/moach/7/create');

describe('MoachDoors', () => {
  it('shows create, the six doors and all tools', () => {
    render(MoachDoors, { projectId: '7', activeTool: 'main', onOpenTools: () => {} });
    expect(tourIds()).toEqual([
      'nav', 'create', 'door-pulse', 'door-agree', 'door-chats', 'door-doing', 'door-value', 'door-people', 'allTools'
    ]);
  });

  it("shows the active door's tools in the row below", () => {
    render(MoachDoors, { projectId: '7', activeTool: 'kanban', onOpenTools: () => {} });
    const current = document.querySelector('[data-moach-tour="door-doing"]');
    expect(current?.getAttribute('aria-current')).toBe('page');
    expect(rowLinks()).toContain('/moach/7/gantt');
    expect(rowLinks()).toContain('/moach/7/timers');
  });

  it('puts a badge on a door only when something waits', () => {
    render(MoachDoors, { projectId: '7', activeTool: 'main', toolBadges: { votes: 2, wishes: 1 }, onOpenTools: () => {} });
    expect(document.querySelector('[data-moach-tour="door-agree"]')?.textContent).toContain('3');
    expect(document.querySelector('[data-moach-tour="door-value"]')?.textContent?.match(/\d/)).toBeNull();
  });

  it('draws every door as a circle when docked, and keeps the same doors', () => {
    render(MoachDoors, { projectId: '7', activeTool: 'progress', orbs: true, onOpenTools: () => {} });
    for (const id of ['pulse', 'agree', 'chats', 'doing', 'value', 'people']) {
      expect(document.querySelector(`[data-moach-tour="door-${id}"] svg path`)?.getAttribute('d'), id).toBeTruthy();
    }
    expect(document.querySelector('[data-moach-tour="door-doing"]')?.getAttribute('aria-current')).toBe('page');
  });

  it('opens the drawer from the all-tools button', async () => {
    const onOpenTools = vi.fn();
    render(MoachDoors, { projectId: '7', activeTool: 'main', onOpenTools });
    await fireEvent.click(document.querySelector('[data-moach-tour="allTools"]')!);
    expect(onOpenTools).toHaveBeenCalledOnce();
  });
});

describe('AllToolsDrawer', () => {
  const links = () => [...document.querySelectorAll('[role="dialog"] a')].map((a) => a.getAttribute('href'));

  it('lists every tool: the drawer-only settings, and last the ones that can be added', () => {
    render(AllToolsDrawer, { projectId: '7', open: true });
    expect(links()).toContain('/moach/7/code');
    expect(links()).toContain('/moach/7/look');
    expect(links()).toContain('/moach/7/prospects');
    expect(links()).toHaveLength(ALL_TOOLS.length);
    expect(links().slice(-STORE_PLUGINS.length)).toEqual(STORE_PLUGINS.map((p) => `/plugins/${p.key}`));
  });

  it('filters by what the member types', async () => {
    render(AllToolsDrawer, { projectId: '7', open: true });
    const input = document.querySelector('[role="dialog"] input') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'gantt' } });
    expect(links()).toEqual(['/moach/7/gantt']);
    await fireEvent.input(input, { target: { value: 'zzzz' } });
    expect(links()).toEqual([]);
    expect(document.body.textContent).toContain('moach.nav.noResults');
  });

  it('opens with Ctrl K and closes with Escape', async () => {
    render(AllToolsDrawer, { projectId: '7' });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    await fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    flushSync();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    await fireEvent.keyDown(window, { key: 'Escape' });
    flushSync();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});

describe('a rikma that chose its tools (PLAN_PLUGINS)', () => {
  const own = { kind: 'custom' as const, key: 'c-abcdef1234', name: 'לוח שלנו', description: 'מה שבנינו', page: 'https://tools.example/', on: true };
  const toolset = { off: ['gantt'], custom: [{ ...own, door: 'doing' as const }], catalog: [] };

  it('the door’s row has its own tool by name, and not the one it put away', () => {
    render(MoachDoors, { projectId: '7', activeTool: 'kanban', toolset, onOpenTools: () => {} });
    expect(rowLinks()).toContain('/moach/7/x/c-abcdef1234');
    expect(rowLinks()).not.toContain('/moach/7/gantt');
    expect(document.body.textContent).toContain('לוח שלנו');
  });

  it('a tool with no door is found in the drawer, by its members’ words', async () => {
    render(AllToolsDrawer, { projectId: '7', open: true, toolset: { off: [], custom: [{ ...own, door: null }], catalog: [] } });
    expect(document.body.textContent).toContain('moach.nav.door.plugins');
    await fireEvent.input(document.querySelector('[role="dialog"] input')!, { target: { value: 'שבנינו' } });
    expect([...document.querySelectorAll('[role="dialog"] a')].map((a) => a.getAttribute('href'))).toEqual([
      '/moach/7/x/c-abcdef1234'
    ]);
  });

  it('a search for a tool the rikma does not have leads to where it is added', async () => {
    render(AllToolsDrawer, { projectId: '7', open: true, toolset: { off: ['gantt', 'events', 'promo'], custom: [], catalog: [] } });
    const found = async (value: string) => {
      await fireEvent.input(document.querySelector('[role="dialog"] input')!, { target: { value } });
      return [...document.querySelectorAll('[role="dialog"] a')].map((a) => a.getAttribute('href'));
    };
    expect(await found('events')).toEqual(['/plugins/events']);
    expect(await found('gantt')).toEqual(['/moach/7/gantt']);
  });
});
