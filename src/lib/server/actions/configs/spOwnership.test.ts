import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Every action that takes an Sp by id is for its holder alone: Strapi lets any member's
 * token write any Sp. The real rules and handlers run over our own engine in memory.
 */
vi.mock('$lib/server/strapiUrl.js', () => ({ STRAPI_GRAPHQL: 'http://strapi/graphql', STRAPI_URL: 'http://strapi' }));

import { qids } from '../../../../routes/api/send/qids.js';
import { sqlite } from '$lib/dataLayer/dialect';
import { memoryDb } from '$lib/dataLayer/memoryDb';
import { mutate } from '$lib/dataLayer/mutate';
import { createEngine } from '$lib/dataLayer/read';
import { createWriter } from '$lib/dataLayer/write';
import { AuthorizationEngine } from '../AuthorizationEngine';
import type { ActionConfig, ActionExecutionHandler } from '../types';
import { archiveUserResourceConfig } from './archiveUserResource';
import { createMashaabimRequestConfig } from './createMashaabimRequest';
import { createResourceAction as createResourceConfig } from './createResource';
import { customizeOpenMashaabimConfig } from './customizeOpenMashaabim';
import { declineSpForMashaabimConfig } from './declineSpForMashaabim';
import { nominateSelfResourceConfig } from './nominateSelfResource';
import { proposeOnOpenMashaabimConfig } from './proposeOnOpenMashaabim';
import { publishUserResourceAsProductConfig } from './publishUserResourceAsProduct';
import { updateResourceRequestConfig } from './updateResourceRequest';

const TABLES = [
  'plugin::users-permissions.user',
  'plugin::upload.file',
  ...['project', 'sp', 'matanot', 'mashaabim', 'open-mashaabim'].map((name) => `api::${name}.${name}`)
];

async function world() {
  const { run } = memoryDb(TABLES);
  const writer = createWriter(run, sqlite);
  const engine = createEngine(run, sqlite);
  const writes: string[] = [];

  const answer = async (query: string, variables: any = {}): Promise<any> => {
    try {
      return { data: /^\s*mutation/.test(query) ? await mutate(writer, engine, query, variables) : await engine.read(query, variables) };
    } catch (e) {
      return { errors: [{ message: (e as Error).message }] };
    }
  };
  const asked = (query: string, variables?: any) => {
    if (/^\s*mutation/.test(query)) writes.push(query);
    return answer(query, variables);
  };
  const make = async (type: string, data: Record<string, unknown>): Promise<string> => {
    const r = await answer(`mutation($d: ${type}Input!) { m: create${type}(data: $d) { data { id } } }`, { d: data });
    if (r.errors) throw new Error(r.errors[0].message);
    return String(r.data.m.data.id);
  };
  const person = async (username: string) =>
    String(await writer.create('plugin::users-permissions.user', { username, email: `${username}@example.test` }));

  const owner = await person('owner');
  const other = await person('other');
  const publishedAt = new Date().toISOString();
  // Both are members, so only the ownership of the Sp can be what refuses.
  const rikma = await make('Project', { publishedAt, projectName: 'garden', user_1s: [owner, other] });
  const van = await make('Sp', { publishedAt, name: 'van', kindOf: 'total', price: 100, users_permissions_user: owner });
  const orphan = await make('Sp', { publishedAt, name: 'nobody’s', kindOf: 'total' });

  const strapi = {
    execute: async (qid: string, vars: any) => {
      const r = await asked((qids as Record<string, string>)[qid], vars);
      if (r.errors) throw new Error(`${qid}: ${r.errors[0].message}`);
      return r;
    }
  } as any;
  const context = (userId: string) =>
    ({
      userId,
      jwt: 'j',
      fetch: async (_url: string, init: any) => {
        const { query, variables } = JSON.parse(init.body);
        const body = await asked(query, variables);
        return { ok: true, json: async () => body };
      }
    }) as any;

  const allowed = (config: ActionConfig, userId: string, params: any) =>
    new AuthorizationEngine(strapi).authorize(userId, config.authRules, params, context(userId));
  /** What the action service does: the rules, then the handler. */
  const act = async (config: ActionConfig, userId: string, params: any) => {
    const auth = await allowed(config, userId, params);
    if (!auth.authorized) return { refused: true, reason: auth.reason };
    await (config.graphqlOperation as ActionExecutionHandler)(params, context(userId), { strapi, notifier: null } as any);
    return { refused: false };
  };
  const sp = async (id: string) => {
    const r = await answer(`{ sp(id: "${id}") { data { attributes { name price archived users_permissions_user { data { id } } } } } }`);
    const { users_permissions_user, ...rest } = r.data.sp.data.attributes;
    return { ...rest, owner: String(users_permissions_user.data?.id ?? '') };
  };
  return { owner, other, rikma, van, orphan, writes, act, allowed, sp };
}

let w: Awaited<ReturnType<typeof world>>;
beforeEach(async () => {
  w = await world();
});

const HOLDER_ONLY = /Only the holder of this resource/;

describe('updateResourceRequest', () => {
  const edit = (id: string) => ({ id, name: 'blue van', kindOf: 'total', price: 5 });

  it('the holder saves their own resource', async () => {
    expect(await w.act(updateResourceRequestConfig, w.owner, edit(w.van))).toEqual({ refused: false });
    expect(await w.sp(w.van)).toMatchObject({ name: 'blue van', price: 5, owner: w.owner });
  });

  it('another member is refused, and nothing is written', async () => {
    const before = await w.sp(w.van);
    expect(await w.act(updateResourceRequestConfig, w.other, edit(w.van))).toMatchObject({ refused: true, reason: expect.stringMatching(HOLDER_ONLY) });
    expect(w.writes).toEqual([]);
    expect(await w.sp(w.van)).toEqual(before);
  });

  it('a resource with no holder, or none at all, is nobody’s to take', async () => {
    for (const id of [w.orphan, '999']) {
      expect(await w.act(updateResourceRequestConfig, w.other, edit(id))).toMatchObject({ refused: true });
    }
    expect(w.writes).toEqual([]);
  });
});

describe('archiveUserResource', () => {
  it('the holder removes their own; another member does not', async () => {
    expect(await w.act(archiveUserResourceConfig, w.other, { spId: w.van })).toMatchObject({ refused: true });
    expect(w.writes).toEqual([]);
    expect(await w.act(archiveUserResourceConfig, w.owner, { spId: w.van })).toEqual({ refused: false });
    expect(await w.sp(w.van)).toMatchObject({ archived: true, owner: w.owner });
  });
});

describe('publishUserResourceAsProduct', () => {
  it('already refused another member, before any write', async () => {
    await expect(w.act(publishUserResourceAsProductConfig, w.other, { spId: w.van, offerScope: 'both' })).rejects.toThrow(/owner/);
    expect(w.writes).toEqual([]);
  });
});

describe('the actions that offer an Sp by id', () => {
  const cases: [string, ActionConfig, string][] = [
    ['createMashaabimRequest', createMashaabimRequestConfig, 'spId'],
    ['proposeOnOpenMashaabim', proposeOnOpenMashaabimConfig, 'spId'],
    ['customizeOpenMashaabim', customizeOpenMashaabimConfig, 'spId'],
    ['declineSpForMashaabim', declineSpForMashaabimConfig, 'spId'],
    ['nominateSelfResource', nominateSelfResourceConfig, 'spId'],
    ['createResource', createResourceConfig, 'existingSpId']
  ];

  it.each(cases)('%s takes the caller’s own only', async (_key, config, param) => {
    const params = { projectId: w.rikma, openMashaabimId: '1', name: 'van', [param]: w.van };
    expect(await w.allowed(config, w.owner, params)).toMatchObject({ authorized: true });
    expect(await w.allowed(config, w.other, params)).toMatchObject({ authorized: false, reason: expect.stringMatching(HOLDER_ONLY) });
    expect(w.writes).toEqual([]);
  });

  it('naming no resource still makes a new one, where the action does that', async () => {
    for (const config of [nominateSelfResourceConfig, createResourceConfig]) {
      expect(await w.allowed(config, w.other, { projectId: w.rikma, name: 'van' })).toMatchObject({ authorized: true });
    }
  });
});
