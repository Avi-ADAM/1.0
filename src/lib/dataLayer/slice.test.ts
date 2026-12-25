// The copy a device keeps: the same question gets the same answer from it, and nothing
// else can be asked of it.
import { parse } from 'graphql';
import { describe, expect, it } from 'vitest';
import { LEDGER_QUERY, ledgerRows, valueSources } from '$lib/consent/ledgerRows';
import { heldSources } from '$lib/consent/heldSources';
import { sqlite } from './dialect';
import { memoryDb } from './memoryDb';
import { MODELS } from './model';
import { createEngine } from './read';
import { keepSlice, sliceKept, sliceOf } from './slice';
import { createWriter } from './write';

const doc = parse(LEDGER_QUERY);
const at = (t: string) => `api::${t}.${t}`;

/** Two rikmas that share a member; the first has something of every kind. */
async function server() {
  const { db, run } = memoryDb([...MODELS.keys()], ['alter table "users-permissions_user" add column password text']);
  const w = createWriter(run, sqlite);
  const live = { publishedAt: '2026-01-01T00:00:00.000Z' };
  const person = (username: string) => w.create('plugin::users-permissions.user', { username, email: `${username}@example.test` }, { password: 'hash' });
  const [dana, avi] = [await person('dana'), await person('avi')];
  const first = await w.create(at('project'), { projectName: 'first', user_1s: [dana, avi], ...live });
  const second = await w.create(at('project'), { projectName: 'second', user_1s: [avi], ...live });
  const stage = await w.create(at('mesimabetahalich'), { project: first, perhour: 100, ...live });
  const approval = await w.create(at('finiapruval'), { mesimabetahalich: stage, archived: true, noofhours: 2, why: 'private words', ...live });
  const mission = await w.create(at('finnished-mission'), { project: first, users_permissions_user: dana, mesimabetahalich: stage, missionName: 'Sewing', noofhours: 2, perhour: 100, total: 200, ...live });
  await w.create(at('rikmash'), { project: first, owner_project: second, name: 'Loom', total: 50.5, ...live });
  await w.create(at('sale'), { project: first, users_permissions_user: avi, in: 80, holderStatus: 'self', splited: false, note: 'private note', ...live });
  const divided = await w.create(at('sale'), { project: first, users_permissions_user: avi, in: 60, splited: true, ...live });
  const split = await w.create(at('tosplit'), {
    project: first, finished: true, sales: [divided], ...live,
    hervachti: [{ users_permissions_user: dana, amount: 60, mekabel: true }, { users_permissions_user: avi, amount: 0, noten: true }]
  });
  await w.create(at('haluka'), { project: first, tosplit: split, usersend: avi, userrecive: dana, amount: 60, confirmed: false, ...live });
  return { db, run, w, live, dana, avi, first, second, mission, approval, divided };
}

const device = () => memoryDb([]);
const ask = (run: Parameters<typeof createEngine>[0], id: number) => createEngine(run, sqlite).read(LEDGER_QUERY, { id: String(id) });

describe('a copy of the rikma on a device', () => {
  it('answers the question it was made for exactly as the server does', async () => {
    const { run, first, mission, approval, dana, avi, second } = await server();
    const copy = device();
    await keepSlice(copy.run, `project:${first}`, 'a', 5, await sliceOf(run, sqlite, doc, { id: String(first) }));

    const [there, here] = [await ask(run, first), await ask(copy.run, first)];
    expect(here).toEqual(there);
    expect(await sliceKept(copy.run, `project:${first}`)).toEqual({ tag: 'a', at: 5 });
    expect(await sliceKept(copy.run, 'project:999')).toBeNull();

    const { value, held } = ledgerRows((here as any).project.data);
    expect(valueSources(value)).toEqual([
      { account: `value/user:${dana}`, source: `finnished-mission:${mission}`, amount: '20000', basis: { minutes: 120, perhour: 100 }, because: [`finiapruval:${approval}`] },
      { account: `value/rikma:${second}`, source: expect.stringMatching(/^rikmash:/), amount: '5050' }
    ]);
    // 80 not divided yet, and 60 of the split still on its way.
    expect(heldSources(held).filter((r) => r.account === `held/user:${avi}`).reduce((n, r) => n + BigInt(r.amount), 0n)).toBe(14000n);
  });

  it('holds nothing the question does not name', async () => {
    const { run, first } = await server();
    const text = JSON.stringify(await sliceOf(run, sqlite, doc, { id: String(first) }));
    for (const secret of ['example.test', 'hash', 'private words', 'private note']) expect(text).not.toContain(secret);

    const copy = device();
    await keepSlice(copy.run, 'x', 'a', 1, JSON.parse(text));
    await expect(createEngine(copy.run, sqlite).read('query($id: ID!) { project(id: $id) { data { attributes { restime } } } }', { id: String(first) })).rejects.toThrow(/no such column/);
  });

  it('follows the server when a row is gone, and leaves what another rikma still needs', async () => {
    const { run, db, first, second, mission } = await server();
    const copy = device();
    const bring = async (id: number, tag: string) => keepSlice(copy.run, `project:${id}`, tag, 1, await sliceOf(run, sqlite, doc, { id: String(id) }));
    await bring(first, 'a');
    await bring(second, 'a');
    db.exec(`delete from finnished_missions where id = ${mission}`);
    db.exec(`delete from finnished_missions_project_links where finnished_mission_id = ${mission}`);
    db.exec(`delete from projects_user_1_s_links where project_id = ${first}`);
    await bring(first, 'b');

    expect(await ask(copy.run, first)).toEqual(await ask(run, first));
    // avi has left the first rikma's list and is still in the second one's.
    expect(await ask(copy.run, second)).toEqual(await ask(run, second));
    expect(await copy.run('select id from finnished_missions where id = ?1', [mission])).toEqual([]);
  });

  it('is made only of whole lists and of nobody’s own question', async () => {
    const { run, first } = await server();
    const slice = (q: string) => sliceOf(run, sqlite, parse(q), { id: String(first) });
    await expect(slice('query($id: ID!) { project(id: $id) { data { attributes { sales { data { id } } } } } }')).rejects.toThrow(/a page of a list/);
    await expect(slice('{ sales(pagination: { limit: -1 }) { data { id } } }')).rejects.toThrow(/a copy of Query.sales/);
  });
});
