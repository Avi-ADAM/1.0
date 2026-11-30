import { describe, it, expect } from 'vitest';
import { counterDecisionConfig } from './counterDecision';
import { decodeRounds } from '$lib/decision/terms';
import { standingConsensus, standingOrder, standingVerdict } from '$lib/decision/rounds';

const vote = (who: string, what = true, order = 0) => ({
  what,
  order,
  ide: Number(who),
  zman: '2026-11-01T00:00:00.000Z',
  users_permissions_user: { data: { id: who } }
});

function harness(decision: Record<string, any>) {
  const calls: { qid: string; vars: any }[] = [];
  const strapi = {
    execute: async (qid: string, vars: any) => {
      calls.push({ qid, vars });
      if (qid === 'decisionRoundRead') {
        return {
          data: {
            decision: {
              data: {
                id: '50',
                attributes: {
                  kind: 'pubdes',
                  archived: false,
                  newpubdes: '<p>new text</p>',
                  vots: [vote('1'), vote('2', false)],
                  negodes: [],
                  timegrama: { data: { id: '900', attributes: { done: true } } },
                  projects: {
                    data: [
                      {
                        id: '7',
                        attributes: {
                          restime: 'sth',
                          publicDescription: '<p>today</p>',
                          user_1s: { data: [{ id: '1' }, { id: '2' }] }
                        }
                      }
                    ]
                  },
                  ...decision
                }
              }
            }
          }
        };
      }
      return { data: {} };
    }
  };
  const run = (params: Record<string, any>, userId = '2') =>
    (counterDecisionConfig.graphqlOperation as any)(
      { projectId: '7', decisionId: '50', ...params },
      { userId, jwt: 'x' },
      { strapi }
    );
  return { calls, run };
}

describe('counterDecision', () => {
  it('puts another version on the table: new round, history kept, clock restarted', async () => {
    const { calls, run } = harness({});
    const res = await run({ terms: { text: '<p>my version</p>' }, why: 'shorter' });
    expect(res.data.round).toBe(2);

    const write = calls.find((c) => c.qid === 'decisionRoundCounter')!.vars;
    expect(write.newpubdes).toBe('<p>my version</p>');
    expect(write.newprides).toBeUndefined(); // only this kind's field is written
    // the proposer's version is the record, the counter is the standing round
    expect(decodeRounds(write.negodes)).toEqual([
      { order: 0, by: '1', at: '2026-11-01T00:00:00.000Z', terms: { text: '<p>new text</p>' } }
    ]);
    expect(standingOrder(write.vots)).toBe(2);
    expect(standingVerdict(write.vots)).toBe('apply'); // the old objection no longer holds
    expect(standingConsensus(write.vots, ['1', '2'])).toBe(false); // 1's yes was to the old text
    expect(write.vots.at(-1)).toMatchObject({ what: true, why: 'shorter', order: 2, users_permissions_user: '2' });

    const clock = calls.find((c) => c.qid === '35updateTimeGrama')!.vars;
    expect(clock).toMatchObject({ id: '900', done: false });
  });

  it('"keep it as it is today" is a version too — the rikma’s current value', async () => {
    const { calls, run } = harness({});
    const res = await run({ keep: true });
    expect(res.data.keep).toBe(true);
    expect(calls.find((c) => c.qid === 'decisionRoundCounter')!.vars.newpubdes).toBe('<p>today</p>');
  });

  it('the same version again is not a round', async () => {
    const { calls, run } = harness({});
    const res = await run({ terms: { text: '<p>new text</p>' } });
    expect(res.data.unchanged).toBe(true);
    expect(calls.some((c) => c.qid === 'decisionRoundCounter')).toBe(false);
  });

  it('refuses a closed proposal, another rikma, an invalid version, and kinds with their own screen', async () => {
    await expect(harness({ archived: true }).run({ keep: true })).rejects.toThrow(/closed/);
    await expect(harness({ projects: { data: [{ id: '99', attributes: {} }] } }).run({ keep: true })).rejects.toThrow(
      /not of this rikma/
    );
    await expect(harness({ kind: 'name' }).run({ terms: { text: '   ' } })).rejects.toThrow(/valid version/);
    await expect(harness({ kind: 'saleClaim' }).run({ keep: true })).rejects.toThrow(/own screen/);
  });

  it('a second counter adds to the record and opens round 3', async () => {
    const { calls, run } = harness({
      vots: [vote('1'), vote('2', true, 2)],
      negodes: [{ name: 'pubdes:r0', rechdes: JSON.stringify({ order: 0, by: '1', at: null, terms: { text: 'a' } }) }]
    });
    const res = await run({ terms: { text: 'c' } }, '1');
    expect(res.data.round).toBe(3);
    const write = calls.find((c) => c.qid === 'decisionRoundCounter')!.vars;
    expect(decodeRounds(write.negodes).map((r) => r.order)).toEqual([0, 2]);
  });
});
