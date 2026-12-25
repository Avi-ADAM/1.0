/** The read switch over an in-memory database: what it answers itself, and what it leaves to Strapi. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sqlite, type Run } from '$lib/dataLayer/dialect';
import { memoryDb } from '$lib/dataLayer/memoryDb';
import { MODELS } from '$lib/dataLayer/model';
import { createEngine } from '$lib/dataLayer/read';
import { createWriter } from '$lib/dataLayer/write';

vi.mock('$env/dynamic/private', () => ({ env: { DATA_DB_URL: 'postgresql://x', DATA_ENGINE: 'own', ADMINMONTHER: 'service-token' } }));
vi.mock('$lib/server/log.js', () => ({ log: { info: () => {}, warn: () => {} } }));
vi.mock('$lib/server/identity.js', () => ({
  // As the real one does the first time it meets a token.
  resolveSessionIdentity: async ({ jwt, fetch }: { jwt: string; fetch: typeof globalThis.fetch }) => {
    await fetch(GQL, send('query SessionIdentity { me { id } }', {}, jwt));
    return jwt === 'member' ? { id: '1' } : null;
  }
}));
const base = vi.hoisted(() => ({ run: null as unknown as Run }));
vi.mock('./writeDb', () => ({ dialect: sqlite, inTransaction: () => false, runWrite: null }));
vi.mock('./db', () => ({ dialect: sqlite, runRead: (sql: string, params: unknown[]) => base.run(sql, params), serverEngine: () => createEngine((s, p) => base.run(s, p), sqlite) }));
import { withReads } from './reads';

const GQL = 'http://strapi:1337/graphql';
const send = (query: string, variables: object = {}, token: string | null = 'service-token'): RequestInit => ({
  method: 'POST', body: JSON.stringify({ query, variables }), headers: token ? { Authorization: `Bearer ${token}` } : {}
});
const strapi = vi.fn(async (..._: unknown[]) => new Response(JSON.stringify({ data: 'strapi' })));
const reads = withReads(strapi as never, [GQL]);
const ask = async (...a: Parameters<typeof send>) => (await reads(GQL, send(...a))).json();

beforeEach(async () => {
  base.run = memoryDb([...MODELS.keys()], [
    'create table up_permissions (id integer primary key, action text)',
    'create table up_permissions_role_links (permission_id integer, role_id integer)'
  ]).run;
  const w = createWriter(base.run, sqlite);
  const role = await w.add('plugin::users-permissions.role', { type: 'authenticated' });
  await w.add('plugin::users-permissions.user', { username: 'a', role });
  const project = await w.add('api::project.project', { projectName: 'p' });
  await w.add('api::sale.sale', { in: 5, project, publishedAt: '2026-01-01T00:00:00.000Z' });
  for (const [i, a] of ['api::sale.sale.find', 'plugin::users-permissions.user.me', 'plugin::upload.file.find'].entries()) {
    await base.run('insert into up_permissions (id, action) values (?1, ?2)', [i, a]);
    await base.run('insert into up_permissions_role_links (permission_id, role_id) values (?1, 1)', [i]);
  }
  strapi.mockClear();
});
const SALES = '{ sales { data { attributes { in } } } }';

describe('reads answered here', () => {
  it('for the site itself and for a member, with Strapi asked only who the member is', async () => {
    const all = { data: { sales: { data: [{ attributes: { in: 5 } }] } } };
    expect(await ask(SALES)).toEqual(all);
    expect(strapi).not.toHaveBeenCalled();
    expect(await ask(SALES, {}, 'member')).toEqual(all);
    expect(await ask('{ me { id username } }', {}, 'member')).toEqual({ data: { me: { id: '1', username: 'a' } } });
    expect(strapi.mock.calls.every(([, init]) => String((init as RequestInit).body).includes('SessionIdentity'))).toBe(true);
  });

  it.each([
    ['a relation the role may not see', '{ sales { data { attributes { project { data { id } } } } } }', 'member'],
    ['a filter by one', '{ sales(filters: { and: [{ project: { projectName: { eq: "p" } } }] }) { data { id } } }', 'member'],
    ['one row, when only lists are allowed', '{ sale(id: 1) { data { id } } }', 'member'],
    ['the files themselves, which Strapi guards apart', '{ uploadFiles { data { id } } }', 'member'],
    ['a guest', SALES, null],
    ['a token nobody knows', SALES, 'forged'],
    ['a question it does not know', '{ i18NLocales { data { id } } }', 'service-token'],
    ['who the service is', '{ me { id } }', 'service-token'],
    ['a write', 'mutation { createSale(data: { in: 1 }) { data { id } } }', 'service-token']
  ])('leaves to Strapi: %s', async (_, query, token) => {
    expect(await ask(query, {}, token)).toEqual({ data: 'strapi' });
  });
});
