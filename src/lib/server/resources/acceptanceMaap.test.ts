import { describe, expect, it, vi } from 'vitest';
import { acceptanceMaapKey, ensureAcceptanceMaap, withKeyLock } from './acceptanceMaap';

/**
 * A tiny Strapi double that holds maap rows and answers the two lookups the
 * helper uses the way the real filters do. Each call yields to the event loop
 * first, so concurrent callers really interleave, as they did on 2026-07-15.
 */
function fakeStrapi() {
  const rows: Array<{ id: string; project: string; sp?: string; om?: string; name: string; archived: boolean; acceptance: boolean }> = [];
  let nextId = 58;
  const run = vi.fn(async (qid: string, vars: any) => {
    await new Promise((r) => setTimeout(r, 1));
    if (qid === 'mrFindOpenAcceptanceMaap') {
      const hit = rows.find((m) => m.project === vars.pid && m.sp === vars.spId && m.om === vars.omId && !m.archived);
      return { data: { maaps: { data: hit ? [{ id: hit.id }] : [] } } };
    }
    if (qid === 'mrFindOpenSelfAcceptanceMaap') {
      const hit = rows.find(
        (m) => m.project === vars.pid && m.sp === vars.spId && !m.om && m.acceptance && m.name === vars.name && !m.archived
      );
      return { data: { maaps: { data: hit ? [{ id: hit.id }] : [] } } };
    }
    if (qid === '141createMaap') {
      const d = vars.data;
      const id = String(nextId++);
      rows.push({
        id,
        project: d.project,
        sp: d.sp,
        om: d.open_mashaabim,
        name: d.name,
        archived: false,
        acceptance: d.isAcceptanceMaap === true,
      });
      return { data: { createMaap: { data: { id } } } };
    }
    throw new Error(`unexpected qid ${qid}`);
  });
  return { run, rows };
}

const oneOff = { projectId: '52', spId: '55', openMashaabimId: '900', name: 'דמי ניהול חודשיים' };

describe('ensureAcceptanceMaap', () => {
  it('seven concurrent acceptances of one resource leave one open maap', async () => {
    const { run, rows } = fakeStrapi();
    const results = await Promise.all(Array.from({ length: 7 }, () => ensureAcceptanceMaap(run, oneOff)));

    expect(rows).toHaveLength(1);
    expect(new Set(results.map((r) => r.maapId))).toEqual(new Set([rows[0].id]));
    expect(results.filter((r) => !r.reused)).toHaveLength(1);
    expect(rows[0]).toMatchObject({ sp: '55', om: '900', acceptance: true });
  });

  it('returns the open maap a caller in another process already created', async () => {
    const { run, rows } = fakeStrapi();
    rows.push({ id: '58', project: '52', sp: '55', om: '900', name: oneOff.name, archived: false, acceptance: false });

    const res = await ensureAcceptanceMaap(run, oneOff);

    expect(res).toEqual({ maapId: '58', reused: true });
    expect(run).not.toHaveBeenCalledWith('141createMaap', expect.anything());
  });

  it('opens a new one once the earlier maap was closed', async () => {
    const { run, rows } = fakeStrapi();
    rows.push({ id: '58', project: '52', sp: '55', om: '900', name: oneOff.name, archived: true, acceptance: true });

    const res = await ensureAcceptanceMaap(run, oneOff);

    expect(res.reused).toBe(false);
    expect(rows.filter((m) => !m.archived)).toHaveLength(1);
  });

  it('a different giver of the same resource gets their own maap', async () => {
    const { run, rows } = fakeStrapi();
    await Promise.all([ensureAcceptanceMaap(run, oneOff), ensureAcceptanceMaap(run, { ...oneOff, spId: '56' })]);
    expect(rows.map((m) => m.sp).sort()).toEqual(['55', '56']);
  });

  it('a self-proposal (no open resource) is keyed by Sp and name, and ignores maaps not marked as acceptance', async () => {
    const { run, rows } = fakeStrapi();
    // A recurring cycle maap of the same Sp — not an acceptance, must not be reused.
    rows.push({ id: '40', project: '52', sp: '55', name: oneOff.name, archived: false, acceptance: false });
    const self = { projectId: '52', spId: '55', name: oneOff.name };

    const [a, b] = await Promise.all([ensureAcceptanceMaap(run, self), ensureAcceptanceMaap(run, self)]);

    expect(a.maapId).toBe(b.maapId);
    expect(a.maapId).not.toBe('40');
    expect(rows.filter((m) => m.acceptance)).toHaveLength(1);
  });

  it('a failed lookup throws instead of creating blind', async () => {
    const run = vi.fn(async (qid: string) => {
      if (qid === '141createMaap') return { data: { createMaap: { data: { id: '1' } } } };
      throw new Error('strapi down');
    });
    await expect(ensureAcceptanceMaap(run, oneOff)).rejects.toThrow('strapi down');
    expect(run).not.toHaveBeenCalledWith('141createMaap', expect.anything());
  });
});

describe('withKeyLock', () => {
  it('runs same-key calls one after another and keeps going after a failure', async () => {
    const order: string[] = [];
    const slow = (tag: string, fail = false) => async () => {
      order.push(`${tag}:start`);
      await new Promise((r) => setTimeout(r, 2));
      order.push(`${tag}:end`);
      if (fail) throw new Error(tag);
      return tag;
    };
    const results = await Promise.allSettled([withKeyLock('k', slow('a', true)), withKeyLock('k', slow('b'))]);
    expect(order).toEqual(['a:start', 'a:end', 'b:start', 'b:end']);
    expect(results[1]).toEqual({ status: 'fulfilled', value: 'b' });
  });

  it('keys an open resource and a self-proposal apart', () => {
    expect(acceptanceMaapKey(oneOff)).not.toBe(acceptanceMaapKey({ ...oneOff, openMashaabimId: null }));
  });
});
