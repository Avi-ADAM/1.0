import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { readable } from 'svelte/store';

/** Where the product is, from an agent's draft to what is published. */

const executeAction = vi.fn(async (..._args: unknown[]) => ({ success: true, data: { matanotId: '7' } }));

vi.mock('$app/navigation', () => ({ goto: vi.fn(async () => {}) }));
vi.mock('$lib/translations', () => ({ t: readable((key: string) => key), locale: readable('he') }));
vi.mock('$lib/client/actionClient', () => ({ executeAction: (...a: unknown[]) => executeAction(...a) }));
vi.mock('$lib/celim/ui/richText.svelte', () => ({ default: () => {} }));
vi.mock('$lib/components/money/Money.svelte', () => ({ default: () => {} }));
// The whole icon set is thousands of files, and none of them is what is tested.
vi.mock('@lucide/svelte', () =>
  Object.fromEntries(
    ['Crosshair', 'Globe', 'MapPin', 'MapPinned', 'RadioTower', 'RotateCcw'].map((name) => [name, () => {}])
  )
);
// No WebGL here; the picker itself works without its map.
vi.mock('$lib/components/location/loadMap', () => ({ loadMap: () => new Promise(() => {}) }));

const ProductDraftReview = (await import('./ProductDraftReview.svelte')).default;

const open = (location?: Record<string, unknown>) =>
  render(ProductDraftReview as any, {
    props: {
      page: {
        draft: { name: 'שעת עזרה', price: 120, quant: -1, location },
        unreadable: false,
        draftKey: 'draft-1',
        cover: null,
        home: null,
        published: null
      },
      onClose: () => {}
    }
  });

const button = (root: HTMLElement, text: string) =>
  [...root.querySelectorAll('button')].find((b) => b.textContent?.includes(text)) as HTMLButtonElement;

async function published(root: HTMLElement) {
  await fireEvent.click(button(root, 'offerings.review.publish'));
  await tick();
  return (executeAction.mock.calls[0][1] as { location?: unknown }).location;
}

beforeEach(() => executeAction.mockClear());

describe('ProductDraftReview — the place', () => {
  it('opens the picker for a physical place with no point, and publishes the point chosen', async () => {
    const { container } = open({ location_mode: 'hybrid' });
    const [lat, lng] = container.querySelectorAll<HTMLInputElement>('.location-picker input[type="number"]');
    await fireEvent.input(lat, { target: { value: '32.8' } });
    await fireEvent.input(lng, { target: { value: '35' } });
    expect(await published(container)).toEqual({
      location_mode: 'hybrid',
      lat: 32.8,
      lng: 35,
      radius: 15,
      location_hint: null
    });
  });

  it('keeps the place the draft came with, behind a closed row', async () => {
    const place = { location_mode: 'onsite', lat: 32.8, lng: 35, radius: 5, location_hint: 'חיפה' };
    const { container } = open(place);
    expect(container.querySelector('.location-picker')).toBeNull();
    expect(container.textContent).toContain('offerings.review.placeOnsite · חיפה');
    expect(await published(container)).toEqual(place);
  });

  it('publishes no place once it is online, and nothing when none was stated', async () => {
    const online = open({ location_mode: 'onsite', location_hint: 'חיפה' });
    await fireEvent.click(button(online.container, 'location.online'));
    expect(await published(online.container)).toEqual({
      location_mode: 'online',
      lat: null,
      lng: null,
      radius: null,
      location_hint: null
    });
    online.unmount();
    executeAction.mockClear();
    expect(await published(open().container)).toBeUndefined();
  });
});
