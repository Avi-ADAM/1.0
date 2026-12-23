import { describe, it, expect, vi } from 'vitest';

vi.mock('$lib/server/stake/quorum', () => ({
  quorumIds: vi.fn(async (_e: unknown, _p: unknown, members: string[]) => [...members, '9'])
}));

import { tellRateFlush } from './rateFlushNotice.js';

const flush = {
  flushed: true, finiapruvalId: '801', projectId: '5', missionName: 'Logo', hours: 2,
  memberIds: ['1', '2'], ownerId: '2', restime: 'feh'
};
const run = async (f: any) => {
  const notify = vi.fn(async (..._a: any[]) => {});
  await tellRateFlush(vi.fn() as any, f, vi.fn() as any, { notify });
  return notify;
};

describe('tellRateFlush', () => {
  it('asks every voter but the owner of the hours, on every channel, with a link to the vote', async () => {
    const notify = await run(flush);
    expect(notify).toHaveBeenCalledTimes(1);
    const [config, , result] = notify.mock.calls[0];
    expect(result.recipientIds).toEqual(['1', '9']);
    expect(config.intent).toBe('consent');
    expect(config.metadata.url).toBe('/moach/5/votes/fini/801');
  });

  it('says nothing when no vote was opened', async () => {
    expect(await run(null)).not.toHaveBeenCalled();
    expect(await run({ flushed: false })).not.toHaveBeenCalled();
    expect(await run({ flushed: true, finnishedMissionId: '901' })).not.toHaveBeenCalled();
  });
});
