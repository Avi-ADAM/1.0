import { describe, it, expect, vi } from 'vitest';

vi.mock('$lib/server/deal/partsReceived.js', () => ({ settlePartsFromSplit: vi.fn(async () => []) }));

import { transact, stateOf, roleOf, type HalukaTransfer } from './transfer';
import { transferNotices } from './transferNotices';
import { applyEvent, createTransfer, defaultClocks, type TransferState } from '$lib/money/transfer/state';
import { actsFor, eventFor, viewOf } from '$lib/money/transfer/view';

const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 10, 30);

/** A fake Strapi holding one Haluka, recording every mutation. */
function fakeStrapi(opts: { stored?: TransferState | null; senderconf?: boolean; confirmed?: boolean; timegrama?: string | null } = {}) {
  const mutations: string[] = [];
  let stored = opts.stored ?? null;
  let confirmed = !!opts.confirmed;
  const exec = vi.fn(async (q: string) => {
    if (q.trim().startsWith('mutation')) {
      mutations.push(q);
      if (q.includes('createHaluka')) return { data: { createHaluka: { data: { id: '99' } } } };
      if (q.includes('createTimegrama')) return { data: { createTimegrama: { data: { id: '500' } } } };
      return { data: {} };
    }
    return {
      data: {
        haluka: {
          data: {
            id: '7',
            attributes: {
              amount: 1000,
              confirmed,
              senderconf: !!opts.senderconf,
              createdAt: new Date(T0).toISOString(),
              transferStatus: stored?.status ?? null,
              transfer: stored,
              entryCurrency: null,
              entryRate: null,
              usersend: { data: { id: '1' } },
              userrecive: { data: { id: '2' } },
              matbea: { data: null },
              tosplit: { data: { id: '30' } },
              timegrama: opts.timegrama ? { data: { id: opts.timegrama, attributes: { done: false } } } : { data: null },
              project: { data: { id: '5', attributes: { projectName: 'R', restime: 'feh', currencyCode: 'ILS' } } }
            }
          }
        }
      }
    };
  });
  const qids: string[] = [];
  const runQid = vi.fn(async (qid: string) => {
    qids.push(qid);
    if (qid === '155getHalukaForReceive') {
      return {
        data: {
          haluka: {
            data: {
              id: '7',
              attributes: {
                confirmed,
                userrecive: { data: { id: '2' } },
                tosplit: { data: { id: '30', attributes: { halukas: { data: [{ id: '7', attributes: { confirmed } }] }, hervachti: [] } } }
              }
            }
          }
        }
      };
    }
    if (qid === '71.6confirmHaluka') confirmed = true;
    return { data: {} };
  });
  return { exec, runQid, mutations, qids, setStored: (s: TransferState) => (stored = s) };
}

describe('stateOf — reading a Haluka that predates the clock', () => {
  const base: HalukaTransfer = {
    id: '7', amount: 1000, senderId: '1', receiverId: '2', projectId: '5', projectName: 'R', restime: 'feh',
    currency: 'ILS', tosplitId: '30', matbeaId: null, entryCurrency: null, entryRate: null, confirmed: false,
    senderconf: false, createdAt: T0, timegramaId: null, timegramaDone: false, stored: null
  };
  it('untouched ⇒ due; marked sent ⇒ sent with a receipt clock from now; received ⇒ settled', () => {
    expect(stateOf(base, T0 + DAY).status).toBe('due');
    const sent = stateOf({ ...base, senderconf: true }, T0 + 5 * DAY);
    expect(sent.status).toBe('sent');
    expect(sent.clock?.until).toBe(T0 + 5 * DAY + 2 * DAY);
    expect(stateOf({ ...base, confirmed: true }, T0).status).toBe('settled');
  });
  it('the side is read off the Haluka, never passed in', () => {
    expect(roleOf(base, '1')).toBe('sender');
    expect(roleOf(base, '2')).toBe('receiver');
    expect(roleOf(base, '3')).toBeNull();
  });
});

describe('transact', () => {
  it('"sent" writes the state, opens the receipt clock, and does not settle', async () => {
    const f = fakeStrapi();
    const r = await transact({ exec: f.exec, runQid: f.runQid }, '7', { type: 'sent', by: 'sender' }, T0 + DAY);
    expect(r.state.status).toBe('sent');
    expect(f.mutations.some((m) => m.includes('updateHaluka') && m.includes('transferStatus: sent') && m.includes('senderconf: true'))).toBe(true);
    expect(f.mutations.some((m) => m.includes('createTimegrama') && m.includes('"haluka"'))).toBe(true);
    expect(f.qids).not.toContain('71.6confirmHaluka');
  });

  it('settling runs the shared receipt exactly once, and never writes `confirmed` itself', async () => {
    const f = fakeStrapi({ senderconf: true, timegrama: '500' });
    const r = await transact({ exec: f.exec, runQid: f.runQid }, '7', { type: 'received', by: 'receiver', amount: 1000 }, T0 + DAY);
    expect(r.state.status).toBe('settled');
    expect(f.qids.filter((q) => q === '71.6confirmHaluka')).toHaveLength(1);
    expect(f.mutations.some((m) => m.includes('updateHaluka') && /confirmed:/.test(m))).toBe(false);
    // the running clock is closed
    expect(f.mutations.some((m) => m.includes('updateTimegrama') && m.includes('done: true'))).toBe(true);
  });

  it('"received 0" keeps it open (short), with no receipt run', async () => {
    const f = fakeStrapi({ senderconf: true });
    const r = await transact({ exec: f.exec, runQid: f.runQid }, '7', { type: 'received', by: 'receiver', amount: 0 }, T0 + DAY);
    expect(r.state.status).toBe('short');
    expect(f.qids).not.toContain('71.6confirmHaluka');
  });

  it('a top-up leg is created in the same split, pointing back at this one', async () => {
    const clocks = defaultClocks(2 * DAY);
    let s = createTransfer(1000, T0, clocks);
    s = applyEvent(s, { type: 'sent', by: 'sender' }, T0 + DAY, clocks).state;
    s = applyEvent(s, { type: 'received', by: 'receiver', amount: 700 }, T0 + DAY, clocks).state;
    const f = fakeStrapi({ stored: s, senderconf: true });
    const r = await transact({ exec: f.exec, runQid: f.runQid }, '7', { type: 'willTopUp', by: 'sender' }, T0 + DAY + 1);
    expect(r.topUps).toEqual([{ id: '99', amount: 300 }]);
    const create = f.mutations.find((m) => m.includes('createHaluka'))!;
    expect(create).toContain('topUpOf: "7"');
    expect(create).toContain('tosplit: "30"');
    expect(create).toContain('amount: 300');
    expect(create).toContain('transferStatus: due');
  });

  it('an act the state does not allow writes nothing', async () => {
    const f = fakeStrapi();
    await expect(
      transact({ exec: f.exec, runQid: f.runQid }, '7', { type: 'willTopUp', by: 'sender' }, T0)
    ).rejects.toThrow(/wrong_status/);
    expect(f.mutations).toHaveLength(0);
  });
});

describe('view', () => {
  const clocks = defaultClocks(DAY);
  it('never offers a reject — the receiver\'s "nothing" is a report of 0', () => {
    const s = applyEvent(createTransfer(100, T0, clocks), { type: 'sent', by: 'sender' }, T0, clocks).state;
    expect(actsFor(s, 'receiver')).toEqual(['receivedFull', 'notYet', 'receivedPartial', 'receivedNone']);
    expect(eventFor(s, 'receiver', 'receivedNone')).toEqual({ type: 'received', by: 'receiver', amount: 0, why: undefined });
    expect(actsFor(s, 'sender')).toEqual([]);
  });
  it('refuses an act this side may not take now', () => {
    const s = createTransfer(100, T0, clocks);
    expect(() => eventFor(s, 'receiver', 'sent')).toThrow();
    expect(viewOf(s, 'sender', T0).acts).toEqual(['sent']);
  });
});

describe('transferNotices', () => {
  const clocks = defaultClocks(DAY);
  const base = { projectId: 5, projectName: 'R', currency: 'ILS', senderId: 1, receiverId: 2, topUps: [] };
  const sent = applyEvent(createTransfer(100, T0, clocks), { type: 'sent', by: 'sender' }, T0, clocks).state;

  it('"sent" asks the receiver, in three languages', () => {
    const [n] = transferNotices({ ...base, event: { type: 'sent', by: 'sender' }, before: createTransfer(100, T0, clocks), after: sent });
    expect(n.to).toEqual({ userIds: [2] });
    expect(n.intent).toBe('consent');
    for (const part of [n.title, n.body]) for (const l of ['he', 'en', 'ar'] as const) expect(part[l]?.trim()).toBeTruthy();
  });

  it('a short report asks the sender; silence on the receipt tells both', () => {
    const short = applyEvent(sent, { type: 'received', by: 'receiver', amount: 0 }, T0, clocks).state;
    const [n] = transferNotices({ ...base, event: { type: 'received', by: 'receiver', amount: 0 }, before: sent, after: short });
    expect(n.to).toEqual({ userIds: [1] });
    const matured = applyEvent(sent, { type: 'clock', kind: 'receipt' }, T0 + DAY, clocks).state;
    const both = transferNotices({ ...base, event: { type: 'clock', kind: 'receipt' }, before: sent, after: matured });
    expect(both.map((x) => x.to)).toEqual([{ userIds: [2] }, { userIds: [1] }]);
  });

  it('uses the platform words only', () => {
    const all = transferNotices({ ...base, event: { type: 'sent', by: 'sender' }, before: createTransfer(100, T0, clocks), after: sent });
    const text = all.map((n) => [n.title, n.body].map((p) => `${p.he} ${p.en} ${p.ar}`).join(' ')).join(' ');
    expect(text).not.toMatch(/ריקמה|FreeMate|\bweave\b|\btissue\b|نسيج/);
  });
});
