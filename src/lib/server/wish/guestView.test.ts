import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * What someone without an account sees of a wish. "Open to the community" was
 * promised as "registered members" until the owner says otherwise, so everything
 * that is not a clear yes is a no — on the page, the share card and the map alike.
 */

const sendToSer = vi.fn();
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: (...args: unknown[]) => sendToSer(...args) }));

const { guestMayOpenWish, guestOpenWishIds, openToGuests } = await import('./guestView');
const { loadDiscoveryMapData } = await import('$lib/server/map/loadMapData');
const { load } = await import('../../../routes/(regandnon)/wish/[id]/+page.server');

const OPEN = { guestView: true, access_mode: 'free_threshold', status_ratson: 'open' };
const flag = (a: unknown) => ({ data: { ratson: { data: a ? { id: '8', attributes: a } : null } } });
const http = (() => {}) as unknown as typeof globalThis.fetch;

beforeEach(() => {
  sendToSer.mockReset();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('openToGuests', () => {
  it('needs the owner’s yes, on a community wish that is still alive or fulfilled', () => {
    expect(openToGuests(OPEN)).toBe(true);
    expect(openToGuests({ ...OPEN, status_ratson: 'fulfilled' })).toBe(true);
    for (const a of [
      null,
      { ...OPEN, guestView: null }, // published before the page opened to the web
      { ...OPEN, guestView: false },
      { ...OPEN, access_mode: 'personal' },
      { ...OPEN, access_mode: 'pay_to_access' },
      { ...OPEN, access_mode: null },
      { ...OPEN, status_ratson: 'draft' },
      { ...OPEN, status_ratson: 'cancelled' },
      { ...OPEN, status_ratson: 'expired' }
    ]) {
      expect(openToGuests(a), JSON.stringify(a)).toBe(false);
    }
  });

  it('a backend without the field, or one that does not answer, is a no', async () => {
    sendToSer.mockResolvedValueOnce({ errors: [{ message: 'Cannot query field "guestView"' }] });
    expect(await guestMayOpenWish('8', http)).toBe(false);
    sendToSer.mockRejectedValueOnce(new Error('down'));
    expect(await guestMayOpenWish('8', http)).toBe(false);
    sendToSer.mockRejectedValueOnce(new Error('down'));
    expect((await guestOpenWishIds(http)).size).toBe(0);
  });
});

describe('/wish/[id]', () => {
  const full = {
    data: {
      ratson: {
        data: {
          id: '8',
          attributes: {
            ...OPEN,
            name: 'סדנת קרמיקה',
            longDes: '<p>לעשרה אנשים</p>',
            lat: 32.8191,
            lng: 34.9983,
            location_hint: 'חיפה',
            createdAt: '2026-12-01T00:00:00.000Z',
            users_permissions_users: { data: [{ id: '5', attributes: { username: 'נעה' } }] }
          }
        }
      },
      ratsonProposals: {
        data: [
          {
            id: '1',
            attributes: { total_price: 777, proposer_users: { data: [{ id: '20', attributes: { username: 'הספק' } }] } }
          }
        ]
      }
    }
  };
  /** @param open the answer to "may a guest open it" */
  function answers(open: unknown) {
    sendToSer.mockImplementation(async (_vars: unknown, qid: string) => (qid === 'wishGuestView' ? flag(open) : full));
  }
  const visit = (locals: Record<string, unknown>) =>
    (load as any)({
      params: { id: '8' },
      locals: { lang: 'he', ...locals },
      fetch: http,
      depends: () => {},
      url: new URL('https://www.1lev1.com/wish/8')
    });
  const reads = () => sendToSer.mock.calls.filter((c) => c[1] === '105queryRatsonWithProposals');

  it('shows a guest the wish its owner opened, read with the service token', async () => {
    answers(OPEN);
    const data: any = await visit({ tok: false });
    expect(data).toMatchObject({ isLoggedIn: false, proposalsCount: 1, myProposals: [] });
    expect(data.wish).toMatchObject({ name: 'סדנת קרמיקה', ownerName: 'נעה', audience: 'everyone' });
    expect(reads()[0][4]).toBe(true);
    // neither the point on the map nor who offered and for how much
    expect(JSON.stringify(data)).not.toMatch(/32\.8191|34\.9983|777|הספק/);
  });

  it('sends a guest to sign in for any other wish, without reading it — a missing one included', async () => {
    for (const a of [{ ...OPEN, guestView: null }, { ...OPEN, access_mode: 'personal' }, null]) {
      answers(a);
      await expect(visit({ tok: false })).rejects.toMatchObject({ status: 302, location: '/login?from=/wish/8' });
    }
    expect(reads()).toHaveLength(0);
  });

  it('a member still opens a members-only wish with their own session, and is told who sees it', async () => {
    answers({ ...OPEN, guestView: false });
    const data: any = await visit({ tok: 'jwt', uid: '9' });
    expect(data.wish.audience).toBe('members');
    expect(reads()[0][4]).toBe(false);
  });

  it('a backend that fails is a 503, never the demo wish', async () => {
    sendToSer.mockImplementation(async (_vars: unknown, qid: string) => {
      if (qid === 'wishGuestView') return flag(OPEN);
      throw new Error('down');
    });
    await expect(visit({ tok: false })).rejects.toMatchObject({ status: 503 });
  });
});

describe('the public map', () => {
  const row = (id: string) => ({ id, attributes: { name: `wish ${id}`, isOnline: true } });
  beforeEach(() => {
    sendToSer.mockImplementation(async (_vars: unknown, qid: string) => {
      if (qid === '220mapJoinableRatsons') return { data: { ratsons: { data: [row('7'), row('8')] } } };
      if (qid === 'guestOpenWishes') return { data: { ratsons: { data: [{ id: '8' }] } } };
      return { data: {} };
    });
  });

  it('shows a guest (and the sitemap) only the wishes opened to guests', async () => {
    expect((await loadDiscoveryMapData(http, true)).wishes.map((w) => w.id)).toEqual(['8']);
  });

  it('shows a member all of them, and does not ask', async () => {
    expect((await loadDiscoveryMapData(http, false)).wishes.map((w) => w.id)).toEqual(['7', '8']);
    expect(sendToSer.mock.calls.some((c) => c[1] === 'guestOpenWishes')).toBe(false);
  });
});
