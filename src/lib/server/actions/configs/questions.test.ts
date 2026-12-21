import { beforeEach, describe, expect, it, vi } from 'vitest';

const q = vi.hoisted(() => ({
  findQuestion: vi.fn(), openQuestion: vi.fn(), readQuestionRow: vi.fn(), rikmaOf: vi.fn(), settleQuestion: vi.fn(),
  questionView: vi.fn((row: any) => ({ decisionId: row.id, status: row.archived ? 'decided' : 'open', title: 'Raise the price' }))
}));
vi.mock('$lib/server/decision/question', () => q);
const set = vi.hoisted(() => ({ now: null as any }));
vi.mock('$lib/server/plugins/installs', () => ({ readToolset: vi.fn(async () => set.now) }));

import { askRikmaConfig, proposeQuestionConfig } from './questions';

const question = { title: 'Raise the price', fields: [{ key: 'price', label: 'Price', type: 'number', value: 480 }] };
const context: any = { userId: '7', fetch: vi.fn() };
const call = (config: any, params: any) => config.graphqlOperation({ projectId: '2', externalId: 'p1', question, ...params }, context, { strapi: { execute: vi.fn() } });
const page = 'https://courses.example/inside';

beforeEach(() => {
  vi.clearAllMocks();
  set.now = { off: [], catalog: [], custom: [{ kind: 'custom', key: 'c-courses1', name: 'Courses', description: '', page, door: null, on: true }] };
  q.rikmaOf.mockResolvedValue({ memberIds: ['7', '8'], restime: 'feh' });
  q.findQuestion.mockResolvedValue(null);
  q.openQuestion.mockResolvedValue({ decisionId: '11', decided: false });
  q.readQuestionRow.mockResolvedValue({ id: '11', archived: false });
  q.settleQuestion.mockResolvedValue({ decisionId: '11', status: 'decided' });
});

describe('askRikma — code outside 1lev1', () => {
  it('signs for nobody, whoever the key belongs to', async () => {
    const r = await call(askRikmaConfig, { askedBy: 'Shop' });
    expect(r.data).toMatchObject({ created: true, decision: { decisionId: '11', status: 'open' } });
    expect(q.openQuestion.mock.calls[0][1]).toMatchObject({ signedBy: null, source: { kind: 'site', key: 'site', name: 'Shop' } });
  });

  it('is not callable from the browser', () => {
    expect(askRikmaConfig.access).toEqual(['serviceAdmin']);
  });

  it('a retry gets the decision that is there; anew only once it was decided', async () => {
    q.findQuestion.mockResolvedValue({ id: '5', archived: false });
    expect((await call(askRikmaConfig, { again: true })).data).toMatchObject({ created: false, decision: { decisionId: '5' } });
    q.findQuestion.mockResolvedValue({ id: '5', archived: true });
    expect((await call(askRikmaConfig, {})).data.created).toBe(false);
    expect(q.openQuestion).not.toHaveBeenCalled();
    expect((await call(askRikmaConfig, { again: true })).data.created).toBe(true);
  });

  it('a tool asks only from its own page, and only while it is on', async () => {
    await call(askRikmaConfig, { pluginKey: 'c-courses1', aud: 'https://courses.example' });
    expect(q.openQuestion.mock.calls[0][1].source).toEqual({ kind: 'tool', key: 'c-courses1', name: 'Courses' });
    await expect(call(askRikmaConfig, { pluginKey: 'c-courses1', aud: 'https://other.example' })).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    set.now.custom[0].on = false;
    await expect(call(askRikmaConfig, { pluginKey: 'c-courses1', aud: 'https://courses.example' })).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('names the field that is wrong, and says when the backend cannot keep it', async () => {
    await expect(call(askRikmaConfig, { question: { title: '' } })).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    await expect(call(askRikmaConfig, { externalId: 'a b' })).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    q.openQuestion.mockRejectedValue(new Error('Field "question" is not defined'));
    await expect(call(askRikmaConfig, {})).rejects.toMatchObject({ code: 'UNAVAILABLE' });
  });
});

describe('proposeQuestion — a member brings it from a store plugin', () => {
  it("carries that member's yes", async () => {
    await call(proposeQuestionConfig, { pluginKey: 'promo' });
    expect(q.openQuestion.mock.calls[0][1]).toMatchObject({ signedBy: '7', source: { kind: 'plugin', key: 'promo' } });
  });

  it('a rikma of one decides at once', async () => {
    q.openQuestion.mockResolvedValue({ decisionId: '11', decided: true });
    expect((await call(proposeQuestionConfig, { pluginKey: 'promo' })).data.decision.status).toBe('decided');
    expect(q.settleQuestion).toHaveBeenCalledWith(expect.anything(), '11', '2', 'vote', expect.anything());
  });

  it('not from a plugin the rikma put away, nor from one that brings no decisions', async () => {
    set.now.off = ['promo'];
    await expect(call(proposeQuestionConfig, { pluginKey: 'promo' })).rejects.toMatchObject({ code: 'TOOL_OFF' });
    await expect(call(proposeQuestionConfig, { pluginKey: 'nope' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
