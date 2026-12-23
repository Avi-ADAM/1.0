/**
 * The member at the centre of /me, in both themes. There is no WebGL2 here, so
 * this is also the proof that the painted crown does everything the 3D one does.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import me from '$lib/translations/he/me.json';
import { STONE_HREF, STONES, type StoneKey } from '$lib/me/regalia.js';

vi.mock('$lib/translations', () => {
  const lookup = (key: string) =>
    key
      .replace(/^me\./, '')
      .split('.')
      .reduce((node: any, part) => node?.[part], me) ?? key;
  return { t: { subscribe: (fn: any) => (fn(lookup), () => {}) } };
});

const { default: Regalia } = await import('./Regalia.svelte');
const { default: RegaliaPlain } = await import('./RegaliaPlain.svelte');

const figures = (lines: Partial<Record<StoneKey, string[]>>) =>
  STONES.map((key) => ({ key, lines: lines[key] ?? [], href: STONE_HREF[key], caption: me.crown[key] }));
const full = figures({ money: ['3,874 ₪'], hours: ['212'], people: ['17'], waiting: ['4'], done: ['9'] });

const stones = (c: HTMLElement) => [...c.querySelectorAll<HTMLButtonElement>('button.gem')];
const stone = (c: HTMLElement, key: StoneKey) =>
  stones(c).find((b) => b.title === me.crown[key]) as HTMLButtonElement;
const figure = (c: HTMLElement) => c.querySelector('.figure')?.textContent?.trim();
const caption = (c: HTMLElement) => c.querySelector('.caption a, .caption > span:not(.sr-only)');

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  const Observer = class {
    observe() {}
    disconnect() {}
  };
  vi.stubGlobal('IntersectionObserver', Observer);
  vi.stubGlobal('ResizeObserver', Observer);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the crown', () => {
  it('opens on what the member earned, with the way to the page behind it', () => {
    const { container } = render(Regalia, { props: { name: 'ברוך', photo: 'me.jpg', figures: full, ready: true } });
    expect(figure(container)).toBe('3,874 ₪');
    expect(caption(container)?.textContent?.trim()).toBe(me.crown.money);
    expect(caption(container)?.getAttribute('href')).toBe('/me/income');
    expect(container.querySelector('.name')?.textContent).toBe('ברוך');
    expect(container.querySelector('a[href="/lev"]')?.getAttribute('aria-label')).toBeTruthy();
  });

  it('shows a stone on the diamond, and the money again on a second click', async () => {
    const { container } = render(Regalia, { props: { photo: 'me.jpg', figures: full, ready: true } });
    await fireEvent.click(stone(container, 'waiting'));
    expect(figure(container)).toBe('4');
    expect(caption(container)?.getAttribute('href')).toBe('/lev?focus=votes');
    expect(stone(container, 'waiting').getAttribute('aria-pressed')).toBe('true');
    await fireEvent.click(stone(container, 'waiting'));
    expect(figure(container)).toBe('3,874 ₪');
  });

  it('goes round every lit figure when the diamond is clicked', async () => {
    const { container } = render(Regalia, { props: { photo: 'me.jpg', figures: full, ready: true } });
    const seen = [];
    for (let i = 0; i < 5; i++) {
      seen.push(figure(container));
      await fireEvent.click(container.querySelector('.turn')!);
    }
    expect(seen).toEqual(['3,874 ₪', '212', '17', '4', '9']);
    expect(figure(container)).toBe('3,874 ₪');
  });

  it('crowns a new member without a zero in sight', () => {
    const { container } = render(Regalia, { props: { photo: 'me.jpg', figures: figures({}), ready: true } });
    expect(stones(container)).toHaveLength(0);
    expect(container.querySelector('.turn')).toBeNull();
    expect(figure(container)).toBe(me.crown.empty);
    expect(container.textContent).not.toContain('0');
  });
});

describe('the business theme', () => {
  it('shows every figure at once, and only those there are', () => {
    const { container } = render(RegaliaPlain, {
      props: { name: 'ברוך', photo: 'me.jpg', figures: figures({ money: ['60 ₪', '30 $'], done: ['9'] }), ready: true }
    });
    expect([...container.querySelectorAll('dt')].map((d) => d.textContent)).toEqual([me.crown.money, me.crown.done]);
    expect([...container.querySelectorAll('.wide bdi')].map((b) => b.textContent)).toEqual(['60 ₪', '30 $']);
    expect(container.querySelector('canvas')).toBeNull();
    expect(container.querySelector('a[href="/me/income"]')).toBeTruthy();
  });
});
