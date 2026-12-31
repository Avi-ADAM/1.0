/** "Still working" — only the timer's own member may say it. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const runMock = vi.hoisted(() => vi.fn());
vi.mock('$lib/server/archive/gql.js', () => ({ run: runMock, gqlStr: (v: unknown) => JSON.stringify(String(v)) }));
vi.mock('$lib/server/archive/exec.js', () => ({ execFromContext: () => vi.fn() }));

import { timerKeepRunningConfig } from './timerKeepRunning.js';

const handler = timerKeepRunningConfig.graphqlOperation as any;
const stored = (over: any = {}) => ({
  timer: {
    data: {
      id: '7',
      attributes: {
        isActive: true,
        saved: null,
        timers: [{ start: '2026-12-30T06:00:00.000Z', stop: null }],
        users_permissions_user: { data: { id: '2' } },
        timegrama: { data: { id: '90', attributes: { date: '2026-12-30T16:00:00.000Z', done: false } } },
        ...over
      }
    }
  }
});
const answer = (userId: unknown) => handler({ timerId: '7' }, { userId, jwt: 'jwt' }, {});
const writes = () => runMock.mock.calls.filter((c) => String(c[1]).startsWith('mutation'));

beforeEach(() => runMock.mockReset());

describe('timerKeepRunning', () => {
  it('closes the clock for its member, and leaves the timer itself alone', async () => {
    runMock.mockResolvedValue(stored());
    expect(await answer('2')).toMatchObject({ running: true, askAgainHours: 4 });
    expect(writes()).toHaveLength(1);
    expect(writes()[0][1]).toContain('updateTimegrama(id: "90", data: { done: true');
  });

  it.each(['3', null, undefined])('refuses anyone else (%s)', async (who) => {
    runMock.mockResolvedValue(stored());
    await expect(answer(who)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(writes()).toHaveLength(0);
  });

  it('refuses a timer with no member on it', async () => {
    runMock.mockResolvedValue(stored({ users_permissions_user: { data: null } }));
    await expect(answer('2')).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('writes nothing when the timer already stopped, or nothing was asked', async () => {
    runMock.mockResolvedValue(stored({ isActive: false }));
    expect(await answer('2')).toEqual({ running: false });
    runMock.mockResolvedValue(stored({ timegrama: { data: null } }));
    expect(await answer('2')).toMatchObject({ running: true });
    expect(writes()).toHaveLength(0);
  });
});
