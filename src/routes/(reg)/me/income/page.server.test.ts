/**
 * What /me/income calls money on its way.
 *
 * A split writes its transfers before anybody votes on it, so one that was never
 * sent leaves rows behind. The page read every row written to the member and
 * showed those too: a sum "waiting" that nobody owed.
 */
import { describe, expect, it, vi } from 'vitest';

const sendViaProxy = vi.hoisted(() => vi.fn());
vi.mock('$lib/server/sendViaProxy.js', () => ({ sendViaProxy }));

import { load } from './+page.server.js';
import { qids } from '../../../api/send/qids.js';

const transfer = (id: string, amount: number, over: Record<string, unknown>) => ({
  id,
  attributes: {
    amount,
    confirmed: false,
    createdAt: '2026-12-01T10:00:00.000Z',
    project: { data: { id: '1', attributes: { projectName: 'Rikma A', currencyCode: 'ILS' } } },
    ...over
  }
});

describe('/me/income', () => {
  it('counts a transfer as pending once its split is approved, and not before', async () => {
    sendViaProxy.mockResolvedValue({
      usersPermissionsUser: {
        data: {
          attributes: {
            halukasres: {
              data: [
                transfer('1', 300, { confirmed: true, ushar: true }),
                transfer('2', 200, { ushar: true }),
                transfer('3', 70, { ushar: false })
              ]
            }
          }
        }
      }
    });
    const data: any = await load({ locals: { tok: 't', uid: '2' }, fetch, depends: () => {} } as any);
    expect(data.failed).toBe(false);
    expect(data.summary.primary.total).toBe(300);
    expect(data.summary.primary.pending).toEqual({ amount: 200, count: 1 });
  });

  it('asks for the approval: without it every pending transfer would vanish', () => {
    expect((qids as Record<string, string>)['307myIncomeHistory']).toMatch(/\bushar\b/);
  });
});
