import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FRESH_MS,
  KEEP_MS,
  PARTIAL_FRESH_MS,
  PATIENCE_MS,
  PUBLIC_READS,
  clearPublicReads,
  isPublicRead,
  readPublic
} from './publicReadCache';
import { qids } from '../../routes/api/send/qids.js';

const Q = '221mapOpenMissions';
const answer = (n: number) => ({ data: { openMissions: { data: [n] } } });

beforeEach(() => {
  vi.useFakeTimers();
  clearPublicReads();
});
afterEach(() => vi.useRealTimers());

describe('isPublicRead', () => {
  it('is a service read of a named list, with no variables', () => {
    expect(isPublicRead({ queId: Q, isSer: true, variables: {} })).toBe(true);
    expect(isPublicRead({ queId: Q, isSer: false, variables: {} })).toBe(false);
    expect(isPublicRead({ queId: '83levMainUserQuery', isSer: true, variables: {} })).toBe(false);
    expect(isPublicRead({ queId: Q, isSer: true, variables: { uid: '1' } })).toBe(false);
    expect(isPublicRead({ queId: null, isSer: true })).toBe(false);
  });

  it('names only reads that exist and take no variables', () => {
    for (const q of PUBLIC_READS) {
      const text = (qids as Record<string, string>)[q];
      expect(text, q).toBeTruthy();
      expect(text.trim(), q).toMatch(/^query \w+\s*\{/);
    }
  });
});

describe('readPublic', () => {
  it('asks once for everyone waiting, and not again while fresh', async () => {
    const load = vi.fn(async () => answer(1));
    const all = await Promise.all([readPublic(Q, load), readPublic(Q, load), readPublic(Q, load)]);
    expect(all).toEqual([answer(1), answer(1), answer(1)]);
    vi.advanceTimersByTime(FRESH_MS - 1);
    await readPublic(Q, load);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('asks again once it is no longer fresh', async () => {
    await readPublic(Q, async () => answer(1));
    vi.advanceTimersByTime(FRESH_MS);
    expect(await readPublic(Q, async () => answer(2))).toEqual(answer(2));
  });

  it('gives the older answer when the new one is slow, and keeps the new one for the next', async () => {
    await readPublic(Q, async () => answer(1));
    vi.advanceTimersByTime(FRESH_MS);
    let done!: (v: unknown) => void;
    const slow = readPublic(Q, () => new Promise((r) => (done = r)) as Promise<any>);
    await vi.advanceTimersByTimeAsync(PATIENCE_MS);
    expect(await slow).toEqual(answer(1));
    done(answer(2));
    await vi.advanceTimersByTimeAsync(0);
    const load = vi.fn();
    expect(await readPublic(Q, load)).toEqual(answer(2));
    expect(load).not.toHaveBeenCalled();
  });

  it('gives the older answer when the new one fails or is empty', async () => {
    await readPublic(Q, async () => answer(1));
    vi.advanceTimersByTime(FRESH_MS);
    expect(await readPublic(Q, async () => Promise.reject(new Error('down')))).toEqual(answer(1));
    expect(await readPublic(Q, async () => ({ errors: [{}] }))).toEqual(answer(1));
  });

  it('does not stand in with an answer that is too old', async () => {
    await readPublic(Q, async () => answer(1));
    vi.advanceTimersByTime(KEEP_MS + 1);
    await expect(readPublic(Q, async () => Promise.reject(new Error('down')))).rejects.toThrow('down');
  });

  it('throws when there is nothing to stand in, and asks again next time', async () => {
    await expect(readPublic(Q, async () => Promise.reject(new Error('down')))).rejects.toThrow('down');
    expect(await readPublic(Q, async () => answer(3))).toEqual(answer(3));
  });

  it('keeps an answer with errors in it only briefly', async () => {
    await readPublic(Q, async () => ({ ...answer(1), errors: [{ message: 'Forbidden access' }] }));
    vi.advanceTimersByTime(PARTIAL_FRESH_MS);
    expect(await readPublic(Q, async () => answer(2))).toEqual(answer(2));
  });
});
