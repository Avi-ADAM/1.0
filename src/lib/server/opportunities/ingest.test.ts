import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BATCH_MAX,
  DAILY_CAP,
  ingestOpportunities,
  listOpportunities,
  resetReadiness,
  shapeDiscoveryPrefs,
  type Exec
} from './ingest';

const NOW = Date.parse('2026-12-10T10:00:00Z');

/** A fake Strapi: one table, unique contentKey, like the real schema. */
function fakeStrapi(opts: { deployed?: boolean; alreadyToday?: number } = {}) {
  const rows: { id: string; data: any }[] = [];
  const calls: string[] = [];
  const exec: Exec = vi.fn(async (qid: string, v: any) => {
    calls.push(qid);
    switch (qid) {
      case 'opportunitiesSchema':
        if (opts.deployed === false) throw new Error('Cannot query field "opportunities" on type "Query"');
        return { data: { opportunities: { data: [] } } };
      case 'opportunityCountSince':
        return { data: { opportunities: { meta: { pagination: { total: opts.alreadyToday ?? 0 } } } } };
      case 'opportunityByKeys': {
        const hit = rows.find((r) => r.data.contentKey === v.contentKey || (r.data.urlKey && r.data.urlKey === v.urlKey));
        return { data: { opportunities: { data: hit ? [{ id: hit.id, attributes: {} }] : [] } } };
      }
      case 'opportunityCreate': {
        if (rows.some((r) => r.data.contentKey === v.data.contentKey)) throw new Error('This attribute must be unique');
        const id = String(rows.length + 1);
        rows.push({ id, data: v.data });
        return { data: { createOpportunity: { data: { id } } } };
      }
      case 'myOpportunities':
        return {
          data: {
            opportunities: {
              data: rows
                .filter((r) => r.data.importedBy === v.uid)
                .map((r) => ({ id: r.id, attributes: { ...r.data, budgetMin: r.data.budgetMin } }))
            }
          }
        };
    }
    throw new Error(`unexpected ${qid}`);
  });
  return { exec, rows, calls };
}

const META = { source: 'agent' as const, agentName: 'Stav' };

beforeEach(() => resetReadiness());

describe('ingestOpportunities', () => {
  it('stores a found opportunity as a private, unverified note of the caller', async () => {
    const s = fakeStrapi();
    const r = await ingestOpportunities(
      '7',
      [{ url: 'https://example.org/post/1', title: 'Need a mobile developer', excerpt: 'equity offered' }],
      META,
      s.exec,
      NOW
    );
    expect(r.ok && r.created).toBe(1);
    const row = s.rows[0].data;
    expect(row).toMatchObject({
      importedBy: '7',
      visibility: 'private',
      trust: 'unverified',
      contactPolicy: 'via_source_only',
      status: 'new',
      source: 'agent',
      agentName: 'Stav',
      compensation: 'equity'
    });
  });

  it('what the member pasted themselves is their own word', async () => {
    const s = fakeStrapi();
    await ingestOpportunities('7', [{ title: 'From a friend' }], { source: 'paste' }, s.exec, NOW);
    expect(s.rows[0].data.trust).toBe('self');
  });

  it('the same page reported twice is one row', async () => {
    const s = fakeStrapi();
    await ingestOpportunities('7', [{ url: 'https://x.org/a?utm_source=1', title: 'A' }], META, s.exec, NOW);
    const r = await ingestOpportunities('7', [{ url: 'https://x.org/a', title: 'A, reworded' }], META, s.exec, NOW);
    expect(r.ok && r.results[0]).toMatchObject({ status: 'duplicate', id: '1' });
    expect(s.rows).toHaveLength(1);
  });

  it('a race on the unique key reads as a duplicate, not an error', async () => {
    const s = fakeStrapi();
    await ingestOpportunities('7', [{ title: 'Same' }], META, s.exec, NOW);
    // The other request's row is not visible to the lookup yet; the unique key still holds.
    const exec: Exec = async (qid, v) =>
      qid === 'opportunityByKeys' ? { data: { opportunities: { data: [] } } } : s.exec(qid, v);
    const second = await ingestOpportunities('7', [{ title: 'Same' }], META, exec, NOW);
    expect(second.ok && second.results[0]).toMatchObject({ status: 'duplicate', id: null });
    expect(s.rows).toHaveLength(1);
  });

  it('keeps each item\'s own verdict in a batch', async () => {
    const s = fakeStrapi();
    const r = await ingestOpportunities(
      '7',
      [{ title: 'One' }, {}, { title: 'Two', url: 'javascript:x' }, { title: 'One' }],
      META,
      s.exec,
      NOW
    );
    expect(r.ok && r.results.map((x) => x.status)).toEqual(['created', 'invalid', 'invalid', 'duplicate']);
  });

  it('stops at the daily cap and says which items waited', async () => {
    const s = fakeStrapi({ alreadyToday: DAILY_CAP - 1 });
    const r = await ingestOpportunities('7', [{ title: 'A' }, { title: 'B' }], META, s.exec, NOW);
    expect(r.ok && r.results.map((x) => x.status)).toEqual(['created', 'overQuota']);
    expect(r.ok && r.remainingToday).toBe(0);
  });

  it('refuses an empty or oversized request before touching Strapi', async () => {
    const s = fakeStrapi();
    expect(await ingestOpportunities('7', [], META, s.exec, NOW)).toMatchObject({ ok: false, code: 'EMPTY' });
    const many = Array.from({ length: BATCH_MAX + 1 }, (_, i) => ({ title: `t${i}` }));
    expect(await ingestOpportunities('7', many, META, s.exec, NOW)).toMatchObject({ ok: false, code: 'TOO_MANY' });
    expect(s.calls).toEqual([]);
  });

  it('says "not deployed yet" instead of failing while the collection is missing', async () => {
    const s = fakeStrapi({ deployed: false });
    expect(await ingestOpportunities('7', [{ title: 'A' }], META, s.exec, NOW)).toMatchObject({
      ok: false,
      code: 'NOT_READY'
    });
  });
});

describe('listOpportunities', () => {
  it('reads only the caller\'s rows, shaped', async () => {
    const s = fakeStrapi();
    await ingestOpportunities('7', [{ title: 'Mine', budgetMin: 100, currency: 'ils' }], META, s.exec, NOW);
    await ingestOpportunities('8', [{ title: 'Theirs' }], META, s.exec, NOW);
    const r = await listOpportunities('7', 10, s.exec, NOW);
    expect(r.ok && r.rows.map((x) => x.title)).toEqual(['Mine']);
    expect(r.ok && r.rows[0].budget).toEqual({ min: 100, max: null, currency: 'ILS' });
  });
});

describe('shapeDiscoveryPrefs', () => {
  it('null mode reads as off; nothing stored reads as null', () => {
    expect(shapeDiscoveryPrefs({ discoveryPrefs: { data: [] } })).toBeNull();
    expect(shapeDiscoveryPrefs({ discoveryPrefs: { data: [{ attributes: { mode: null, seeking: 'a dev' } }] } })).toMatchObject({
      mode: 'off',
      seeking: 'a dev',
      maxPerWeek: 5
    });
  });
});
