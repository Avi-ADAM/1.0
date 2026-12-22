// Founding: every rikma's chain gets its first link without a button, and a
// device signs only what it checked against the server.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { emptyState } from '$lib/consent/projection';
import { buildGenesisState } from '$lib/consent/genesis';

const h = vi.hoisted(() => ({
  status: null as any,
  members: [] as any[],
  exportOk: true,
  propose: vi.fn(async (..._a: any[]) => ({ ok: true })),
  vote: vi.fn(async (..._a: any[]) => ({ ok: true })),
  register: vi.fn(async (..._a: any[]) => {})
}));

vi.mock('$lib/space/genesis', () => ({
  genesisStatus: () => h.status,
  fetchGenesisExport: async () => (h.exportOk ? { ok: true, members: h.members } : { ok: false, reason: 'http_503' }),
  proposeGenesis: h.propose,
  voteGenesis: h.vote
}));
vi.mock('$lib/crypto/identity', () => ({ ensureIdentity: async (userId: string) => ({ userId }) }));
vi.mock('$lib/consent/publish', () => ({ ensurePubkeyRegistered: h.register }));

const { foundRikma, DEVICE_MATCH } = await import('./founding');

const ROWS = [{ id: '1', hervachti: 10 }, { id: '2', hervachti: 0 }];
const chain = () => buildGenesisState('5', ROWS as any);
const replica = (over: { status?: string; epoch?: number; projection?: any } = {}) =>
  ({
    state: { status: over.status ?? 'synced', epoch: over.epoch ?? -1 },
    projectFor: () => over.projection ?? chain()
  }) as any;
const open = (approvals: string[] = ['1']) => ({ eventId: 'g', proposedBy: '1', matured: false, approvals, membersTotal: 2 });

beforeEach(() => {
  h.status = null;
  h.members = ROWS.map((r) => ({ ...r }));
  h.exportOk = true;
  for (const f of [h.propose, h.vote, h.register]) f.mockClear();
  h.propose.mockResolvedValue({ ok: true });
});

describe('foundRikma', () => {
  it('an unfounded rikma is proposed, after the key is registered', async () => {
    const r = replica({ projection: emptyState('5') });
    expect(await foundRikma(r, '5', '1')).toBe('proposed');
    expect(h.propose).toHaveBeenCalledWith(r, '1', '5', DEVICE_MATCH);
    expect(h.register.mock.invocationCallOrder[0]).toBeLessThan(h.propose.mock.invocationCallOrder[0]);
  });

  it('touches nothing before a full sync, or in an encrypted space', async () => {
    expect(await foundRikma(replica({ status: 'local' }), '5', '1')).toBe('not-now');
    expect(await foundRikma(replica({ epoch: 0 }), '5', '1')).toBe('not-now');
    expect(h.propose).not.toHaveBeenCalled();
    expect(h.register).not.toHaveBeenCalled();
  });

  it('another member co-signs when the chain says exactly what the server says', async () => {
    h.status = open();
    expect(await foundRikma(replica(), '5', '2')).toBe('agreed');
    expect(h.vote).toHaveBeenCalledWith(expect.anything(), '2', 'g', true, DEVICE_MATCH);
  });

  it('a difference is never signed by the device', async () => {
    h.status = open();
    h.members = [{ id: '1', hervachti: 11 }, { id: '2', hervachti: 0 }];
    expect(await foundRikma(replica(), '5', '2')).toBe('differs');
    h.members = [{ id: '2', hervachti: 0 }]; // the server no longer lists member 1
    expect(await foundRikma(replica(), '5', '2')).toBe('differs');
    expect(h.vote).not.toHaveBeenCalled();
  });

  it('someone who joined since does not count as a difference, and does not sign', async () => {
    h.status = open();
    h.members.push({ id: '3', hervachti: 0 });
    expect(await foundRikma(replica(), '5', '2')).toBe('agreed');
    h.vote.mockClear();
    expect(await foundRikma(replica(), '5', '3')).toBe('not-now');
    expect(h.vote).not.toHaveBeenCalled();
  });

  it('is done once agreed or already signed, and asks the server nothing', async () => {
    h.status = open(['1', '2']);
    expect(await foundRikma(replica(), '5', '2')).toBe('done');
    h.status = { ...open([]), matured: true };
    expect(await foundRikma(replica(), '5', '2')).toBe('done');
    expect(h.register).not.toHaveBeenCalled();
  });

  it('two callers in one tab propose once', async () => {
    const r = replica({ projection: emptyState('5') });
    await Promise.all([foundRikma(r, '5', '1'), foundRikma(r, '5', '1')]);
    expect(h.propose).toHaveBeenCalledTimes(1);
  });

  it('a failed request is a later try, never a throw', async () => {
    h.propose.mockRejectedValueOnce(new Error('down'));
    expect(await foundRikma(replica({ projection: emptyState('5') }), '5', '1')).toBe('not-now');
    h.status = open();
    h.exportOk = false;
    expect(await foundRikma(replica(), '5', '2')).toBe('not-now');
  });
});
