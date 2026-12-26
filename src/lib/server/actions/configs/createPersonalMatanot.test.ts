/**
 * Publishing a prepared product draft: one draft makes one product and one
 * rikma, however many times it is sent and wherever the first try stopped.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const media = vi.hoisted(() => ({ fetchPublicImage: vi.fn(), storeCheckedImage: vi.fn() }));
vi.mock('$lib/server/media/mediaStore', () => media);

import { createPersonalMatanotConfig } from './createPersonalMatanot.js';

const handler = createPersonalMatanotConfig.graphqlOperation as (p: any, c: any, u: any) => Promise<any>;
const context = { userId: '5', jwt: 'jwt', lang: 'he', fetch: (() => {}) as any };
const draftKey = `draft-${'a'.repeat(32)}`;
const params = { name: 'שעה אישית', price: 120, quant: -1, draftKey };

/** A Strapi small enough to read: one user, their rikmas and products. */
function fakeStrapi(fail: { link?: number; product?: number } = {}) {
  const db = { home: null as string | null, rikmas: [] as any[], products: [] as any[] };
  const execute = vi.fn(async (qid: string, v: any) => {
    await new Promise((r) => setTimeout(r, 1));
    switch (qid) {
      case '250getUserPersonalProject':
        return { data: { usersPermissionsUser: { data: { attributes: { username: 'דנה', personal_project: { data: db.home ? { id: db.home, attributes: {} } : null } } } } } };
      case 'rikmasOfMemberByName':
        return { data: { projects: { data: db.rikmas.filter((r) => r.name === v.name).map((r) => ({
          id: r.id,
          attributes: { projectName: r.name, user_1s: { data: r.members.map((id: string) => ({ id })) }, matanotofs: { data: db.products.filter((p) => p.projectcreates[0] === r.id) } }
        })) } } };
      case 'crWeaveFull':
        db.rikmas.push({ id: String(70 + db.rikmas.length), name: v.projectName, members: v.members });
        return { data: { createProject: { data: { id: db.rikmas.at(-1).id, attributes: { projectName: v.projectName } } } } };
      case '251setUserPersonalProject':
        if (fail.link && fail.link-- > 0) throw new Error('Forbidden access');
        db.home = v.pid;
        return { data: { updateUsersPermissionsUser: { data: { id: v.uid } } } };
      case 'productByDraftKey':
        return { data: { matanots: { data: db.products.filter((p) => p.externalKey === v.key).map((p) => ({ id: p.id, attributes: { origin: p.origin, projectcreates: { data: [{ id: p.projectcreates[0] }] } } })) } } };
      case 'createDraftProduct':
        if (fail.product && fail.product-- > 0) throw new Error('down');
        db.products.push({ id: String(300 + db.products.length), ...v.data });
        return { data: { createMatanot: { data: { id: db.products.at(-1).id } } } };
      default:
        throw new Error(`unexpected qid ${qid}`);
    }
  });
  return { db, util: { strapi: { execute } } };
}

beforeEach(() => {
  media.fetchPublicImage.mockReset();
  media.storeCheckedImage.mockReset();
});

describe('publishing a product draft', () => {
  it('makes one home rikma and one product, unlimited', async () => {
    const { db, util } = fakeStrapi();
    const out = await handler(params, context, util);
    expect(db.rikmas).toHaveLength(1);
    expect(db.home).toBe('70');
    expect(db.products).toHaveLength(1);
    expect(db.products[0]).toMatchObject({ quant: -1, origin: 'personal', owner_user: '5', projectcreates: ['70'] });
    expect(out.data).toMatchObject({ matanotId: '300', projectId: '70' });
  });

  it('answers a double click and a later repeat with the same product', async () => {
    const { db, util } = fakeStrapi();
    const [a, b] = await Promise.all([handler(params, context, util), handler(params, context, util)]);
    const c = await handler(params, context, util);
    expect(db.products).toHaveLength(1);
    expect(db.rikmas).toHaveLength(1);
    expect([a, b, c].map((r) => r.data.matanotId)).toEqual(['300', '300', '300']);
    expect(c.data.alreadyPublished).toBe(true);
  });

  it('a home rikma that could not be linked to the member is found again, not made again', async () => {
    const { db, util } = fakeStrapi({ link: 2 });
    expect((await handler(params, context, util)).data.projectId).toBe('70');
    expect(db.home).toBeNull();
    await handler({ ...params, draftKey: `draft-${'b'.repeat(32)}` }, context, util);
    expect(db.rikmas).toHaveLength(1);
    expect(db.home).toBe('70');
    expect(db.products).toHaveLength(2);
  });

  it('a new rikma whose product failed hosts the second try', async () => {
    const { db, util } = fakeStrapi({ product: 1 });
    const p = { ...params, newRikmaName: 'הסטודיו' };
    await expect(handler(p, context, util)).rejects.toThrow('down');
    await handler(p, context, util);
    expect(db.rikmas).toHaveLength(1);
    expect(db.products[0]).toMatchObject({ origin: 'project', owner_user: null });
  });

  it('stores the cover first, and a bad picture creates nothing', async () => {
    const { db, util } = fakeStrapi();
    media.fetchPublicImage.mockRejectedValueOnce(new Error('404'));
    await expect(handler({ ...params, coverUrl: 'https://a.com/x.jpg' }, context, util)).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    await expect(handler({ ...params, coverUrl: 'http://a.com/x.jpg' }, context, util)).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(db.rikmas).toHaveLength(0);

    media.fetchPublicImage.mockResolvedValueOnce({ bytes: new Uint8Array(1), declared: 'image/jpeg', fileName: 'x.jpg' });
    media.storeCheckedImage.mockResolvedValueOnce({ uploadId: '9' });
    await handler({ ...params, coverUrl: 'https://a.com/x.jpg' }, context, util);
    expect(db.products[0].pic).toBe('9');
  });
});
