import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { env } = vi.hoisted(() => ({ env: {} as Record<string, string> }));
vi.mock('$env/dynamic/private', () => ({ env }));

import { cleanInput, newProspect } from '$lib/growth/prospect';
import { identityKeys } from '$lib/growth/dedupe';
import { fileRepository, hashKeys, memoryRepository, setGrowthRepositoryForTests } from './repo';
import { checkGrowthOperator } from './operator';
import { strapiRepository, toStrapi } from './strapiRepo';
import { draftOutreach, researchProspect } from './agent';
import { growthConfigs } from '../actions/configs/growth';

const NOW = '2026-11-20T10:00:00.000Z';

function make(name: string, over: Record<string, string> = {}) {
  const c = cleanInput({ name, ...over }, 'u1', NOW);
  if (!c.ok) throw new Error('fixture');
  return newProspect(c.value, hashKeys(identityKeys(c.value)), 'u1', NOW);
}

describe('file repository', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'growth-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('survives a new process and serialises concurrent updates', async () => {
    const repo = fileRepository(dir);
    const p = make('A', { email: 'a@a.co' });
    await repo.insert([p]);
    await Promise.all(
      Array.from({ length: 20 }, (_, i) => repo.update(p.id, (x) => ({ ...x, notes: `${x.notes ?? ''}${i},` })))
    );
    const again = fileRepository(dir);
    const back = await again.get(p.id);
    expect(back?.notes?.split(',').filter(Boolean)).toHaveLength(20);
    expect(JSON.parse(readFileSync(join(dir, 'prospects.json'), 'utf8')).version).toBe(1);
  });

  it('keeps identity keys hashed, never the email in clear', async () => {
    const repo = fileRepository(dir);
    await repo.insert([make('A', { email: 'secret@a.co' })]);
    const keys = [...(await repo.knownKeys())];
    expect(keys.join()).not.toContain('secret');
    expect(keys).toContain(hashKeys(['email:secret@a.co'])[0]);
  });
});

/** A tiny in-memory stand-in for Strapi's growthProspects GraphQL, qid by qid. */
function fakeStrapi() {
  const rows: { id: number; attributes: Record<string, any> }[] = [];
  let seq = 0;
  const page = (list: typeof rows, start: number, limit: number) => ({ data: { growthProspects: { data: list.slice(start, start + limit) } } });
  const execute = vi.fn(async (qid: string, v: any) => {
    switch (qid) {
      case 'growthProspects':
      case 'growthProspectKeys':
        return page(rows.filter((r) => r.attributes.rikmaId == null), v.start, v.limit);
      case 'growthRikmaProspects':
      case 'growthRikmaProspectKeys':
        return page(rows.filter((r) => r.attributes.rikmaId === v.rikmaId), v.start, v.limit);
      case 'growthProspectByUid':
        return page(rows.filter((r) => r.attributes.uid === v.uid), 0, 1);
      case 'growthProspectCreate':
        rows.push({ id: ++seq, attributes: structuredClone(v.data) });
        return { data: { createGrowthProspect: { data: { id: String(seq) } } } };
      case 'growthProspectUpdate': {
        const r = rows.find((x) => String(x.id) === v.id)!;
        r.attributes = { ...r.attributes, ...structuredClone(v.data) };
        return { data: { updateGrowthProspect: { data: { id: v.id } } } };
      }
    }
    throw new Error(qid);
  });
  return { rows, client: { execute } };
}

describe('strapi repository', () => {
  it('round-trips a prospect by its app id and serialises updates', async () => {
    const f = fakeStrapi();
    const repo = strapiRepository(async () => f.client);
    const p = make('A', { email: 'a@a.co', city: 'Haifa' });
    await repo.insert([p, make('B')]);
    expect(f.rows).toHaveLength(2);
    const back = await repo.get(p.id);
    expect(back).toMatchObject({ id: p.id, name: 'A', email: 'a@a.co', city: 'Haifa', stage: p.stage, dedupeKeys: p.dedupeKeys });
    await Promise.all(
      Array.from({ length: 10 }, (_, i) => repo.update(p.id, (x) => ({ ...x, notes: `${x.notes ?? ''}${i},` })))
    );
    expect((await repo.get(p.id))?.notes?.split(',').filter(Boolean)).toHaveLength(10);
    expect(await repo.update('nope', (x) => x)).toBeNull();
    expect((await repo.list()).map((x) => x.name).sort()).toEqual(['A', 'B']);
    expect([...(await repo.knownKeys())]).toEqual(expect.arrayContaining(p.dedupeKeys));
  });

  it('walks every page and never lets an update change the id', async () => {
    const f = fakeStrapi();
    const repo = strapiRepository(async () => f.client);
    const many = Array.from({ length: 450 }, (_, i) => make(`N${i}`));
    for (const m of many) f.rows.push({ id: f.rows.length + 1, attributes: toStrapi(m) });
    expect(await repo.list()).toHaveLength(450);
    const first = many[0];
    const moved = await repo.update(first.id, (x) => ({ ...x, id: 'other' }));
    expect(moved?.id).toBe(first.id);
    expect(f.rows[0].attributes.uid).toBe(first.id);
  });

  it('keeps every rikma\'s list apart from the pipeline and from each other (§13)', async () => {
    const f = fakeStrapi();
    const client = async () => f.client;
    const central = strapiRepository(client);
    const mine = strapiRepository(client, undefined, '20');
    const other = strapiRepository(client, undefined, '30');
    const p = make('Hotel', { email: 'h@h.co' });
    await mine.insert([p]);
    expect((await mine.get(p.id))?.rikmaId).toBe('20');
    expect([...(await mine.knownKeys())]).toEqual(p.dedupeKeys);
    for (const repo of [central, other]) {
      expect(await repo.list()).toEqual([]);
      expect(await repo.get(p.id)).toBeNull();
      expect(await repo.update(p.id, (x) => ({ ...x, name: 'stolen' }))).toBeNull();
      expect((await repo.knownKeys()).size).toBe(0);
    }
    // An update cannot move it to another list.
    await mine.update(p.id, (x) => ({ ...x, rikmaId: null }));
    expect((await mine.list()).map((x) => x.name)).toEqual(['Hotel']);
    expect(await central.list()).toEqual([]);
  });

  it('a GraphQL error is an error, not an empty pipeline', async () => {
    const repo = strapiRepository(async () => ({ execute: async () => ({ errors: [{ message: 'Forbidden access' }] }) }));
    await expect(repo.list()).rejects.toThrow(/Forbidden access/);
  });
});

describe('operator check', () => {
  afterEach(() => {
    for (const k of Object.keys(env)) delete env[k];
  });
  const member = { execute: vi.fn(async () => ({ data: { usersPermissionsUser: { data: { attributes: { projects_1s: { data: [{ id: '1' }] } } } } } })) };
  const stranger = { execute: vi.fn(async () => ({ data: { usersPermissionsUser: { data: { attributes: { projects_1s: { data: [] } } } } } })) };

  it('is off until a state dir is configured', async () => {
    expect(await checkGrowthOperator('7', 'jwt', fetch, member)).toEqual({ ok: false, reason: 'not_configured' });
  });
  it('asks membership of the growth rikma under the caller\'s own JWT', async () => {
    env.GROWTH_STATE_DIR = '/tmp/x';
    env.GROWTH_PROJECT_ID = '42';
    expect(await checkGrowthOperator('7', 'jwt-7', fetch, member)).toEqual({ ok: true, projectId: '42' });
    expect(member.execute).toHaveBeenCalledWith('65checkProjectMembership', { uid: '7', projectId: '42' }, 'jwt-7', fetch);
    expect(await checkGrowthOperator('7', 'jwt-7', fetch, stranger)).toEqual({ ok: false, reason: 'not_operator' });
    expect(await checkGrowthOperator('7', null, fetch, member)).toEqual({ ok: false, reason: 'not_signed_in' });
  });
  it('the allowlist narrows, never widens', async () => {
    env.GROWTH_STATE_DIR = '/tmp/x';
    env.GROWTH_OPERATOR_IDS = '8, 9';
    expect(await checkGrowthOperator('7', 'jwt', fetch, member)).toEqual({ ok: false, reason: 'not_operator' });
    expect(await checkGrowthOperator('8', 'jwt', fetch, stranger)).toEqual({ ok: false, reason: 'not_operator' });
  });
});

const SITE = 'Shir Catering — kosher catering for weddings across the Sharon. Write to info@shir.co.il';

describe('research agent', () => {
  const readSite = vi.fn(async (url: any) => ({ url: String(url), ok: true, title: 'Shir', text: SITE }));

  it('verifies against the page it read, and takes contacts from the page only', async () => {
    const generate = vi.fn(async (_prompt: string) =>
      JSON.stringify({
        summary: { text: 'Kosher caterer', evidence: 'kosher catering for weddings', confidence: 'high' },
        services: [{ text: 'Weddings', evidence: 'catering for weddings', confidence: 'high' }],
        // A model that "found" a phone has no say: contacts come from the page.
        contacts: [{ kind: 'phone', value: '03-0000000' }]
      })
    );
    const r = await researchProspect(make('Shir', { website: 'shir.co.il' }), 'u1', 'en', { generate, readSite: readSite as any });
    expect(r.status).toBe('done');
    expect(r.summary?.verified).toBe(true);
    expect(r.contacts).toEqual([{ kind: 'email', value: 'info@shir.co.il', sourceUrl: 'https://shir.co.il/' }]);
    expect(generate.mock.calls[0][0]).toContain(SITE);
  });

  it('does not fetch social networks, and still reports without a model', async () => {
    readSite.mockClear();
    const r = await researchProspect(make('Shir', { website: 'https://facebook.com/shir' }), 'u1', 'he', { generate: null, readSite: readSite as any });
    expect(readSite).not.toHaveBeenCalled();
    expect(r.problems).toEqual(['site:not-fetched-social', 'model:unavailable']);
    expect(r.status).toBe('failed');
    expect(r.confidence).toBe('low');
  });

  it('outreach falls back to the templates when the model fails', async () => {
    const r = await draftOutreach(make('Shir'), 'he', async () => 'garbage');
    expect(r.usedModel).toBe(false);
    expect(r.variants).toHaveLength(4);
    const ok = await draftOutreach(make('Shir'), 'en', async () => JSON.stringify({ variants: [{ kind: 'friendly', body: 'Hi Shir' }] }));
    expect(ok.variants[0]).toMatchObject({ origin: 'ai', body: 'Hi Shir\n\n{{link}}' });
    expect(ok.variants[1].origin).toBe('template');
  });
});

describe('growth actions', () => {
  const action = (key: string) => growthConfigs.find((c) => c.key === key)!.graphqlOperation as any;
  const ctx = { userId: 'u1', jwt: 'j', lang: 'he', fetch } as any;
  let repo: ReturnType<typeof memoryRepository>;
  beforeEach(() => {
    repo = memoryRepository();
    setGrowthRepositoryForTests(repo);
  });
  afterEach(() => setGrowthRepositoryForTests(null));

  it('every action is operator-only and publishes a realtime scope', () => {
    expect(growthConfigs.length).toBe(9);
    for (const c of growthConfigs) {
      expect(c.authRules.map((r) => r.type)).toEqual(['jwt', 'custom']);
      expect(c.access).toEqual(['user']);
      expect(c.realtime).toBeTruthy();
    }
  });

  it('adds once, and the same business again is the existing one', async () => {
    const a = await action('growthSaveProspect')({ prospect: { name: 'Shir', website: 'shir.co.il' } }, ctx, {});
    const b = await action('growthSaveProspect')({ prospect: { name: 'Other name', website: 'https://www.shir.co.il/' } }, ctx, {});
    expect(b).toEqual({ id: a.id, duplicated: true, stage: 'discovered' });
    expect(await repo.list()).toHaveLength(1);
  });

  it('imports a CSV, skipping repeats in the file and in the store', async () => {
    await action('growthSaveProspect')({ prospect: { name: 'Known', phone: '054-1234567' } }, ctx, {});
    const r = await action('growthImportProspects')(
      { csv: 'name,phone,email\nA,,a@a.co\nB,+972541234567,\nA2,,A@A.CO\nC,,bad-email\n,,x@x.co', fileName: 'f.csv' },
      ctx,
      {}
    );
    expect(r.imported).toBe(1);
    expect(r.duplicates).toEqual([
      { line: 3, name: 'B', inFile: false },
      { line: 4, name: 'A2', inFile: true }
    ]);
    expect(r.invalid.map((x: any) => x.code).sort()).toEqual(['BAD_EMAIL', 'NAME_REQUIRED']);
  });

  it('do-not-contact closes every outreach door and forgets the contact', async () => {
    const { id } = await action('growthSaveProspect')({ prospect: { name: 'Shir', email: 'a@shir.co.il', phone: '0541234567' } }, ctx, {});
    await action('growthLogActivity')({ id, kind: 'response', response: 'doNotContact' }, ctx, {});
    const p = (await repo.get(id))!;
    expect(p).toMatchObject({ stage: 'doNotContact', email: null, phone: null });
    await expect(action('growthLogActivity')({ id, kind: 'contacted', channel: 'email' }, ctx, {})).rejects.toMatchObject({ code: 'CLOSED_DOOR' });
    await expect(action('growthOutreach')({ id, mode: 'generate' }, ctx, {})).rejects.toMatchObject({ code: 'CLOSED_DOOR' });
    await expect(action('growthPrepareOnboarding')({ id }, ctx, {})).rejects.toMatchObject({ code: 'CLOSED_DOOR' });
    // …and it is still recognised: the same email cannot come back in.
    const r = await action('growthImportProspects')({ csv: 'name,email\nShir again,a@shir.co.il' }, ctx, {});
    expect(r.imported).toBe(0);
    // Reopening needs a reason.
    await expect(action('growthSetStage')({ id, stage: 'discovered' }, ctx, {})).rejects.toMatchObject({ message: 'REASON_REQUIRED' });
  });

  it('profile → approved message → contacted, only on the operator\'s word', async () => {
    const { id } = await action('growthSaveProspect')({ prospect: { name: 'Shir', category: 'catering', services: 'weddings' } }, ctx, {});
    await action('growthProfile')({ id, mode: 'generate' }, ctx, {});
    await expect(action('growthOutreach')({ id, mode: 'approve', kind: 'friendly', body: 'hi' }, ctx, {})).rejects.toMatchObject({
      message: 'PROFILE_NOT_APPROVED'
    });
    await action('growthProfile')({ id, mode: 'approve' }, ctx, {});
    await action('growthOutreach')({ id, mode: 'approve', kind: 'whatsapp', lang: 'he', body: 'היי {{link}}' }, ctx, {});
    let p = (await repo.get(id))!;
    expect(p.stage).toBe('invitationReady');
    expect(p.outreach?.approved).toMatchObject({ kind: 'whatsapp', origin: 'edited', approvedBy: 'u1' });
    await action('growthLogActivity')({ id, kind: 'contacted', channel: 'whatsapp' }, ctx, {});
    await action('growthLogActivity')({ id, kind: 'response', response: 'interested', text: 'call next week' }, ctx, {});
    p = (await repo.get(id))!;
    expect(p.stage).toBe('interested');
    expect(p.furthest).toBe('interested');
    expect(p.activity.map((a) => a.kind).slice(0, 2)).toEqual(['stage', 'response']);
  });

  it('the onboarding link needs an approved profile and the business email', async () => {
    const { id } = await action('growthSaveProspect')({ prospect: { name: 'Shir' } }, ctx, {});
    await action('growthProfile')({ id, mode: 'generate' }, ctx, {});
    await expect(action('growthPrepareOnboarding')({ id }, ctx, {})).rejects.toMatchObject({ message: 'PROFILE_NOT_APPROVED' });
    await action('growthProfile')({ id, mode: 'approve' }, ctx, {});
    await expect(action('growthPrepareOnboarding')({ id }, ctx, {})).rejects.toMatchObject({ message: 'EMAIL_REQUIRED' });
  });

  it('a follow-up date must be a real date within a year', async () => {
    const { id } = await action('growthSaveProspect')({ prospect: { name: 'Shir' } }, ctx, {});
    await expect(action('growthLogActivity')({ id, kind: 'followUp', followUpAt: 'soon' }, ctx, {})).rejects.toMatchObject({ message: 'BAD_DATE' });
    await action('growthLogActivity')({ id, kind: 'followUp', followUpAt: '2026-12-01', nextAction: 'send menu' }, ctx, {});
    expect((await repo.get(id))!).toMatchObject({ followUpAt: '2026-12-01T00:00:00.000Z', nextAction: 'send menu' });
  });
});

describe('claim callback (§10.2)', () => {
  afterEach(() => setGrowthRepositoryForTests(null));

  async function prepared(stage: any = 'invitationSent') {
    const { noteOwnerEvent } = await import('./ownerEvents');
    const p = make('Owner Co', { email: 'o@o.co' });
    const repo = memoryRepository([
      {
        ...p,
        stage,
        furthest: stage,
        onboarding: { preparedAt: NOW, preparedBy: 'u1', email: 'o@o.co', expiresAt: NOW, hasAccount: false, sessionId: 's42' }
      }
    ]);
    setGrowthRepositoryForTests(repo);
    return { repo, id: p.id, noteOwnerEvent };
  }

  it('a claim moves the business to onboardingStarted, a new rikma to joined', async () => {
    const { repo, id, noteOwnerEvent } = await prepared();
    expect(await noteOwnerEvent('s42', { kind: 'claimed', userId: '900' })).toBe(id);
    let p = (await repo.get(id))!;
    expect(p.stage).toBe('onboardingStarted');
    expect(p.onboarding?.claimedBy).toBe('900');
    expect(p.activity.map((a) => a.kind)).toContain('claimed');

    // A repeat is a no-op: no second log line.
    await noteOwnerEvent('s42', { kind: 'claimed', userId: '900' });
    expect((await repo.get(id))!.activity.filter((a) => a.kind === 'claimed')).toHaveLength(1);

    await noteOwnerEvent('s42', { kind: 'rikmaCreated', userId: '900', rikmaId: '77' });
    p = (await repo.get(id))!;
    expect(p.stage).toBe('joined');
    expect(p.onboarding?.rikmaId).toBe('77');
  });

  it('ignores sessions no prospect prepared, and never leaves a closed stage by itself', async () => {
    const { repo, id, noteOwnerEvent } = await prepared('declined');
    expect(await noteOwnerEvent('other', { kind: 'claimed', userId: '1' })).toBeNull();
    expect(await noteOwnerEvent(null, { kind: 'claimed', userId: '1' })).toBeNull();
    await noteOwnerEvent('s42', { kind: 'rikmaCreated', userId: '900', rikmaId: '77' });
    const p = (await repo.get(id))!;
    expect(p.stage).toBe('declined');
    expect(p.onboarding?.rikmaId).toBe('77');
    expect(p.activity.map((a) => a.kind)).toContain('rikmaCreated');
  });

  it('never throws into the owner path', async () => {
    const { noteOwnerEvent } = await import('./ownerEvents');
    setGrowthRepositoryForTests({
      list: async () => {
        throw new Error('strapi down');
      }
    } as any);
    await expect(noteOwnerEvent('s42', { kind: 'claimed', userId: '1' })).resolves.toBeNull();
  });
});

describe('demand loader (§10.3)', () => {
  it('walks the pages, counts, caches, and says null — not zero — when the read fails', async () => {
    const { loadDemand, clearDemandCache } = await import('./demand');
    clearDemandCache();
    const page = (n: number, from: number) =>
      Array.from({ length: n }, (_, i) => ({
        id: String(from + i),
        attributes: { createdAt: new Date().toISOString(), categories: { data: [{ attributes: { name: 'Venue' } }] }, ratson_proposals: { data: [] } }
      }));
    const execute = vi.fn(async (qid: string, v: any) => {
      expect(qid).toBe('growthDemandWishes');
      return { data: { ratsons: { data: v.start === 0 ? page(200, 0) : page(3, 200) } } };
    });
    const s = await loadDemand({ execute });
    expect(execute).toHaveBeenCalledTimes(2);
    expect(s?.wishes).toBe(203);
    expect(s?.cells[0]).toMatchObject({ category: 'Venue', open: 203, unanswered: 203 });
    await loadDemand({ execute });
    expect(execute).toHaveBeenCalledTimes(2);

    clearDemandCache();
    const failing = { execute: vi.fn(async () => ({ errors: [{ message: 'Forbidden' }] })) };
    expect(await loadDemand(failing)).toBeNull();
    clearDemandCache();
  });
});

describe('active-provider signal (§10.4)', () => {
  const T0 = Date.parse('2026-11-24T08:00:00.000Z');

  function joined(stage: any, extra: Record<string, any> = {}) {
    const p = make(`Biz ${stage}`, { email: `${stage}@b.co` });
    return {
      ...p,
      stage,
      furthest: stage,
      onboarding: { preparedAt: NOW, preparedBy: 'u1', email: 'x@b.co', expiresAt: NOW, hasAccount: false, rikmaId: '77', ...extra }
    };
  }
  const strapiWith = (products: number, sales: number, proposals: number) => ({
    execute: vi.fn(async (qid: string, v: any) => {
      expect(qid).toBe('growthRikmaActivity');
      expect(v.pid).toBe('77');
      const t = (n: number) => ({ meta: { pagination: { total: n } } });
      return { data: { matanots: t(products), sales: t(sales), ratsonProposals: t(proposals) } };
    })
  });

  it('joined + a product + a recent sale or proposal => activeProvider, by the system', async () => {
    const { checkActiveProviders } = await import('./activeProviders');
    const p = joined('joined');
    const repo = memoryRepository([p]);
    const r = await checkActiveProviders(repo, strapiWith(2, 0, 1), { now: T0 });
    expect(r.becameActive).toEqual([p.id]);
    const back = (await repo.get(p.id))!;
    expect(back.stage).toBe('activeProvider');
    expect(back.onboarding?.activityCheck).toMatchObject({ products: 2, sales: 0, proposals: 1, active: true, days: 60 });
    expect(back.activity.map((a) => a.kind)).toContain('activeDetected');
  });

  it('products without customers are not active; a recent check is skipped unless forced', async () => {
    const { checkActiveProviders } = await import('./activeProviders');
    const p = joined('joined');
    const repo = memoryRepository([p]);
    const s = strapiWith(3, 0, 0);
    await checkActiveProviders(repo, s, { now: T0 });
    expect((await repo.get(p.id))!.stage).toBe('joined');
    const again = await checkActiveProviders(repo, s, { now: T0 + 3600_000 });
    expect(again).toMatchObject({ checked: 0, skipped: 1 });
    await checkActiveProviders(repo, s, { now: T0 + 3600_000, force: true });
    expect(s.execute).toHaveBeenCalledTimes(2);
  });

  it('a quiet active provider is flagged once and never demoted; closed and rikma-less ones are left alone', async () => {
    const { checkActiveProviders } = await import('./activeProviders');
    const a = joined('activeProvider');
    const closed = joined('declined');
    const noRikma = { ...joined('joined'), onboarding: { ...joined('joined').onboarding, rikmaId: null } };
    const repo = memoryRepository([a, closed, noRikma]);
    const s = strapiWith(1, 0, 0);
    const r1 = await checkActiveProviders(repo, s, { now: T0, force: true });
    expect(r1.flaggedInactive).toEqual([a.id]);
    expect(r1.checked).toBe(1);
    await checkActiveProviders(repo, s, { now: T0 + 1000, force: true });
    const back = (await repo.get(a.id))!;
    expect(back.stage).toBe('activeProvider');
    expect(back.activity.filter((x) => x.kind === 'inactiveDetected')).toHaveLength(1);
  });

  it('a failed read is reported, not recorded', async () => {
    const { checkActiveProviders } = await import('./activeProviders');
    const p = joined('joined');
    const repo = memoryRepository([p]);
    const r = await checkActiveProviders(repo, { execute: vi.fn(async () => ({ errors: [{ message: 'Forbidden' }] })) }, { now: T0 });
    expect(r.failed).toHaveLength(1);
    expect((await repo.get(p.id))!.onboarding?.activityCheck).toBeUndefined();
  });
});
