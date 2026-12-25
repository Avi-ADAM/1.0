/** The write door over an in-memory database: what it does itself, and what it leaves to Strapi. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sqlite, type Run } from '$lib/dataLayer/dialect';
import { memoryDb, ownTables } from '$lib/dataLayer/memoryDb';
import { MODELS } from '$lib/dataLayer/model';
import { createWriter } from '$lib/dataLayer/write';

const env = vi.hoisted(() => ({ DATA_WRITE_URL: 'postgresql://x', DATA_WRITES: 'own' as string | undefined, ADMINMONTHER: 'service-token' }));
const lines = vi.hoisted(() => [] as Record<string, unknown>[]);
const base = vi.hoisted(() => ({ run: null as unknown as Run, exec: (_: string) => {}, lose: '' }));
vi.mock('$env/dynamic/private', () => ({ env }));
vi.mock('$lib/server/log.js', () => ({ log: { info: () => {}, warn: (_: string, f: Record<string, unknown>) => lines.push(f) } }));
vi.mock('$lib/server/identity.js', () => ({ resolveSessionIdentity: async ({ jwt }: { jwt: string }) => (jwt === 'member' ? { id: '1', username: 'a' } : null) }));
vi.mock('./writeDb', () => {
  class Unsure extends Error {}
  const held = async (keep: boolean, fn: (run: Run) => Promise<unknown>) => {
    if (base.lose === 'before') throw Object.assign(new Error('no'), { code: 'ECONNREFUSED' });
    base.exec('begin');
    try {
      const out = await fn(base.run);
      base.exec(keep ? 'commit' : 'rollback');
      if (base.lose === 'during') throw new Unsure('lost');
      return out;
    } catch (e) {
      if (!(e instanceof Unsure)) base.exec('rollback');
      throw e;
    }
  };
  return {
    dialect: sqlite, Unsure, inTransaction: () => false,
    runWrite: (sql: string, params: unknown[]) => base.run(sql, params),
    transaction: (fn: (run: Run) => Promise<unknown>) => held(true, fn),
    rehearse: (fn: (run: Run) => Promise<unknown>) => held(false, fn)
  };
});
import { acting } from './actor';
import { withDoor } from './door';

const GQL = 'http://strapi:1337/graphql';
const MAKE = 'mutation($d: SaleInput!) { createSale(data: $d) { data { id attributes { in note createdAt } } } }';
const send = (query: string, variables: object = {}, token: string | null = 'service-token'): RequestInit => ({
  method: 'POST', body: JSON.stringify({ query, variables }), headers: token ? { Authorization: `Bearer ${token}` } : {}
});
const strapi = vi.fn(async (..._: unknown[]) => new Response(JSON.stringify({ data: 'strapi' })));
const door = withDoor(strapi as never, [GQL]);
const ask = async (init: RequestInit) => (await door(GQL, init)).json();
const rows = (sql: string) => base.run(sql, []);

beforeEach(async () => {
  const { db, run } = memoryDb([...MODELS.keys()], [
    ...ownTables(),
    'create table up_permissions (id integer primary key, action text)',
    'create table up_permissions_role_links (permission_id integer, role_id integer)'
  ]);
  Object.assign(base, { run, exec: (sql: string) => db.exec(sql), lose: '' });
  strapi.mockClear();
  lines.length = 0;
  env.DATA_WRITES = 'own';
});

describe('the write door', () => {
  it('writes the rows and the line of who wrote them, and Strapi hears nothing', async () => {
    const out = await acting({ user: '7', via: '/api/action' }, () => acting({ action: 'reportSale' }, () => ask(send(MAKE, { d: { in: 5 } }))));
    expect(out.data.createSale.data.attributes.in).toBe(5);
    expect(strapi).not.toHaveBeenCalled();
    expect(await rows('select actor, caller, via, action, op, type, fields from own.audit')).toMatchObject([
      { actor: '7', caller: 'service', via: '/api/action', action: 'reportSale', op: 'create', type: 'sale' }
    ]);
  });

  it('takes a Request as SvelteKit sends it, and leaves reads and other addresses alone', async () => {
    const res = await door(new Request(GQL, send(MAKE, { d: { in: 5 } })));
    expect((await res.json()).data.createSale.data.id).toBe('1');
    const read = new Request(GQL, send('{ sales { data { id } } }'));
    await door(read);
    await door('http://elsewhere/graphql', send(MAKE, { d: { in: 5 } }));
    expect(strapi).toHaveBeenCalledTimes(2);
    expect((strapi.mock.calls[0][0] as Request).bodyUsed).toBe(false);
  });

  it('refuses in Strapi’s words, with nothing kept', async () => {
    const out = await ask(send('mutation($d: SaleInput!) { a: createSale(data: $d) { data { id } } b: createHaluka(data: { project: "999" }) { data { id } } }', { d: { in: 5 } }));
    expect(out).toMatchObject({ data: { a: null, b: null }, errors: [{ message: '1 relation(s) of type api::project.project associated with this entity do not exist', extensions: { code: 'BAD_USER_INPUT', error: { name: 'ValidationError' } } }] });
    expect(await rows('select id from sales')).toEqual([]);
    expect(strapi).not.toHaveBeenCalled();
  });

  it('leaves to Strapi an unknown token, an unknown mutation, and what the role may not do', async () => {
    const w = createWriter(base.run, sqlite);
    const role = await w.add('plugin::users-permissions.role', { type: 'authenticated' });
    await w.add('plugin::users-permissions.user', { role });
    for (const [i, a] of ['api::sale.sale.create', 'api::project.project.find'].entries()) {
      await base.run('insert into up_permissions (id, action) values (?1, ?2)', [i, a]);
      await base.run('insert into up_permissions_role_links (permission_id, role_id) values (?1, 1)', [i]);
    }
    await ask(send(MAKE, { d: { in: 5 } }, 'forged'));
    await ask(send(MAKE, { d: { in: 5 } }, null));
    await ask(send('mutation { login(input: { identifier: "a", password: "b" }) { jwt } }'));
    await ask(send(MAKE, { d: { in: 5, matanot: '1' } }, 'member'));
    expect(strapi).toHaveBeenCalledTimes(4);
    expect(await rows('select id from sales')).toEqual([]);
    expect((await ask(send(MAKE, { d: { in: 5 } }, 'member'))).data.createSale.data.id).toBe('1');
    expect(await rows('select actor, caller from own.audit')).toMatchObject([{ actor: '1', caller: 'member' }]);
  });

  it('goes to Strapi when the database cannot be reached, and never sends twice what may have been kept', async () => {
    base.lose = 'before';
    expect(await ask(send(MAKE, { d: { in: 5 } }))).toEqual({ data: 'strapi' });
    strapi.mockClear();
    base.lose = 'during';
    expect((await ask(send(MAKE, { d: { in: 5 } }))).errors[0].extensions.code).toBe('INTERNAL_SERVER_ERROR');
    expect(strapi).not.toHaveBeenCalled();
  });
});

describe('the rehearsal', () => {
  const says = (data: unknown, errors?: unknown) => strapi.mockImplementationOnce(async () => new Response(JSON.stringify({ data, errors })));
  const sale = (more: object) => ({ createSale: { data: { id: '44', attributes: { in: 5, note: null, createdAt: new Date().toISOString(), ...more } } } });
  beforeEach(() => (env.DATA_WRITES = 'shadow'));

  it('keeps nothing, answers as Strapi did, and is quiet when the two agree', async () => {
    says(sale({}));
    expect((await ask(send(MAKE, { d: { in: 5 } }))).data.createSale.data.id).toBe('44');
    await new Promise((r) => setTimeout(r, 20));
    expect(await rows('select id from sales')).toEqual([]);
    expect(await rows('select id from own.audit')).toEqual([]);
    // A sale with no rikma belongs to nobody, and that is all there is to say.
    expect(lines).toEqual([{ outcome: 'no owner', query: 'inline:createSale', at: 'sale' }]);
  });

  it('says where they part, and never on what', async () => {
    says(sale({ note: 'סוד' }));
    await ask(send(MAKE, { d: { in: 6 } }));
    says(null, [{ message: 'no' }]);
    await ask(send(MAKE, { d: { in: 5 } }));
    await vi.waitFor(() => expect(lines.map((l) => l.outcome)).toEqual(expect.arrayContaining(['answer different', 'only strapi refused'])));
    expect(JSON.stringify(lines)).not.toContain('סוד');
  });
});
