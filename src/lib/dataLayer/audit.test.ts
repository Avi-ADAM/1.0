import { describe, expect, it } from 'vitest';
import { parse } from 'graphql';
import { keepLines, linesOf } from './audit';
import { CLASS_OF } from './classes';
import { sqlite } from './dialect';
import { memoryDb, ownTables } from './memoryDb';
import { MODELS } from './model';
import { scopesOf } from './permissions';
import { isSpace, parentsOf, spaceOf } from './space';
import { newUid, numberIn, uidOf } from './uid';
import { createWriter, type Data } from './write';

function site() {
  const { run, db } = memoryDb([...MODELS.keys()], ownTables());
  const w = createWriter(run, sqlite);
  const make = (type: string, data: Data = {}) => w.add(type === 'user' ? 'plugin::users-permissions.user' : `api::${type}.${type}`, data);
  return { run, db, w, make, space: (type: string, id: number) => spaceOf(run, sqlite, `api::${type}.${type}`, id) };
}

describe('whose a row is', () => {
  it('every table with members’ rows leads somewhere, and shared ones nowhere', () => {
    const none = [...CLASS_OF].filter(([uid, cls]) => cls !== 'shared' && cls !== 'server' && !isSpace(uid) && !parentsOf(uid).length).map(([uid]) => uid);
    // Told apart by their own columns, with no link to the member.
    expect(none).toEqual(['api::provider-profile.provider-profile']);
    expect(parentsOf('api::skill.skill')).toEqual([]);
  });

  it('a message is its rikma’s, its deal’s or its wish’s, by the forum it is in', async () => {
    const { make, space } = site();
    const [project, deal, wish] = [await make('project'), await make('sheirut'), await make('ratson')];
    const of = async (forum: Data) => space('message', await make('message', { forum: await make('forum', forum) }));
    expect(await of({ project })).toBe(`project:${project}`);
    expect(await of({ project, sheiruts: [deal] })).toBe(`sheirut:${deal}`);
    expect(await of({ ratson: wish })).toBe(`ratson:${wish}`);
    expect(await of({})).toBeNull();
  });

  it('comes back from a circle of links', async () => {
    const { make, space } = site();
    const part = await make('partof');
    expect(await space('forum', await make('forum', { partofs: [part] }))).toBeNull();
  });
});

describe('a row’s name', () => {
  it('is the same for whoever works it out, can be read back, and no two tables share one', () => {
    const uids = [...MODELS.values()].filter((m) => !m.component).map((m) => m.uid);
    expect(new Set(uids.map((u) => uidOf(u, 7))).size).toBe(uids.length);
    const sale = uidOf('api::sale.sale', 123456);
    // Written down: rows are known by this for good.
    expect(sale).toMatchInlineSnapshot(`"932ab201-eb6f-8ff8-a000-00000001e240"`);
    expect(numberIn('api::sale.sale', sale)).toBe(123456);
    expect(numberIn('api::haluka.haluka', sale)).toBeNull();
    expect(numberIn('api::sale.sale', newUid())).toBeNull();
  });

  it('a new one sorts by when it was made', () => {
    const shape = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    const all = [1_700_000_000_000, 1_700_000_000_001, 1_800_000_000_000].map((t) => newUid(t));
    for (const u of all) expect(u).toMatch(shape);
    expect([...all].sort()).toEqual(all);
    expect(newUid(1)).not.toBe(newUid(1));
  });
});

describe('the line of a write', () => {
  it('names the row, its owner and its fields, once for each row and never a value', async () => {
    const { run, db, w, make } = site();
    const project = await make('project');
    const sale = await make('sale', { project });
    w.written.length = 0;
    await w.update('api::sale.sale', sale, { note: 'סוד' });
    await w.set('api::sale.sale', sale, { in: 5 });
    const lines = await linesOf(run, sqlite, w.written);
    expect(lines).toEqual([{ op: 'update', uid: 'api::sale.sale', id: sale, space: `project:${project}`, fields: ['note', 'in'] }]);
    await keepLines(run, sqlite, lines, { user: 9, caller: 'service', action: 'reportSale' });
    const [row] = db.prepare('select * from own.audit').all();
    expect(row).toMatchObject({ actor: '9', caller: 'service', action: 'reportSale', op: 'update', type: 'sale', row_id: sale, space: `project:${project}`, fields: 'note in' });
    expect(JSON.stringify(row)).not.toContain('סוד');
  });

  it('remembers whose a deleted row was', async () => {
    const { run, w, make } = site();
    const project = await make('project');
    const sale = await make('sale', { project });
    await w.remove('api::sale.sale', sale);
    expect((await linesOf(run, sqlite, w.written)).at(-1)).toMatchObject({ op: 'delete', space: `project:${project}` });
  });
});

describe('leave to write', () => {
  it('asks for the write, for what is tied to it, and for what the answer reads', () => {
    const doc = parse(`mutation($d: SaleInput!) { createSale(data: $d) { data { id attributes { in project { data { attributes { user_1s { data { id } } } } } } } } }`);
    expect(scopesOf(doc, { d: { in: 1, project: '3', product_variant: '4' } }).sort()).toEqual([
      'api::product-variant.product-variant.find', 'api::project.project.find', 'api::sale.sale.create', 'plugin::users-permissions.user.find'
    ]);
  });
});
