/**
 * The rikma's home links to every plugin it added: inside the circle of the door it
 * stands behind, and one that named no door by a shortcut of its own.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readable } from 'svelte/store';

vi.mock('$lib/translations', () => ({ t: readable((key: string) => key), isRtl: readable(true), locale: readable('he') }));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$app/env', () => ({ browser: true }));
vi.mock('$lib/client/actionClient', () => ({ executeAction: vi.fn(async () => ({ success: false })) }));
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: vi.fn(async () => null) }));
vi.mock('$lib/translation/memberName', () => ({ nameOf: readable(() => '') }));
vi.mock('$lib/money/context.svelte', () => ({ useFormatMoney: () => String }));
vi.mock('$lib/stores/moachStore.svelte.js', () => ({
  getMoachStore: () => ({ state: { projects: {} }, isDataFresh: () => true, updateProjectData: () => {} })
}));

import RikmaOrbit from './RikmaOrbit.svelte';
import { resolveToolset } from '$lib/plugins/toolset';

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

const row = (key: string, name?: string, door: 'doing' | null = null) => ({
  id: key,
  key,
  status: 'active' as const,
  manifest: name ? { kind: 'custom' as const, key, name, description: '', page: 'https://a.example/', door } : null
});
const show = (rows: ReturnType<typeof row>[]) => {
  const onOpenTools = vi.fn();
  render(RikmaOrbit, { projectId: '7', imageUrl: () => '', toolset: resolveToolset(rows), onOpenTools });
  return onOpenTools;
};
const hrefs = (selector: string) => [...document.querySelectorAll(selector)].map((a) => a.getAttribute('href'));
const pills = () => hrefs('a.plugin:not(.phone)');
const inCircle = (door: string) => hrefs(`[data-moach-tour="door-${door}"] a.orb-link`);

describe('RikmaOrbit', () => {
  it('links to a plugin inside the circle of its door, first, and on a phone by a shortcut', () => {
    show([]);
    expect(inCircle('people')).toEqual(['/moach/7/resources', '/moach/7/prospects']);
    expect(hrefs('a.plugin')).toEqual([]);
    cleanup();
    show([row('promo'), row('c-abcdef1234', 'לוח השתילות', 'doing')]);
    expect(inCircle('people')).toEqual(['/moach/7/promo', '/moach/7/resources', '/moach/7/prospects']);
    expect(inCircle('doing')[0]).toBe('/moach/7/x/c-abcdef1234');
    expect(hrefs('a.plugin.phone')).toEqual(['/moach/7/promo', '/moach/7/x/c-abcdef1234']);
    expect(pills()).toEqual([]);
  });

  it('gives one that named no door a shortcut on every screen', () => {
    show([row('c-abcdef1234', 'לוח השתילות')]);
    expect(pills()).toEqual(['/moach/7/x/c-abcdef1234']);
    expect(document.body.textContent).toContain('לוח השתילות');
  });

  it('shows four, and the rest open from all the tools', async () => {
    const onOpenTools = show(['1', '2', '3', '4', '5', '6'].map((n) => row(`c-abcdef123${n}`, `כלי ${n}`)));
    expect(pills()).toHaveLength(4);
    const more = [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('moach.nav.door.plugins'));
    expect(more?.textContent).toContain('+2');
    await fireEvent.click(more!);
    expect(onOpenTools).toHaveBeenCalledOnce();
  });
});
