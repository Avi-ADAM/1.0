import { beforeEach, describe, expect, it, vi } from 'vitest';

const applied = vi.fn();
vi.mock('$lib/server/plugins/installs', async (original) => ({ ...(await original<object>()), applyPluginDecision: (...a: unknown[]) => applied(...a) }));
vi.mock('$lib/server/stake/quorum', () => ({ quorumIds: async (_run: unknown, _pid: string, ids: string[]) => ids }));

const settled = vi.hoisted(() => vi.fn());
vi.mock('$lib/server/decision/question', () => ({ settleQuestion: settled }));

import { voteOnDecisionConfig } from './voteOnDecision';

/** Decision 50 stands in rikma 7 (members 1 and 2; 1 has agreed). Rikma 9 is member 2's alone. */
function vote(params: Record<string, unknown>, stored: Record<string, unknown> = {}) {
  const calls: string[] = [];
  const members: Record<string, string[]> = { '7': ['1', '2'], '9': ['2'] };
  const strapi = {
    execute: async (qid: string, vars: any) => {
      calls.push(qid);
      if (qid === '159getDecisionForVote') {
        const attributes = {
          kind: 'plugin',
          archived: false,
          projects: { data: [{ id: '7' }] },
          vots: [{ what: true, order: 0, ide: 1, users_permissions_user: { data: { id: '1' } } }],
          ...stored
        };
        return { data: { decision: { data: { id: '50', attributes } } } };
      }
      if (qid === '3projectJSONQue') {
        return { data: { project: { data: { attributes: { user_1s: { data: members[String(vars.pid)].map((id) => ({ id })) } } } } } };
      }
      return { data: {} };
    }
  };
  const run = (voteOnDecisionConfig.graphqlOperation as any)({ decisionId: '50', projectId: '7', kind: 'plugin', ...params }, { userId: '2', jwt: 'x' }, { strapi });
  return { calls, run: run as Promise<any> };
}

beforeEach(() => applied.mockClear());

describe('voteOnDecision trusts the stored decision, not the caller', () => {
  it('the last yes closes it and applies what was approved', async () => {
    const { calls, run } = vote({});
    expect((await run).data.consensus).toBe(true);
    expect(calls).toContain('160archiveDecision');
    expect(applied).toHaveBeenCalledTimes(1);
  });

  it('a wrong kind from the client still applies the stored one', async () => {
    await vote({ kind: 'pic' }).run;
    expect(applied).toHaveBeenCalledTimes(1);
  });

  it('a decision of another rikma is not closed by this one’s members', async () => {
    const { calls, run } = vote({ projectId: '9' });
    await expect(run).rejects.toThrow(/another rikma/);
    expect(calls).not.toContain('160archiveDecision');
  });

  it('a bilateral claim cannot be closed as an ordinary decision', async () => {
    const { calls, run } = vote({ kind: 'pic' }, { kind: 'saleClaim' });
    await expect(run).rejects.toThrow(/saleClaim/);
    expect(calls).not.toContain('160archiveDecision');
  });
});

describe('a question that was decided is told in its own words', () => {
  const said = async (go: boolean) => {
    settled.mockResolvedValue({ title: 'New package', go });
    const result = await vote({ kind: 'question' }, { kind: 'question' }).run;
    return voteOnDecisionConfig.notification!.templatesFor!({}, result)?.title.en;
  };

  it('what was agreed, also when it is to leave it as it is', async () => {
    expect(await said(true)).toBe('The rikma agreed: New package');
    expect(await said(false)).toBe('It stays as it is: New package');
  });

  it('every other kind keeps the general words', async () => {
    const result = await vote({}).run;
    expect(voteOnDecisionConfig.notification!.templatesFor!({}, result)).toBeUndefined();
  });
});
