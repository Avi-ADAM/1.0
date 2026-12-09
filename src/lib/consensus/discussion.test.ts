import { describe, expect, it } from 'vitest';
import {
  shapeDiscussion,
  discussionAccess,
  parseDiscussionRef,
  discussionUrl,
  normalizeIssueTitle,
  initialLocation
} from './discussion';

function node(over: Record<string, unknown> = {}) {
  return {
    id: '7',
    attributes: {
      topic: 'Kitchen costs',
      description: 'How to split',
      status: 'active',
      visibility: 'private',
      shareToken: 'tok-7',
      sourceType: null,
      sourceId: null,
      currentRound: 1,
      maxRounds: 3,
      creator: { data: { id: '1' } },
      positions: {
        data: [
          { id: '10', attributes: { heading: 'Equal', kind: 'opinion', location: 20, votes: 2, authorExternalId: '2' } },
          { id: '11', attributes: { heading: 'By use', kind: 'proposed_solution', location: 80, author: { data: { id: '3' } } } }
        ]
      },
      issues: { data: [{ id: '21', attributes: { title: 'Who pays', order: 2, origin: 'human' } }, { id: '20', attributes: { title: 'Budget', order: 1 } }] },
      clauses: {
        data: [
          { id: '30', attributes: { body: 'Same for all', stanceValue: 10, position: { data: { id: '10' } }, issue: { data: { id: '20' } } } },
          { id: '31', attributes: { body: 'orphan', position: { data: null } } }
        ]
      },
      ...over
    }
  };
}

describe('shapeDiscussion', () => {
  it('maps opinions, issues in order, clauses to their opinion, and marks the caller’s own', () => {
    const d = shapeDiscussion(node(), '3')!;
    expect(d.issues.map((i) => i.title)).toEqual(['Budget', 'Who pays']);
    expect(d.issues[0].origin).toBe('ai');
    expect(d.opinions[0].clauses).toEqual([{ clauseId: '30', issueId: '20', body: 'Same for all', stanceValue: 10 }]);
    expect(d.opinions.map((o) => o.mine)).toEqual([false, true]);
    expect(d.opinions[1].kind).toBe('proposed_solution');
    expect(d.bridged).toBe(false);
  });

  it('is null for a missing node', () => {
    expect(shapeDiscussion(null, '1')).toBeNull();
  });
});

describe('discussionAccess', () => {
  it('a private discussion: creator, opinion author or token holder only — and the same answer as not found', () => {
    expect(discussionAccess(shapeDiscussion(node(), '1'), '1', null, 'read')).toEqual({ ok: true });
    expect(discussionAccess(shapeDiscussion(node(), '2'), '2', null, 'write')).toEqual({ ok: true });
    expect(discussionAccess(shapeDiscussion(node(), '9'), '9', 'tok-7', 'write')).toEqual({ ok: true });
    expect(discussionAccess(shapeDiscussion(node(), '9'), '9', null, 'read')).toEqual({ ok: false, reason: 'notFound' });
    expect(discussionAccess(shapeDiscussion(node(), '9'), '9', 'wrong', 'read')).toEqual({ ok: false, reason: 'notFound' });
    expect(discussionAccess(null, '9', null, 'read')).toEqual({ ok: false, reason: 'notFound' });
  });

  it('an unlisted discussion is open to any member', () => {
    expect(discussionAccess(shapeDiscussion(node({ visibility: 'unlisted' }), '9'), '9', null, 'write')).toEqual({ ok: true });
  });

  it('a bridged discussion is never reached from here, not even by its creator', () => {
    const d = shapeDiscussion(node({ sourceType: 'pmash', sourceId: '5' }), '1');
    expect(discussionAccess(d, '1', 'tok-7', 'read')).toEqual({ ok: false, reason: 'bridged' });
  });

  it('a signed discussion can be read but takes nothing new', () => {
    const d = shapeDiscussion(node({ status: 'completed' }), '1');
    expect(discussionAccess(d, '1', null, 'read')).toEqual({ ok: true });
    expect(discussionAccess(d, '1', null, 'write')).toEqual({ ok: false, reason: 'closed' });
  });
});

describe('parseDiscussionRef / discussionUrl', () => {
  it('reads an id, a link and a link with its token', () => {
    expect(parseDiscussionRef(' 42 ')).toEqual({ id: '42', token: null });
    expect(parseDiscussionRef('https://consensus.1lev1.com/negotiation/42')).toEqual({ id: '42', token: null });
    expect(parseDiscussionRef('https://consensus.1lev1.com/negotiation/42?token=abc')).toEqual({ id: '42', token: 'abc' });
    expect(parseDiscussionRef('kitchen')).toEqual({ id: null, token: null });
  });

  it('puts the token only on a private discussion’s share link', () => {
    const d = { discussionId: '42', visibility: 'private' as const, shareToken: 'a b' };
    expect(discussionUrl(d, false)).toBe('https://consensus.1lev1.com/negotiation/42');
    expect(discussionUrl(d, true)).toBe('https://consensus.1lev1.com/negotiation/42?token=a%20b');
    expect(discussionUrl({ ...d, visibility: 'unlisted' }, true)).toBe('https://consensus.1lev1.com/negotiation/42');
  });
});

describe('normalizeIssueTitle / initialLocation', () => {
  it('treats case, spacing and end punctuation as the same issue', () => {
    expect(normalizeIssueTitle('  Who   decides? ')).toBe(normalizeIssueTitle('who decides'));
    expect(normalizeIssueTitle('"תקציב"')).toBe('תקציב');
  });

  it('self-placement first, then the mean of the clauses, else the middle', () => {
    expect(initialLocation(130, [])).toBe(100);
    expect(initialLocation(undefined, [{ stanceValue: 20 }, { stanceValue: 40 }])).toBe(30);
    expect(initialLocation(undefined, [])).toBe(50);
  });
});
