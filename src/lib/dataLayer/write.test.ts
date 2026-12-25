import { describe, it, expect } from 'vitest';
import { qids } from '../../routes/api/send/qids.js';
import { sqlite } from './dialect';
import { memoryDb } from './memoryDb';
import { MODELS } from './model';
import { mutate, mutationOf } from './mutate';
import { createEngine } from './read';
import { shopHooks } from './shopHooks';
import { createWriter, type Data } from './write';
import { parse } from 'graphql';

// The full comparison with a real Strapi (every mutation of the site, answers and
// the state left behind) is described in PLAN_OWN_DATA_LAYER §8; these hold what it found.
const ALL = [...MODELS.keys()];
function site() {
  const { run, db } = memoryDb(ALL);
  const writer = createWriter(run, sqlite, shopHooks);
  const engine = createEngine(run, sqlite);
  const send = (query: string, vars: Data = {}) => mutate(writer, engine, query, vars);
  const ask = (query: string) => engine.read(query);
  const make = async (type: string, data: Data) => {
    const r = (await send(`mutation($d: ${type}Input!) { m: create${type}(data: $d) { data { id } } }`, { d: data })) as { m: { data: { id: string } } };
    return r.m.data.id;
  };
  return { db, run, writer, send, ask, make };
}
const now = '2026-01-01T00:00:00.000Z';

describe('writing', () => {
  it('knows every write the site sends', () => {
    const left: string[] = [];
    for (const [name, text] of Object.entries(qids as Record<string, string>)) {
      const op = parse(text).definitions.find((x) => x.kind === 'OperationDefinition');
      if (op?.operation !== 'mutation') continue;
      for (const f of op.selectionSet.selections) if (f.kind === 'Field' && !mutationOf(f.name.value)) left.push(`${name}: ${f.name.value}`);
    }
    // Files go to the media store by a road of their own.
    expect(left.filter((x) => !/upload/i.test(x))).toEqual([]);
  });

  it('fills defaults, stamps the time, and answers what was asked', async () => {
    const { send } = site();
    const out = await send(
      `mutation($d: ActInput!) { createAct(data: $d) { data { id attributes { shem naasa status createdAt locale publishedAt } } } }`,
      { d: { shem: 'x' } }
    );
    expect(out).toMatchObject({ createAct: { data: { id: '1', attributes: { shem: 'x', naasa: false, status: 0, locale: 'en', publishedAt: null } } } });
  });

  it('refuses what breaks a rule, before anything is written', async () => {
    const { send, ask, make } = site();
    await expect(make('Project', { projectName: 5 })).rejects.toThrow('projectName is not a valid string');
    await expect(make('Project', { nope: 1 })).rejects.toThrow('Field "nope" is not defined');
    await expect(make('Project', { projectName: 'a', user_1s: ['9'] })).rejects.toThrow('do not exist');
    await expect(make('Vallue', { publishedAt: now })).rejects.toThrow('valueName must be defined');
    await expect(send('mutation { updateProject(id: "x", data: {}) { data { id } } }')).rejects.toThrow('id of a row');
    expect(await send('mutation { updateProject(id: 7, data: {}) { data { id } } }')).toEqual({ updateProject: { data: null } });
    expect(await ask('{ projects(publicationState: PREVIEW) { data { id } } }')).toEqual({ projects: { data: [] } });
  });

  it('never lets one user take the address of another', async () => {
    const { writer } = site();
    const user = 'plugin::users-permissions.user';
    await writer.create(user, { username: 'dana', email: 'Dana@Example.test' });
    const two = await writer.create(user, { username: 'ruth', email: 'ruth@example.test' });
    await expect(writer.update(user, two, { email: 'dana@example.test' })).rejects.toThrow('Email already taken');
    await expect(writer.update(user, two, { password: 'x' })).rejects.toThrow('not defined');
  });

  it('keeps the places of a list 1, 2, 3 on both sides, and hands a one-sided link over', async () => {
    const { make, send, ask, run } = site();
    const value = (valueName: string) => make('Vallue', { publishedAt: now, valueName });
    const [a, b, c] = [await value('a'), await value('b'), await value('c')];
    const p = await make('Project', { publishedAt: now, projectName: 'one', vallues: [c, a, b] });
    const list = async () => ((await ask(`{ project(id: ${p}) { data { attributes { vallues { data { id } } } } } }`)) as any).project.data.attributes.vallues.data.map((x: any) => x.id);
    expect(await list()).toEqual([c, a, b]);
    await send(`mutation($v: [ID]) { updateProject(id: ${p}, data: { vallues: $v }) { data { id } } }`, { v: [b, c] });
    expect(await list()).toEqual([b, c]);
    expect((await run('select vallue_order o from projects_vallues_links order by o', [])).map((r) => r.o)).toEqual([1, 2]);
    // A decision belongs to one project: the second one takes it.
    const d = await make('Decision', { projects: [p] });
    const other = await make('Project', { publishedAt: now, projectName: 'two', decisions: [d] });
    expect((await run('select project_id p from projects_decisions_links', [])).map((r) => String(r.p))).toContain(other);
  });

  it('keeps the parts that were sent back, adds the new and removes the rest', async () => {
    const { make, send, run } = site();
    const id = await make('Decision', { vots: [{ what: true, order: 1 }, { what: true, order: 2 }] });
    const set = (vots: unknown) => send(`mutation($v: [ComponentProjectsVotsInput]) { updateDecision(id: ${id}, data: { vots: $v }) { data { attributes { vots { id what order } } } } }`, { v: vots });
    const out = (await set([{ id: '2', what: false }, { what: true, order: 3 }])) as any;
    expect(out.updateDecision.data.attributes.vots).toEqual([{ id: '2', what: false, order: 2 }, { id: '3', what: true, order: 3 }]);
    await expect(set([{ id: '1' }])).rejects.toThrow('not related to the entity');
    await expect(set(null)).rejects.toThrow('must be a list');
    await send(`mutation { deleteDecision(id: ${id}) { data { id } } }`);
    expect(await run('select id from components_projects_vots', [])).toEqual([]);
    expect(await run('select id from decisions_components', [])).toEqual([]);
  });
});

describe('the shop', () => {
  it('derives a product from its price, then from its variants, and keeps the prices it was sold at', async () => {
    const { make, send, ask, run } = site();
    const rikma = await make('Project', { publishedAt: now, projectName: 'shop' });
    const p = await make('Matanot', { publishedAt: now, name: 'mug', price: 50, quant: 3 });
    const shown = async () => ((await ask(`{ matanot(id: ${p}) { data { attributes { priceMin priceMax stockTotal hasVariants } } } }`)) as any).matanot.data.attributes;
    expect(await shown()).toMatchObject({ priceMin: 50, priceMax: 50, stockTotal: 3 });
    await send(`mutation { updateMatanot(id: ${p}, data: { price: 60 }) { data { id } } }`);
    expect((await run('select price, "to" is null open from price_points order by id', []))).toEqual([{ price: 50, open: 0 }, { price: 60, open: 1 }]);
    const v = await make('ProductVariant', { matanot: p, project: rikma, axisKey: 'red', optionValues: {}, sku: 's1', price: 80, quant: 2, active: true });
    expect(await shown()).toEqual({ priceMin: 80, priceMax: 80, stockTotal: 2, hasVariants: true });
    await send(`mutation { deleteProductVariant(id: ${v}) { data { id } } }`);
    expect(await shown()).toMatchObject({ priceMin: 60, stockTotal: 3, hasVariants: false });
  });
});
