import { beforeEach, describe, expect, it, vi } from 'vitest';

const { executeAction } = vi.hoisted(() => ({ executeAction: vi.fn() }));
vi.mock('../index.js', () => ({ actionService: { executeAction } }));
vi.mock('$lib/server/strapiUrl.js', () => ({ STRAPI_GRAPHQL: 'http://strapi/graphql' }));
// The catalog's translations are read and bought elsewhere; here nothing is known by another name.
vi.mock('$lib/server/translation/vocabMap.js', () => ({ findVocabByName: async () => null }));
vi.mock('$lib/server/translation/vocabImport.js', () => ({ warmVocab: async () => 0 }));

import { createPersonalResourceConfig } from './createPersonalResource';
import type { ActionExecutionHandler } from '../types';

const create = createPersonalResourceConfig.graphqlOperation as ActionExecutionHandler;

/** A catalog that knows "Projector" as row 7. */
function world() {
  const sent: { query: string; variables: any }[] = [];
  const fetch = vi.fn(async (_url: string, init: any) => {
    const body = JSON.parse(init.body);
    sent.push(body);
    let data: any = {};
    if (body.query.includes('PersonalResourceFindTemplate')) {
      data = { mashaabims: { data: body.variables.name.toLowerCase() === 'projector' ? [{ id: '7' }] : [] } };
    } else if (body.query.includes('PersonalResourceCreateTemplate')) {
      data = { createMashaabim: { data: { id: '8' } } };
    } else if (body.query.includes('PersonalResourceCreate(')) {
      data = { createSp: { data: { id: '90', attributes: { name: body.variables.data.name } } } };
    }
    return { json: async () => ({ data }) } as any;
  });
  const of = (what: string) => sent.filter((b) => b.query.includes(what)).map((b) => b.variables);
  return {
    ctx: { userId: '9', jwt: 'j', lang: 'en', fetch } as any,
    sent,
    template: () => of('PersonalResourceCreateTemplate'),
    resource: () => of('PersonalResourceCreate(').map((v) => v.data)
  };
}

beforeEach(() => executeAction.mockReset());

describe('createPersonalResource', () => {
  it('ties a known thing to its template without making another', async () => {
    const w = world();
    const res: any = await create({ name: ' Projector ', price: 350, kindOf: 'daily', picIds: ['3', '1', 'x', '3', '5', '6', '7', '8'] }, w.ctx, {} as any);
    expect(w.template()).toEqual([]);
    expect(w.resource()).toEqual([
      expect.objectContaining({
        name: 'Projector', mashaabim: '7', price: 350, myp: 350, unit: 1, users_permissions_user: '9', kindOf: 'daily',
        pics: ['3', '1', '5', '6', '7']
      })
    ]);
    expect(res.data).toEqual({ id: '90', name: 'Projector', mashaabimId: '7', matanotId: null, saleError: null });
    expect(executeAction).not.toHaveBeenCalled();
  });

  it('makes a template for an unknown thing, with none of what is the person’s own', async () => {
    const w = world();
    await create({ name: 'Kiln', descrip: 'in my yard', price: 900, linkto: 'https://me.example' }, w.ctx, {} as any);
    expect(w.template()[0].data).toMatchObject({ name: 'Kiln', kindOf: 'total', descrip: '', price: 0, linkto: '' });
    expect(w.resource()[0]).toMatchObject({ mashaabim: '8', descrip: 'in my yard', price: 900 });
  });

  it('keeps the template picked in the form, whatever the name became', async () => {
    const w = world();
    await create({ name: 'Projector Epson', mashaabimId: '7' }, w.ctx, {} as any);
    expect(w.sent).toHaveLength(1);
    expect(w.resource()[0]).toMatchObject({ name: 'Projector Epson', mashaabim: '7' });
  });

  it('puts it on sale after it is saved', async () => {
    executeAction.mockResolvedValue({ success: true, data: { matanotId: '55' } });
    const w = world();
    const res: any = await create({ name: 'Projector', price: 350, offerScope: 'both' }, w.ctx, {} as any);
    expect(executeAction).toHaveBeenCalledExactlyOnceWith(
      'publishUserResourceAsProduct', { spId: '90', offerScope: 'both', price: 350 }, w.ctx
    );
    expect(res.data).toMatchObject({ matanotId: '55', saleError: null });
  });

  it('a sale that failed is told beside the saved resource', async () => {
    executeAction.mockResolvedValue({ success: false, error: { code: 'X', message: 'the name was refused' } });
    const w = world();
    const res: any = await create({ name: 'Projector', price: 350, offerScope: 'customers' }, w.ctx, {} as any);
    expect(res.data).toMatchObject({ id: '90', matanotId: null, saleError: 'the name was refused' });
  });

  it('writes nothing without a name, or for sale without a price', async () => {
    const w = world();
    await expect(create({ name: '  ' }, w.ctx, {} as any)).rejects.toThrow();
    await expect(create({ name: 'Projector', offerScope: 'both' }, w.ctx, {} as any)).rejects.toThrow();
    expect(w.sent).toEqual([]);
  });
});
