// A customer or a candidate signs in a rikma they are not a member of. The
// relay takes members only, so their event keeps its old path — the mirror.

import { describe, it, expect, vi, beforeEach } from 'vitest';

const EVENT = { id: 'e1', action: 'sale.record' };
const h = vi.hoisted(() => ({
  publish: vi.fn(),
  epoch: -1,
  mirror: vi.fn(async (..._a: any[]) => ({ ok: true }) as any)
}));

vi.mock('$app/environment', () => ({ browser: true }));
vi.mock('$lib/space/spaceStore.svelte', () => ({
  spaceSyncEnabled: () => true,
  openSpace: () => ({
    state: { epoch: h.epoch },
    hydrate: async () => {},
    publish: h.publish,
    publishSealed: h.publish
  })
}));
vi.mock('$lib/crypto/identity', () => ({ ensureIdentity: async (userId: string) => ({ userId }) }));
vi.mock('$lib/consent/publish', () => ({ ensurePubkeyRegistered: async () => {}, mirrorSignedEvent: h.mirror }));

const { signActionShadow } = await import('./shadowSign');
const spec = { action: 'sale.record', subjectType: 'project', subjectIdParam: 'projectId' } as any;
const sign = () => signActionShadow('9', spec, { projectId: '5' });

beforeEach(() => {
  h.epoch = -1;
  h.publish.mockReset();
  h.mirror.mockClear();
});

describe('signing in a rikma I am not a member of', () => {
  it('a member-only refusal sends the same signed event to the mirror', async () => {
    h.publish.mockResolvedValue({ ok: false, reason: 'http_403', event: EVENT });
    expect(await sign()).toEqual({ ok: true, event: EVENT });
    expect(h.mirror).toHaveBeenCalledWith(EVENT);
  });

  it('any other failure waits for the next sync, and an encrypted event never goes out plain', async () => {
    h.publish.mockResolvedValue({ ok: false, reason: 'http_503', event: EVENT });
    expect((await sign()).ok).toBe(false);
    h.publish.mockResolvedValue({ ok: false, reason: 'http_403', event: EVENT });
    h.epoch = 0;
    expect((await sign()).ok).toBe(false);
    expect(h.mirror).not.toHaveBeenCalled();
  });
});
