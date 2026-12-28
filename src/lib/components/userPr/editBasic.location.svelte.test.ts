import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { readable } from 'svelte/store';

vi.mock('$lib/translations', () => ({
  t: readable((key: string) => key),
  locale: readable('he'),
  isRtl: readable(true)
}));
vi.mock('maplibre-gl', () => { throw new Error('no map in tests'); });
vi.mock('maplibre-gl/dist/maplibre-gl.css', () => ({}));
const stub = vi.hoisted(() => () => ({ default: () => {} }));
vi.mock('$lib/func/telegram/loginT.svelte', stub);
vi.mock('$lib/components/lev/LevViewSwitch.svelte', stub);
vi.mock('$lib/components/consent/ConsentStatusBadge.svelte', stub);
vi.mock('$lib/client/actionClient', () => ({ executeAction: vi.fn() }));

import EditBasic from './editBasic.svelte';

const saved = { location_mode: 'onsite' as const, isOnline: false, lat: 32, lng: 34.8, radius: 40, location_hint: 'x' };

function show(onMessage: (v: any) => Promise<boolean>) {
  return render(EditBasic, { props: { location: saved, onMessage, un: 'a', bi: '', machshirs: [], mail: 'a@b.c' } });
}

describe('settings: my location', () => {
  beforeEach(() => vi.stubGlobal('fetch', vi.fn(async () => new Response('[]'))));

  it('has no online / on-site / hybrid choice, and nothing to save until it changes', () => {
    show(async () => true);
    expect(screen.queryByText('location.hybrid')).toBeNull();
    expect(screen.queryByText('location.own_save')).toBeNull();
  });

  it('offers a save beside the map, and says saved only when the server took it', async () => {
    let answer = false;
    const onMessage = vi.fn(async (_v: any) => answer);
    show(onMessage);
    await fireEvent.input(screen.getByPlaceholderText('location.own_placeholder'), { target: { value: 'חיפה' } });

    await fireEvent.click(await screen.findByText('location.own_save'));
    await waitFor(() => expect(onMessage).toHaveBeenCalledTimes(1));
    expect(onMessage.mock.calls[0][0].location).toMatchObject({ location_hint: 'חיפה', radius: 40 });
    expect(screen.queryByText(/location\.own_saved/)).toBeNull();

    answer = true;
    await waitFor(() => expect((screen.getByText('location.own_save').closest('button') as HTMLButtonElement).disabled).toBe(false));
    await fireEvent.click(screen.getByText('location.own_save'));
    expect(await screen.findByText(/location\.own_saved/)).toBeTruthy();
    expect(screen.queryByText('location.own_save')).toBeNull();
    expect(screen.queryByText('pages.editBasic.unsavedChanges')).toBeNull();
  });
});
