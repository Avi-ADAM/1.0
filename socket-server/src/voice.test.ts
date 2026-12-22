import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createHmac } from 'crypto';
import { MAX_SEATS, VoiceBook, registerVoiceHandlers, voiceRoom } from './voice.js';
import { presenceRoom } from './presence.js';
import { RateLimiter } from './p2p.js';

const KEY = 'a-long-enough-test-secret';

/** Same derivation as 1.0main/src/lib/server/p2p/ticket.ts mintTicket. */
function mint(u: string, p: string, key = KEY, extra = {}): string {
  const b64 = Buffer.from(JSON.stringify({ v: 1, ...extra, u, p, exp: Date.now() + 60_000 })).toString('base64url');
  return `${b64}.${createHmac('sha256', key).update(b64).digest('base64url')}`;
}

/** Just enough of socket.io: rooms, targeted emits, and a multi-room broadcast. */
function harness(limit = 600) {
  const sockets = new Map<string, any>();
  const got: Record<string, Array<[string, any]>> = {};
  const io: any = {
    sockets: { sockets },
    to: (first: string) => {
      const rooms = [first];
      const chain = {
        to: (r: string) => (rooms.push(r), chain),
        emit: (event: string, data: any) => {
          for (const s of sockets.values()) {
            if (rooms.some((r) => s.rooms.has(r))) got[s.id].push([event, structuredClone(data)]);
          }
        }
      };
      return chain;
    }
  };
  const book = new VoiceBook();
  const limiter = new RateLimiter(limit);
  const connect = (id: string, userId?: string) => {
    const handlers = new Map<string, (...a: any[]) => void>();
    const rooms = new Set<string>([id]);
    got[id] = [];
    const socket = {
      id,
      data: { userId },
      rooms,
      on: (e: string, h: (...a: any[]) => void) => handlers.set(e, h),
      emit: (e: string, d: any) => got[id].push([e, d]),
      join: (r: string) => rooms.add(r),
      leave: (r: string) => rooms.delete(r)
    };
    sockets.set(id, socket);
    registerVoiceHandlers(io, socket as any, book, limiter);
    const ask = (e: string, data?: unknown) => new Promise<any>((resolve) => handlers.get(e)!(data, resolve));
    const tell = (e: string, data?: unknown) => handlers.get(e)!(data);
    const last = (event: string) => got[id].filter(([e]) => e === event).at(-1)?.[1];
    return { socket, ask, tell, last, handlers, got: got[id] };
  };
  return { connect, book };
}

const saved = process.env.P2P_TICKET_SECRET;
beforeEach(() => {
  process.env.P2P_TICKET_SECRET = KEY;
});
afterEach(() => {
  process.env.P2P_TICKET_SECRET = saved;
});

describe('sitting down in the kitchen', () => {
  it('a member with a ticket sits, and both the kitchen and those viewing the rikma see it', async () => {
    const { connect } = harness();
    const viewer = connect('v', '3');
    viewer.socket.join(presenceRoom('82'));
    const stranger = connect('x', '4');
    stranger.socket.join(presenceRoom('90'));
    const a = connect('a', '7');
    expect(await a.ask('voice:join', { ticket: mint('7', '82'), mic: true })).toEqual({
      ok: true,
      seats: [{ sid: 'a', uid: '7', mic: true }]
    });
    const b = connect('b', '9');
    const seats = [
      { sid: 'a', uid: '7', mic: true },
      { sid: 'b', uid: '9', mic: false }
    ];
    expect(await b.ask('voice:join', { ticket: mint('9', '82') })).toEqual({ ok: true, seats });
    expect(viewer.last('voice:roster')).toEqual({ projectId: '82', seats });
    expect(a.last('voice:roster')).toEqual({ projectId: '82', seats });
    expect(stranger.got).toEqual([]);
  });

  it("refuses someone else's ticket, a forged one, a forum's, and everyone without a secret", async () => {
    const { connect } = harness();
    const a = connect('a', '7');
    const refused = { ok: false, error: 'ticket' };
    expect(await a.ask('voice:join', { ticket: mint('9', '82') })).toEqual(refused);
    expect(await a.ask('voice:join', { ticket: mint('7', '82', 'not-the-real-secret!') })).toEqual(refused);
    expect(await a.ask('voice:join', { ticket: mint('7', '82', KEY, { k: 'forum' }) })).toEqual(refused);
    expect(await a.ask('voice:join', undefined)).toEqual(refused);
    process.env.P2P_TICKET_SECRET = '';
    expect(await a.ask('voice:join', { ticket: mint('7', '82') })).toEqual(refused);
    expect(a.socket.rooms.has(voiceRoom('82'))).toBe(false);
  });

  it('one seat per person: a second tab, or another rikma, takes over from the first', async () => {
    const { connect, book } = harness();
    const tab1 = connect('t1', '7');
    const tab2 = connect('t2', '7');
    await tab1.ask('voice:join', { ticket: mint('7', '82'), mic: true });
    await tab2.ask('voice:join', { ticket: mint('7', '82') });
    expect(tab1.last('voice:moved')).toEqual({ projectId: '82' });
    expect(tab1.socket.rooms.has(voiceRoom('82'))).toBe(false);
    expect(book.seats('82')).toEqual([{ sid: 't2', uid: '7', mic: false }]);

    await tab1.ask('voice:join', { ticket: mint('7', '90') });
    expect(tab2.last('voice:moved')).toEqual({ projectId: '82' });
    expect(book.seats('82')).toEqual([]);
    expect(book.seats('90')).toHaveLength(1);
  });

  it('sitting down again on the same socket is not a move, but the others see it as a new arrival', async () => {
    const { connect, book } = harness();
    const b = connect('b', '9');
    b.socket.join(presenceRoom('82'));
    const a = connect('a', '7');
    await a.ask('voice:join', { ticket: mint('7', '82') });
    b.got.length = 0;
    await a.ask('voice:join', { ticket: mint('7', '82'), mic: true });
    expect(a.last('voice:moved')).toBeUndefined();
    expect(b.got.map(([, d]) => d.seats.length)).toEqual([0, 1]);
    expect(book.seats('82')).toEqual([{ sid: 'a', uid: '7', mic: true }]);
  });

  it('is full at MAX_SEATS, except for someone who already has a place', async () => {
    const { connect, book } = harness();
    for (let i = 0; i < MAX_SEATS; i++) {
      await connect(`s${i}`, `${i + 1}`).ask('voice:join', { ticket: mint(`${i + 1}`, '82') });
    }
    const late = connect('late', '99');
    expect(await late.ask('voice:join', { ticket: mint('99', '82') })).toEqual({
      ok: false,
      error: 'full',
      max: MAX_SEATS
    });
    const again = connect('again', '1');
    expect((await again.ask('voice:join', { ticket: mint('1', '82') })).ok).toBe(true);
    expect(book.seats('82')).toHaveLength(MAX_SEATS);
  });

  it('a guest socket (no user) gets no voice handlers at all', () => {
    expect(harness().connect('g').handlers.size).toBe(0);
  });
});

describe('in the kitchen', () => {
  async function two(limit?: number) {
    const h = harness(limit);
    const a = h.connect('a', '7');
    const b = h.connect('b', '9');
    await a.ask('voice:join', { ticket: mint('7', '82'), mic: true });
    await b.ask('voice:join', { ticket: mint('9', '82') });
    return { ...h, a, b };
  }

  it('says when a microphone opens or closes, once', async () => {
    const { a, b } = await two();
    b.tell('voice:mic', { projectId: '82', mic: true });
    expect(a.last('voice:roster').seats[1]).toEqual({ sid: 'b', uid: '9', mic: true });
    const n = a.got.length;
    b.tell('voice:mic', { projectId: '82', mic: true });
    b.tell('voice:mic', { projectId: '82', mic: 'yes' });
    expect(a.got.length).toBe(n);
  });

  it('passes signals between two seats, stamped with the real sender', async () => {
    const { a, b } = await two();
    b.tell('voice:signal', { projectId: '82', to: 'a', from: 'forged', data: { sdp: 'x' } });
    expect(a.last('voice:signal')).toEqual({ projectId: '82', from: 'b', data: { sdp: 'x' } });
  });

  it('a viewer who did not sit down can neither signal nor be signalled', async () => {
    const { a, connect } = await two();
    const v = connect('v', '3');
    v.socket.join(presenceRoom('82'));
    v.tell('voice:signal', { projectId: '82', to: 'a', data: 1 });
    a.tell('voice:signal', { projectId: '82', to: 'v', data: 1 });
    expect(a.last('voice:signal')).toBeUndefined();
    expect(v.last('voice:signal')).toBeUndefined();
  });

  it('drops oversized signals and a flood', async () => {
    const { a, b } = await two(2);
    b.tell('voice:signal', { projectId: '82', to: 'a', data: 'x'.repeat(17 * 1024) });
    expect(a.last('voice:signal')).toBeUndefined();
    for (let i = 0; i < 5; i++) b.tell('voice:signal', { projectId: '82', to: 'a', data: i });
    expect(a.got.filter(([e]) => e === 'voice:signal').length).toBeLessThanOrEqual(2);
  });

  it('leaving, and losing the connection, both free the seat', async () => {
    const { a, b, book } = await two();
    b.tell('voice:leave', { projectId: '82' });
    expect(a.last('voice:roster').seats).toEqual([{ sid: 'a', uid: '7', mic: true }]);
    a.tell('disconnect');
    expect(book.seats('82')).toEqual([]);
  });

  it('answers "who is there" only to someone who is seen themselves', async () => {
    const { connect } = await two();
    const v = connect('v', '3');
    expect(await v.ask('voice:who', { projectId: '82' })).toEqual({ ok: false });
    v.socket.join(presenceRoom('82'));
    expect((await v.ask('voice:who', { projectId: '82' })).seats.map((s: any) => s.uid)).toEqual(['7', '9']);
  });
});
