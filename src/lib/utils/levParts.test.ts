import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';

vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$lib/client/actionClient', () => ({ executeAction: vi.fn(async () => ({ success: true })) }));
vi.mock('$lib/stores/platformStore', () => ({ resolvePlatformIdentity: vi.fn() }));

import { LEV_BASE_PART, LEV_PARTS, mergeLevParts } from './levParts.js';
import { fetchLevParts } from './levGraphQLQueries.js';
import { clearAllData, initializeLevData } from './levDataLoader';
import { dataMode, levCopy, loadSnapshot, projectsStore, saveSnapshot, getSnapshotVersion } from '$lib/stores/levStores';

const user = (attributes: Record<string, unknown>) => ({
  data: { usersPermissionsUser: { data: { id: '1', attributes } } }
});
const rikmas = (...rows: [string, Record<string, unknown>][]) => ({
  data: rows.map(([id, attributes]) => ({ id, attributes }))
});
const BASE = user({
  username: 'dana',
  projects_1s: rikmas(
    ['7', { projectName: 'seven', user_1s: { data: [] } }],
    ['8', { projectName: 'eight', user_1s: { data: [] } }]
  )
});

type Reply = { status?: number; body?: unknown } | Error;
let asked: string[];
/** What the server says per qid; a list is one answer per ask. */
let replies: Record<string, Reply | Reply[]>;

beforeEach(() => {
  // The shared setup's localStorage forgets everything; the saved copy needs one that keeps.
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k)
  });
  clearAllData();
  asked = [];
  replies = {};
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: { body: string }) => {
      const qid = JSON.parse(init.body).data.queId as string;
      asked.push(qid);
      const set = replies[qid];
      const reply = (Array.isArray(set) ? set.shift() : set) ?? {
        body: qid === LEV_BASE_PART ? BASE : user({})
      };
      if (reply instanceof Error) throw reply;
      return new Response(JSON.stringify(reply.body ?? {}), { status: reply.status ?? 200 });
    })
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('mergeLevParts', () => {
  it('adds what each part says about a rikma, and keeps the base order', () => {
    const merged = mergeLevParts({
      '83levPartCandidates': user({ projects_1s: rikmas(['8', { asks: 'a8' }], ['7', { asks: 'a7' }]) }),
      [LEV_BASE_PART]: BASE,
      '83levPartSales': user({ sheiruts: 'mine', projects_1s: rikmas(['7', { sheiruts: 's7' }]) })
    });
    const { attributes } = merged.data.usersPermissionsUser.data;
    expect(attributes.username).toBe('dana');
    expect(attributes.sheiruts).toBe('mine');
    expect(attributes.projects_1s.data).toEqual([
      { id: '7', attributes: { projectName: 'seven', user_1s: { data: [] }, asks: 'a7', sheiruts: 's7' } },
      { id: '8', attributes: { projectName: 'eight', user_1s: { data: [] }, asks: 'a8' } }
    ]);
    expect(merged.errors).toBeUndefined();
  });

  it('does not write into the answers it was given', () => {
    const before = JSON.stringify(BASE);
    mergeLevParts({ [LEV_BASE_PART]: BASE, x: user({ y: 1, projects_1s: rikmas(['7', { z: 1 }]) }) });
    expect(JSON.stringify(BASE)).toBe(before);
  });

  it('has no user without the base part, and carries errors', () => {
    const merged = mergeLevParts({ x: { ...user({ y: 1 }), errors: [{ message: 'no' }] } });
    expect(merged.data.usersPermissionsUser.data).toBeNull();
    expect(merged.errors).toEqual([{ message: 'no' }]);
  });
});

describe('fetchLevParts', () => {
  it('asks for every part once', async () => {
    await fetchLevParts('1', 'he');
    expect([...asked].sort()).toEqual(Object.keys(LEV_PARTS).sort());
  });

  it('asks again for a part the server did not manage, and only for it', async () => {
    replies['83levPartSales'] = [{ status: 504 }, { body: user({ sheiruts: 'late' }) }];
    const res = await fetchLevParts('1', 'he');
    expect(res.data.usersPermissionsUser.data.attributes.sheiruts).toBe('late');
    expect(asked.filter((q) => q === '83levPartSales')).toHaveLength(2);
    expect(asked).toHaveLength(Object.keys(LEV_PARTS).length + 1);
  });

  it('gives nothing rather than an answer with a part missing', async () => {
    replies['83levPartSales'] = [{ status: 504 }, { status: 504 }];
    await expect(fetchLevParts('1', 'he')).rejects.toThrow('504');
  });

  it('does not repeat a refusal', async () => {
    replies['83levPartVotes'] = { status: 401 };
    await expect(fetchLevParts('1', 'he')).rejects.toThrow('401');
    expect(asked.filter((q) => q === '83levPartVotes')).toHaveLength(1);
  });

  it('asks an older server for 83 itself', async () => {
    for (const qid of Object.keys(LEV_PARTS)) replies[qid] = { status: 400 };
    replies['83levMainUserQuery'] = { body: user({ username: 'whole' }) };
    const onPart = vi.fn();
    const res = await fetchLevParts('1', 'he', onPart);
    expect(res.data.usersPermissionsUser.data.attributes.username).toBe('whole');
    expect(onPart).not.toHaveBeenCalled();
  });
});

describe('initializeLevData', () => {
  const saved = (timestamp: number) =>
    saveSnapshot({
      version: getSnapshotVersion(),
      timestamp,
      data: {
        user: null, projects: [{ id: 'old' } as any], pends: [], mtaha: [], fiapp: [], asked: [],
        askedResources: [], suggestions: [], pmashes: [], wegets: [], halukas: [], welcome: [],
        transfers: [], decisions: [], resourceSuggestions: [], sheirutp: [], sales: [], purchases: [],
        wishOffers: []
      }
    });
  const ids = () => get(projectsStore).map((p) => p.id);

  it('says nothing about a copy once the server has answered', async () => {
    saved(1000);
    const load = initializeLevData('1', '', 'he');
    expect(get(levCopy)).toEqual({ savedAt: 1000, failures: 0 });
    await load;
    expect(get(levCopy)).toBeNull();
    expect(ids()).toEqual(['7', '8']);
  });

  it('keeps the saved copy whole, and says since when, when one part fails', async () => {
    saved(1000);
    replies['83levPartSales'] = { status: 504 };
    await initializeLevData('1', '', 'he');
    expect(get(levCopy)).toEqual({ savedAt: 1000, failures: 1 });
    expect(ids()).toEqual(['old']);
    expect(loadSnapshot()?.timestamp).toBe(1000);
  });

  it('counts the failures in a row, and starts over once the server answers', async () => {
    saved(1000);
    replies['83levPartSales'] = { status: 504 };
    await initializeLevData('1', '', 'he');
    await initializeLevData('1', '', 'he');
    expect(get(levCopy)).toEqual({ savedAt: 1000, failures: 2 });

    replies = {};
    await initializeLevData('1', '', 'he');
    expect(get(levCopy)).toBeNull();

    replies['83levPartSales'] = { status: 504 };
    await initializeLevData('1', '', 'he');
    expect(get(levCopy)?.failures).toBe(1);
  });

  it('asking again leaves what the member did meanwhile on screen', async () => {
    saved(1000);
    replies['83levPartSales'] = { status: 504 };
    await initializeLevData('1', '', 'he');
    projectsStore.set([]); // she answered the card
    await initializeLevData('1', '', 'he');
    expect(ids()).toEqual([]);
  });

  it('a first visit shows what has arrived, and says when the rest did not', async () => {
    replies['83levPartSales'] = { status: 504 };
    await expect(initializeLevData('1', '', 'he')).rejects.toThrow('504');
    expect(ids()).toEqual(['7', '8']);
    expect(get(dataMode)).toBe('partial');
    expect(get(levCopy)).toEqual({ savedAt: null, failures: 1 });
    expect(loadSnapshot()).toBeNull();
  });

  it('a first visit where nothing arrived stays empty', async () => {
    for (const qid of Object.keys(LEV_PARTS)) replies[qid] = { status: 504 };
    await expect(initializeLevData('1', '', 'he')).rejects.toThrow('504');
    expect(get(dataMode)).toBe('none');
    expect(get(levCopy)).toBeNull();
  });
});
