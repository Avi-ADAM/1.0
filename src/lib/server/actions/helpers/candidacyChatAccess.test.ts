import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  mayWriteCandidacyChat,
  candidacyPartiesQuery,
  partiesFromResponse,
  candidacyChatRule,
} from './candidacyChatAccess.js';
import { sendAskMessageConfig } from '../configs/sendAskMessage.js';
import { addAskmChatEntryConfig } from '../configs/addAskmChatEntry.js';
import { addAskChatEntryConfig } from '../configs/addAskChatEntry.js';

const response = (kind: 'ask' | 'askm', candidate: string | null, members: string[]) => ({
  data: {
    [kind]: {
      data: {
        id: '7',
        attributes: {
          users_permissions_user: { data: candidate ? { id: candidate } : null },
          project: { data: { id: '3', attributes: { user_1s: { data: members.map((id) => ({ id })) } } } },
        },
      },
    },
  },
});

describe('mayWriteCandidacyChat', () => {
  const parties = { candidateId: '10', projectId: '3', memberIds: ['20'] };
  it('lets the candidate write', () => expect(mayWriteCandidacyChat('10', parties)).toBe(true));
  it('lets a rikma member write', () => expect(mayWriteCandidacyChat(20, parties)).toBe(true));
  it('refuses anyone else', () => expect(mayWriteCandidacyChat('30', parties)).toBe(false));
  it('refuses when the candidacy was not found', () => expect(mayWriteCandidacyChat('10', null)).toBe(false));
  it('refuses with no user', () => expect(mayWriteCandidacyChat('', parties)).toBe(false));
});

describe('candidacyPartiesQuery', () => {
  it('filters the rikma members to the acting user', () => {
    const q = candidacyPartiesQuery('askm', '7', '20');
    expect(q).toContain('askm(id: "7")');
    expect(q).toContain('user_1s(filters: { id: { eq: "20" } })');
  });
  it('refuses a non-numeric id instead of splicing it into the query', () => {
    expect(() => candidacyPartiesQuery('ask', '7") { x', '20')).toThrow();
    expect(() => candidacyPartiesQuery('ask', '7', 'abc')).toThrow();
  });
});

describe('partiesFromResponse', () => {
  it('reads candidate, rikma and membership', () => {
    expect(partiesFromResponse('ask', response('ask', '10', ['20']))).toEqual({
      candidateId: '10',
      projectId: '3',
      memberIds: ['20'],
    });
  });
  it('is null when the candidacy does not exist', () => {
    expect(partiesFromResponse('ask', { data: { ask: { data: null } } })).toBeNull();
  });
});

describe('candidacyChatRule', () => {
  afterEach(() => vi.restoreAllMocks());

  const run = async (kind: 'ask' | 'askm', userId: string, body: any, params: any = { askId: '7' }) => {
    const fetch = vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));
    const rule = candidacyChatRule(kind);
    const result = await rule.config!.checkFunction!(userId, params, {
      userId,
      jwt: 'jwt',
      lang: 'he',
      fetch: fetch as any,
    });
    return { result, fetch };
  };

  it('admits the candidate', async () => {
    const { result } = await run('ask', '10', response('ask', '10', []));
    expect(result.authorized).toBe(true);
  });

  it('admits a member of the rikma', async () => {
    const { result } = await run('askm', '20', response('askm', '10', ['20']));
    expect(result.authorized).toBe(true);
  });

  it('refuses a signed-in stranger', async () => {
    const { result } = await run('ask', '30', response('ask', '10', []));
    expect(result.authorized).toBe(false);
  });

  it('refuses a bad id without asking Strapi', async () => {
    const { result, fetch } = await run('ask', '10', {}, { askId: 'x' });
    expect(result.authorized).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('the candidacy chat actions carry the rule', () => {
  it.each([
    ['sendAskMessage', sendAskMessageConfig],
    ['addAskmChatEntry', addAskmChatEntryConfig],
    ['addAskChatEntry', addAskChatEntryConfig],
  ])('%s', (_key, config) => {
    expect(config.authRules?.some((r) => r.type === 'custom')).toBe(true);
  });
});
