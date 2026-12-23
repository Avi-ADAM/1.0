import { describe, expect, it, vi } from 'vitest';
import { setWishGuestViewConfig } from './setWishGuestView';
import { createRatsonConfig } from './createRatson';
import { updateRatsonDraftConfig } from './updateRatsonDraft';
import type { ActionConfig, ActionExecutionHandler } from '../types';

/** Who may open a wish's page is its owner's to say — on publishing, and at any time after. */

const OWNER = '10';

function world(attrs: Record<string, unknown> = {}, opts: { writeFails?: boolean } = {}) {
  const calls: { qid: string; vars: any }[] = [];
  const strapi = {
    execute: vi.fn(async (qid: string, vars: any) => {
      calls.push({ qid, vars });
      if (qid === '105queryRatsonWithProposals') {
        return {
          data: {
            ratson: {
              data: {
                id: '16',
                attributes: {
                  access_mode: 'free_threshold',
                  status_ratson: 'open',
                  users_permissions_users: { data: [{ id: OWNER }] },
                  ...attrs
                }
              }
            }
          }
        };
      }
      if (qid === '5crratson') return { data: { createRatson: { data: { id: '16' } } } };
      if (qid === 'setRatsonGuestView' && opts.writeFails) throw new Error('Unknown argument guestView');
      return { data: {} };
    })
  };
  const writes = () => calls.filter((c) => c.qid === 'setRatsonGuestView').map((c) => c.vars);
  return { strapi, writes };
}

const go = (config: ActionConfig, w: ReturnType<typeof world>, params: Record<string, unknown>, userId = OWNER) =>
  (config.graphqlOperation as ActionExecutionHandler)(
    params,
    { userId, jwt: 'jwt', fetch: (() => {}) as any } as any,
    { strapi: w.strapi } as any
  );

describe('setWishGuestView', () => {
  it('opens and closes the owner’s community wish', async () => {
    const w = world();
    await go(setWishGuestViewConfig, w, { ratsonId: '16', open: true });
    await go(setWishGuestViewConfig, w, { ratsonId: '16', open: false });
    expect(w.writes()).toEqual([
      { id: '16', open: true },
      { id: '16', open: false }
    ]);
  });

  it('is the owner’s alone, and never opens a private wish or a draft', async () => {
    const other = world();
    await expect(go(setWishGuestViewConfig, other, { ratsonId: '16', open: true }, '99')).rejects.toThrow(/owner/);
    const priv = world({ access_mode: 'personal' });
    await expect(go(setWishGuestViewConfig, priv, { ratsonId: '16', open: true })).rejects.toThrow(/community/);
    const draft = world({ status_ratson: 'draft' });
    await expect(go(setWishGuestViewConfig, draft, { ratsonId: '16', open: true })).rejects.toThrow(/community/);
    expect([...other.writes(), ...priv.writes(), ...draft.writes()]).toEqual([]);
  });

  it('says so when the write did not happen', async () => {
    await expect(go(setWishGuestViewConfig, world({}, { writeFails: true }), { ratsonId: '16', open: false })).rejects.toThrow();
  });
});

describe('publishing', () => {
  const wish = { name: 'סדנה', access_mode: 'free_threshold', guestView: true };

  it('a new community wish opens to guests; a private one, a draft, or one without the yes does not', async () => {
    const w = world();
    await go(createRatsonConfig, w, { ...wish, status_ratson: 'open' });
    expect(w.writes()).toEqual([{ id: '16', open: true }]);

    const closed = world();
    await go(createRatsonConfig, closed, { ...wish, access_mode: 'personal' });
    await go(createRatsonConfig, closed, { ...wish, status_ratson: 'draft' });
    await go(createRatsonConfig, closed, { name: 'סדנה', access_mode: 'free_threshold' }); // an older client
    expect(closed.writes()).toEqual([]);
  });

  it('a draft opens when it is published, not when it is saved', async () => {
    const w = world({ status_ratson: 'draft' });
    await go(updateRatsonDraftConfig, w, { ratsonId: '16', ...wish });
    expect(w.writes()).toEqual([]);
    await go(updateRatsonDraftConfig, w, { ratsonId: '16', publish: true, ...wish });
    expect(w.writes()).toEqual([{ id: '16', open: true }]);
  });

  it('a wish is published even when it could not be opened — it stays members only', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const out: any = await go(createRatsonConfig, world({}, { writeFails: true }), wish);
    expect(out).toMatchObject({ success: true, ratsonId: '16' });
  });
});
