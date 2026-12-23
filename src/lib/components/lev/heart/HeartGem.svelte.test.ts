/**
 * The heart does everything the drawn one did. There is no WebGL2 here, so this
 * is also the proof that its flat form loses nothing but the depth.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import he from '$lib/translations/he/lev.json';

vi.mock('$lib/translations', () => {
  const lookup = (key: string) =>
    key
      .replace(/^lev\./, '')
      .split('.')
      .reduce((node: any, part) => node?.[part], he) ?? key;
  return { t: { subscribe: (fn: any) => (fn(lookup), () => {}) } };
});
vi.mock('$lib/stores/theme.js', () => ({
  isBusiness: { subscribe: (fn: any) => (fn(false), () => {}) }
}));

const { default: Mid } = await import('../midi.svelte');

const KINDS = ['sugg', 'pend', 'asks', 'welc', 'betaha', 'desi', 'fiap', 'ppmash', 'pmashs', 'pmaap', 'askmap'];

describe('the heart in the coin field', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {}
    }));
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        disconnect() {}
      }
    );
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const none = { sug: 0, pen: 0, ask: 0, wel: 0, beta: 0, des: 0, fia: 0, pmash: 0, mashs: 0, maap: 0, askma: 0 };
  const everything = Object.fromEntries(KINDS.map((k) => [k, true]));
  const gems = (c: HTMLElement) => [...c.querySelectorAll<HTMLButtonElement>('button.gem')];

  it('shows a diamond only for a kind that has something waiting, with its count', () => {
    const { container } = render(Mid, { props: { ...none, sug: 3, beta: 52, milon: everything, low: false } });
    expect(gems(container).map((g) => g.textContent?.trim())).toEqual(['3', '52']);
    expect(gems(container)[0].getAttribute('aria-label')).toBe(`${he.diamonds.onlySuggestedMissions} (3)`);
  });

  it('says on the diamond itself what it filters to, without repeating it to a screen reader', () => {
    const { container } = render(Mid, { props: { ...none, sug: 3, beta: 52, milon: everything, low: false } });
    const signs = gems(container).map((g) => g.querySelector('svg')!);
    expect(signs.map((s) => s.getAttribute('aria-hidden'))).toEqual(['true', 'true']);
    expect(signs[0].innerHTML).not.toBe(signs[1].innerHTML);
  });

  it('filters to the kind that was clicked', async () => {
    const onShowonly = vi.fn();
    const onShowall = vi.fn();
    const { container } = render(Mid, {
      props: { ...none, sug: 3, milon: everything, low: false, onShowonly, onShowall }
    });
    await fireEvent.click(gems(container)[0]);
    expect(onShowonly).toHaveBeenCalledWith({ data: 'sugg' });
    expect(onShowall).not.toHaveBeenCalled();
  });

  it('clears the filter from the diamond that set it', async () => {
    const onShowonly = vi.fn();
    const onShowall = vi.fn();
    const milon = Object.fromEntries(KINDS.map((k) => [k, k === 'sugg']));
    const { container } = render(Mid, {
      props: { ...none, sug: 3, pen: 1, milon, low: false, onShowonly, onShowall }
    });
    const chosen = gems(container).find((g) => g.getAttribute('aria-pressed') === 'true')!;
    expect(chosen.textContent?.trim()).toBe('3');
    await fireEvent.click(chosen);
    expect(onShowall).toHaveBeenCalled();
    expect(onShowonly).not.toHaveBeenCalled();
  });

  it('tells the page what the pointer is on', async () => {
    const onHover = vi.fn();
    const { container } = render(Mid, { props: { ...none, des: 1, milon: everything, low: false, onHover } });
    await fireEvent.mouseEnter(gems(container)[0]);
    expect(onHover).toHaveBeenLastCalledWith({ id: he.diamonds.onlyMoneySplitVotes });
    await fireEvent.mouseLeave(gems(container)[0]);
    expect(onHover).toHaveBeenLastCalledWith({ id: he.page.diamondsHint });
  });

  it('carries the photo, the name and the way to /me, and switches view', async () => {
    const onView = vi.fn();
    const { container } = render(Mid, {
      props: { ...none, milon: everything, low: false, name: 'מאיה', picLink: '/maya.png', onView }
    });
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/maya.png');
    const link = container.querySelector('a.name')!;
    expect(link.getAttribute('href')).toBe('/me');
    expect(link.textContent?.trim()).toBe('מאיה');
    await fireEvent.click(container.querySelector('input[value="list"]')!);
    expect(onView).toHaveBeenCalledWith('list');
  });

  it('beats and hides the view switch while loading', () => {
    const { container } = render(Mid, { props: { ...none, milon: everything, low: true } });
    expect(container.querySelector('.heart.loading')).not.toBeNull();
    expect(container.querySelector('input[type="radio"]')).toBeNull();
  });
});
