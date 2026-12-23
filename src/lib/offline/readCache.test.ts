import { describe, it, expect, beforeEach, vi } from 'vitest';
import { get } from 'svelte/store';
import {
  __setReadCacheBackendForTests,
  askCopiesAgain,
  clearReadCache,
  recallRead,
  rememberRead,
  servedFromCache,
  type ReadCacheBackend,
  type ReadCacheRow
} from './readCache';
import {
  READ_CACHE_TTL_MS,
  isGoodAnswer,
  readCacheKey,
  servesFromCache,
  stableStringify
} from './readCachePolicy';
import { READ_QIDS } from './readQids.generated.js';
import { sendToSer } from '$lib/send/sendToSer.js';

const READ = READ_QIDS[0];
const GOOD = { data: { project: { id: '7', name: 'x' } } };

function memoryBackend(): ReadCacheBackend & { rows: Map<string, ReadCacheRow> } {
  const rows = new Map<string, ReadCacheRow>();
  let owner: string | null = null;
  return {
    rows,
    get: async (k) => rows.get(k),
    put: async (r) => void rows.set(r.key, r),
    all: async () => [...rows.values()],
    remove: async (ks) => ks.forEach((k) => rows.delete(k)),
    clear: async () => {
      rows.clear();
      owner = null;
    },
    getOwner: async () => owner,
    setOwner: async (u) => void (owner = u)
  };
}

function signIn(uid: string | null) {
  document.cookie = uid ? `id=${uid}; path=/` : 'id=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
}

let mem: ReturnType<typeof memoryBackend>;
beforeEach(() => {
  mem = memoryBackend();
  __setReadCacheBackendForTests(mem);
  signIn('9');
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('policy', () => {
  it('one key for the same args in any order, per member', () => {
    expect(readCacheKey('9', 'q', { b: 1, a: [1, { d: 2, c: 3 }] })).toBe(
      readCacheKey('9', 'q', { a: [1, { c: 3, d: 2 }], b: 1 })
    );
    expect(readCacheKey('9', 'q', {})).not.toBe(readCacheKey('10', 'q', {}));
    expect(stableStringify({ a: undefined, b: 1 })).toBe('{"b":1}');
  });

  it('keeps only clean answers', () => {
    expect(isGoodAnswer(GOOD)).toBe(true);
    expect(isGoodAnswer({ data: GOOD.data, errors: [{ message: 'x' }] })).toBe(false);
    expect(isGoodAnswer({ error: 'Unexpected response from server' })).toBe(false);
    expect(isGoodAnswer({ data: null })).toBe(false);
  });

  it('answers only a server that is not there, never a 4xx', () => {
    expect(servesFromCache({ threw: true })).toBe(true);
    for (const s of [500, 502, 503, 504]) expect(servesFromCache({ status: s })).toBe(true);
    for (const s of [200, 400, 401, 403, 404]) expect(servesFromCache({ status: s })).toBe(false);
  });
});

describe('remember / recall', () => {
  it('round-trips a read for its member', async () => {
    await rememberRead(READ, { pid: 7 }, GOOD);
    expect((await recallRead(READ, { pid: 7 }))?.data).toEqual(GOOD);
    expect(await recallRead(READ, { pid: 8 })).toBeNull();
  });

  it('never keeps a non-read qid', async () => {
    await rememberRead('definitelyNotAQid', {}, GOOD);
    expect(mem.rows.size).toBe(0);
  });

  it('a different member on the device sees nothing, and their first write wipes the old one', async () => {
    await rememberRead(READ, {}, GOOD);
    signIn('10');
    expect(await recallRead(READ, {})).toBeNull();
    await rememberRead(READ, { pid: 1 }, GOOD);
    expect([...mem.rows.values()].every((r) => r.uid === '10')).toBe(true);
    signIn('9');
    expect(await recallRead(READ, {})).toBeNull();
  });

  it('a guest keeps and gets nothing', async () => {
    signIn(null);
    await rememberRead(READ, {}, GOOD);
    expect(mem.rows.size).toBe(0);
  });

  it('a copy older than the TTL is not served', async () => {
    await rememberRead(READ, {}, GOOD);
    const row = [...mem.rows.values()][0];
    mem.rows.set(row.key, { ...row, savedAt: Date.now() - READ_CACHE_TTL_MS - 1000 });
    expect(await recallRead(READ, {})).toBeNull();
  });

  it('sign-out clears it', async () => {
    await rememberRead(READ, {}, GOOD);
    await clearReadCache();
    expect(mem.rows.size).toBe(0);
    expect(await recallRead(READ, {})).toBeNull();
  });
});

describe('sendToSer with the device cache', () => {
  const ok = (body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));

  it('keeps a good answer, then serves it when the network is gone', async () => {
    await sendToSer({ pid: 7 }, READ, 0, 0, false, ok(GOOD) as unknown as typeof fetch);
    await vi.waitFor(() => expect(mem.rows.size).toBe(1));

    const down = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    const res = await sendToSer({ pid: 7 }, READ, 0, 0, false, down as unknown as typeof fetch);
    expect(res).toEqual(GOOD);
    expect(get(servedFromCache)?.failures).toBe(1);

    await sendToSer({ pid: 7 }, READ, 0, 0, false, ok(GOOD) as unknown as typeof fetch);
    expect(get(servedFromCache)).toBeNull();
  });

  it('another read answering does not lower the banner raised for this one', async () => {
    await rememberRead(READ, {}, GOOD);
    const down = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    await sendToSer({}, READ, 0, 0, false, down as unknown as typeof fetch);
    const OTHER = READ_QIDS[1];
    await sendToSer({}, OTHER, 0, 0, false, ok(GOOD) as unknown as typeof fetch);
    expect(get(servedFromCache)?.failures).toBe(1);
  });

  describe('asking again for what is shown from a copy', () => {
    /** The server is down until `answer` is set. */
    let answer: unknown;
    const server = vi.fn(async () => {
      if (answer === undefined) throw new TypeError('Failed to fetch');
      return new Response(JSON.stringify(answer), { status: 200 });
    }) as unknown as typeof fetch;
    const read = (pid: number) => sendToSer({ pid }, READ, 0, 0, false, server);

    beforeEach(async () => {
      answer = undefined;
      await rememberRead(READ, { pid: 7 }, GOOD);
      await rememberRead(READ, { pid: 8 }, GOOD);
    });

    it('several reads failing together are one failure; each round without an answer is one more', async () => {
      await Promise.all([read(7), read(8)]);
      expect(get(servedFromCache)?.failures).toBe(1);
      expect(await askCopiesAgain()).toEqual([]);
      expect(await askCopiesAgain()).toEqual([]);
      expect(get(servedFromCache)?.failures).toBe(3);
    });

    it('an answer that changed is named, keeps the new copy, and ends the count', async () => {
      await read(7);
      await askCopiesAgain();
      answer = { data: { project: { id: '7', name: 'new' } } };
      expect(await askCopiesAgain()).toHaveLength(1);
      expect(get(servedFromCache)).toBeNull();
      await vi.waitFor(async () => expect((await recallRead(READ, { pid: 7 }))?.data).toEqual(answer));

      answer = undefined;
      await read(7);
      expect(get(servedFromCache)?.failures).toBe(1);
    });

    it('the same answer again needs no refresh', async () => {
      await read(7);
      answer = GOOD;
      expect(await askCopiesAgain()).toEqual([]);
      expect(get(servedFromCache)).toBeNull();
    });
  });

  it('serves the copy on a 502 from nginx', async () => {
    await rememberRead(READ, { pid: 7 }, GOOD);
    const bad = vi.fn(async () => new Response('<html>Bad Gateway</html>', { status: 502 }));
    expect(await sendToSer({ pid: 7 }, READ, 0, 0, false, bad as unknown as typeof fetch)).toEqual(GOOD);
  });

  it('a miss behaves as before: the error body comes back, a thrown fetch still throws', async () => {
    const err500 = vi.fn(async () => new Response(JSON.stringify({ error: 'x' }), { status: 500 }));
    expect(await sendToSer({}, READ, 0, 0, false, err500 as unknown as typeof fetch)).toEqual({ error: 'x' });
    const down = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(sendToSer({ q: 1 }, READ, 0, 0, false, down as unknown as typeof fetch)).rejects.toThrow(
      'Failed to fetch'
    );
  });

  it('a 403 is never covered by the copy', async () => {
    await rememberRead(READ, {}, GOOD);
    const forbidden = vi.fn(async () => new Response(JSON.stringify({ message: 'Forbidden' }), { status: 403 }));
    expect(await sendToSer({}, READ, 0, 0, false, forbidden as unknown as typeof fetch)).toEqual({
      message: 'Forbidden'
    });
  });

  it('isSer and cache:false bypass it', async () => {
    await rememberRead(READ, {}, GOOD);
    const down = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(sendToSer({}, READ, 0, 0, true, down as unknown as typeof fetch)).rejects.toThrow();
    await expect(
      sendToSer({}, READ, 0, 0, false, down as unknown as typeof fetch, { cache: false })
    ).rejects.toThrow();
  });
});
