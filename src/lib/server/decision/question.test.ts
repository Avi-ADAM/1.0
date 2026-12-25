import { beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeDraft } from '$lib/decision/question';
import { normalizeTerms, keepTerms, termsFromDecision, termsToDecisionVars, sameTerms } from '$lib/decision/terms';

const tellSite = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('$lib/server/webhooks/questionEvents', () => ({ tellSite }));
const hooks = vi.hoisted(() => ({ onDecision: vi.fn(() => [{ kind: 'note', data: { id: 'n1', text: 'agreed' } }]) }));
vi.mock('$lib/plugins/hosted', () => ({
  hostedPlugin: (key: string) => (key === 'notes' ? { key, kinds: { note: (r: any) => r }, onDecision: hooks.onDecision } : null)
}));

import { findQuestion, listQuestions, openQuestion, questionView, readQuestionRow, settleQuestion } from './question';

/** A backend that keeps decisions the way Strapi hands them back. */
function backend() {
  const decisions = new Map<string, any>();
  const records: any[] = [];
  const calls: string[] = [];
  let next = 1;
  const wrap = (id: string) => ({ id, attributes: decisions.get(id) });
  const votsOf = (v: any[]) => v.map((x) => ({ ...x, users_permissions_user: { data: { id: String(x.users_permissions_user) } } }));
  const run = async (qid: string, vars: any): Promise<any> => {
    calls.push(qid);
    switch (qid) {
      case 'questionCreate': {
        const id = String(next++);
        decisions.set(id, {
          kind: 'question',
          archived: vars.archived,
          createdAt: vars.publishedAt,
          question: structuredClone(vars.question),
          questionRef: vars.ref,
          projects: { data: vars.projectIds.map((p: string) => ({ id: p })) },
          vots: votsOf(vars.vots),
          timegrama: { data: null }
        });
        return { data: { createDecision: { data: { id } } } };
      }
      case '32createTimeGrama':
        decisions.get(vars.decision).timegrama = { data: { id: '9', attributes: { date: vars.date, done: false } } };
        return {};
      case 'questionRead':
        return { data: { decision: { data: decisions.has(vars.id) ? wrap(vars.id) : null } } };
      case 'questionFind':
        return { data: { decisions: { data: [...decisions.keys()].reverse().filter((k) => decisions.get(k).questionRef === vars.ref).slice(0, 1).map(wrap) } } };
      case 'questionsOfAsker': {
        const all = [...decisions.keys()].reverse().filter((k) => decisions.get(k).questionRef.startsWith(vars.prefix));
        return { data: { decisions: { data: all.slice(vars.start, vars.start + vars.limit).map(wrap), meta: { pagination: { total: all.length } } } } };
      }
      case 'questionSettle':
        decisions.get(vars.id).question = structuredClone(vars.question);
        return {};
      case 'pluginRecordsList':
        return { data: { pluginRecords: { data: [], meta: { pagination: { total: 0 } } } } };
      case 'pluginRecordsByIds':
        return { data: { pluginRecords: { data: [] } } };
      case 'pluginRecordCount':
        return { data: { pluginRecords: { meta: { pagination: { total: 0 } } } } };
      case 'pluginRecordCreate':
        records.push(vars.data);
        return { data: { createPluginRecord: { data: { id: '1', attributes: { updatedAt: 'x' } } } } };
      default:
        throw new Error(`unexpected ${qid}`);
    }
  };
  return { run, decisions, records, calls };
}

const draft = normalizeDraft({
  title: 'Publish the post',
  fields: [
    { key: 'when', label: 'Date', type: 'date', value: '2027-01-10' },
    { key: 'budget', label: 'Budget', type: 'number', max: 500, value: 100 }
  ]
});
const two = { memberIds: ['1', '2'], restime: 'feh' };
const site = { kind: 'site', key: 'site', name: 'Shop' } as const;
const now = new Date('2026-12-21T10:00:00Z');

describe('a question put to the rikma', () => {
  beforeEach(() => vi.clearAllMocks());

  it('from a site: signed by nobody, so silence has nothing to complete yet', async () => {
    const b = backend();
    const { decisionId, decided } = await openQuestion(b.run, { projectId: '5', source: site, externalId: '7', draft, signedBy: null, rikma: two }, now);
    expect(decided).toBe(false);
    const view = questionView((await readQuestionRow(b.run, decisionId))!, two.memberIds, '5');
    expect(view).toMatchObject({
      externalId: '7',
      status: 'open',
      go: true,
      values: { when: '2027-01-10', budget: 100 },
      round: 1,
      votes: { yes: 0, members: 2 },
      backed: false,
      deadline: null,
      decidedBy: null
    });
    expect(view.url).toMatch(/\/moach\/5\/votes\/decision\/1$/);
  });

  it('even in a rikma of one, a site decides nothing by itself', async () => {
    const b = backend();
    const out = await openQuestion(b.run, { projectId: '5', source: site, externalId: '7', draft, signedBy: null, rikma: { memberIds: ['1'], restime: 'feh' } }, now);
    expect(out.decided).toBe(false);
  });

  it('from a member: their yes is on it and the clock runs', async () => {
    const b = backend();
    const { decisionId } = await openQuestion(
      b.run,
      { projectId: '5', source: { kind: 'plugin', key: 'notes', name: '' }, externalId: 'n1', draft, signedBy: '1', rikma: two },
      now
    );
    const view = questionView((await readQuestionRow(b.run, decisionId))!, two.memberIds, '5');
    expect(view).toMatchObject({ votes: { yes: 1, members: 2 }, backed: true, deadline: '2026-12-23T10:00:00.000Z' });
  });

  it('is found by the asker’s own id, the latest one, and never by another asker’s', async () => {
    const b = backend();
    const ask = (source: any, externalId: string) => openQuestion(b.run, { projectId: '5', source, externalId, draft, signedBy: null, rikma: two }, now);
    await ask(site, '7');
    await ask(site, '7');
    await ask({ kind: 'tool', key: 'c-site', name: 'x' }, '7');
    expect((await findQuestion(b.run, '5', site, '7'))?.id).toBe('2');
    expect(await findQuestion(b.run, '5', site, '8')).toBeNull();
    expect((await listQuestions(b.run, '5', site)).rows.map((r) => r.id)).toEqual(['2', '1']);
  });
});

describe('once it is decided', () => {
  beforeEach(() => vi.clearAllMocks());

  it('the site is told what was agreed, once', async () => {
    const b = backend();
    const { decisionId } = await openQuestion(b.run, { projectId: '5', source: site, externalId: '7', draft, signedBy: null, rikma: two }, now);
    const row = b.decisions.get(decisionId);
    row.archived = true;
    row.question.answer = { go: true, values: { when: '2027-02-01', budget: 60 } };
    const view = await settleQuestion(b.run, decisionId, '5', 'silence', { memberIds: two.memberIds }, now);
    expect(view).toMatchObject({ status: 'decided', go: true, values: { when: '2027-02-01', budget: 60 }, decidedBy: 'silence', decidedAt: now.toISOString() });
    await settleQuestion(b.run, decisionId, '5', 'vote', { memberIds: two.memberIds }, now);
    await vi.waitFor(() => expect(tellSite).toHaveBeenCalledTimes(1));
    expect(tellSite).toHaveBeenCalledWith('decision.decided', '5', view, b.run, undefined);
  });

  it('a store plugin’s own records follow', async () => {
    const b = backend();
    const { decisionId } = await openQuestion(
      b.run,
      { projectId: '5', source: { kind: 'plugin', key: 'notes', name: '' }, externalId: 'n1', draft, signedBy: '2', rikma: two },
      now
    );
    await settleQuestion(b.run, decisionId, '5', 'vote', { memberIds: two.memberIds }, now);
    expect(hooks.onDecision).toHaveBeenCalledWith({ externalId: 'n1', go: true, values: draft.answer.values }, { note: [] });
    expect(b.records).toEqual([expect.objectContaining({ pluginKey: 'notes', recordId: 'n1', data: { text: 'agreed' }, updatedByUser: '2' })]);
    expect(tellSite).not.toHaveBeenCalled();
  });

  it('what a member brought stays written, and no site is told', async () => {
    const b = backend();
    const { decisionId } = await openQuestion(
      b.run,
      {
        projectId: '5',
        source: { kind: 'member', key: '1', name: 'Noa' },
        externalId: 'a1',
        draft: { ...draft, link: 'https://docs.example/plan' },
        preview: { name: 'The plan' },
        signedBy: '1',
        rikma: two
      },
      now
    );
    const view = await settleQuestion(b.run, decisionId, '5', 'silence', { memberIds: two.memberIds }, now);
    expect(view).toMatchObject({ externalId: 'a1', status: 'decided', go: true, decidedBy: 'silence' });
    expect((await readQuestionRow(b.run, decisionId))!.question).toMatchObject({
      source: { kind: 'member', name: 'Noa' },
      preview: { name: 'The plan' },
      settled: { by: 'silence' }
    });
    expect(tellSite).not.toHaveBeenCalled();
    expect(b.records).toEqual([]);
  });

  it('is refused for another rikma', async () => {
    const b = backend();
    const { decisionId } = await openQuestion(b.run, { projectId: '5', source: site, externalId: '7', draft, signedBy: null, rikma: two }, now);
    await expect(settleQuestion(b.run, decisionId, '6', 'vote')).rejects.toThrow(/not of rikma 6/);
  });
});

describe('its versions, in the shared negotiation', () => {
  const d = { question: { ...draft, source: site } };

  it('a counter is held to the question’s own fields', () => {
    const other = normalizeTerms('question', { answer: { go: true, values: { when: '2027-01-12', budget: 100 } } }, d)!;
    expect(other).toEqual({ answer: { go: true, values: { when: '2027-01-12', budget: 100 } } });
    expect(sameTerms(other, termsFromDecision('question', d))).toBe(false);
    expect(normalizeTerms('question', { answer: { values: { budget: 9999 } } }, d)).toBeNull();
    expect(normalizeTerms('question', { answer: { values: {} } }, {})).toBeNull();
    expect(termsToDecisionVars('question', other, d)).toEqual({ question: { ...d.question, answer: (other as any).answer } });
  });

  it('"keep it as it is" is a version', () => {
    expect(keepTerms('question', {}, d)).toEqual({ answer: { go: false, values: {} } });
  });
});
