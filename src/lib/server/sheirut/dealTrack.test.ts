import { beforeEach, describe, expect, it, vi } from 'vitest';

const proxy = vi.fn();
vi.mock('$lib/server/sendViaProxy.js', () => ({ sendViaProxy: proxy }));
vi.mock('$lib/sheirut/pricingTracksFlag', () => ({ pricingTracksEnabled: () => true }));

const { loadDealTracks, withTrackReadAsService } = await import('./dealTrack');

describe('withTrackReadAsService', () => {
  beforeEach(() => proxy.mockReset());

  it('sends the track read on the service token and passes every other read through', async () => {
    const session = vi.fn(async () => ({ ok: 'session' }));
    proxy.mockResolvedValue({ sheiruts: { data: [{ id: '7', attributes: { pricingTrack: 'fixed' } }] } });
    const fetch = vi.fn() as unknown as typeof globalThis.fetch;
    const run = withTrackReadAsService(session, fetch);

    expect(await loadDealTracks(run, ['7'])).toEqual({ '7': 'fixed' });
    expect(proxy).toHaveBeenCalledWith(fetch, '472sheirutPricingTracks', { ids: ['7'] }, { isSer: true });

    expect(await run('417dealOpenOffers', { id: '7' })).toEqual({ ok: 'session' });
    expect(session).toHaveBeenCalledWith('417dealOpenOffers', { id: '7' });
    expect(session).not.toHaveBeenCalledWith('472sheirutPricingTracks', expect.anything());
  });

  it('a session runner alone still fails safe to atCost (the bug this wraps)', async () => {
    const session = vi.fn(async () => {
      throw new Error('/api/send 472sheirutPricingTracks failed: 403 Forbidden: Principal kind "user"');
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await loadDealTracks(session, ['7'])).toEqual({ '7': 'atCost' });
    warn.mockRestore();
  });
});
