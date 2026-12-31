/**
 * The order the home arrives in (PLAN_ONE_HOME stage 1): what waits for the member
 * is not held back by the deals, whose notices are many slow reads each.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

const DEALS = {
  usersPermissionsUser: {
    data: {
      id: '7',
      attributes: {
        projects_1s: { data: [] },
        sheiruts: { data: ['1', '2'].map((id) => ({ id, attributes: { isApruved: true, name: `deal ${id}` } })) }
      }
    }
  }
};

/** Runs the load against a server that takes `ms` for every answer (the deals' reads: ten times that). */
async function arrival(fail: string[] = []) {
  const asked: string[] = [];
  const t0 = Date.now();
  const fetch: any = async (_url: string, init: any) => {
    const body = JSON.parse(init.body);
    const qid = body.data?.queId ?? body.queId;
    asked.push(qid);
    await new Promise((r) => setTimeout(r, /^(123|397|417|472)/.test(qid) ? 1000 : 100));
    if (fail.includes(qid)) throw new Error('down');
    return new Response(JSON.stringify({ data: qid === '123dealsForUser' ? DEALS : {} }), {
      headers: { 'content-type': 'application/json' }
    });
  };
  const { streamed }: any = await load({ locals: { uid: '7', tok: 't' }, fetch, depends: () => {} } as any);
  const at: Record<string, number> = {};
  const value: Record<string, any> = {};
  for (const [k, p] of Object.entries<Promise<any>>(streamed)) {
    p.then((v) => ((at[k] = Date.now() - t0), (value[k] = v)), () => (at[k] = -1));
  }
  await vi.advanceTimersByTimeAsync(60_000);
  return { at, value, asked };
}

describe('/hub load', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    for (const m of ['log', 'warn', 'error'] as const) vi.spyOn(console, m).mockImplementation(() => {});
  });
  afterEach(() => vi.useRealTimers());

  it('sends the wishes on without waiting for the deals, which start after everything else', async () => {
    const { at, value, asked } = await arrival();
    expect(at.notices).toBe(200);
    expect(at.deals).toBeGreaterThan(at.brief);
    expect(value.deals).toEqual([]);
    expect(asked.indexOf('123dealsForUser')).toBeGreaterThan(asked.indexOf('421myWishNotices'));
    // What a deal owes is read once for it, not once per question asked about it.
    expect(asked.filter((q) => q === '397sheirutDealDue')).toHaveLength(2);
  });

  it('still brings both when the summary could not be read', async () => {
    const { at, value } = await arrival(['85levHubSummary']);
    expect(at.summary).toBe(-1);
    expect(value.notices).toMatchObject({ wish: [] });
    expect(value.deals).toEqual([]);
  });
});
