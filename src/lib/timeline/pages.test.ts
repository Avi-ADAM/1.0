import { describe, expect, it } from 'vitest';
import { isScopePattern } from '$lib/realtime/scopes';
import { timelinePatterns } from './patterns';
import { joinPages } from './stream';
import type { MessageItem, OpenState, TimelineItem } from './types';

const message = (id: number): MessageItem => ({
  key: `message:${id}`,
  at: new Date(Date.UTC(2026, 0, 1, 0, id)).toISOString(),
  type: 'message',
  subject: { kind: 'forum', id: '1' },
  data: { text: '', author: null, forumId: '1', source: null }
});
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => message(from + i));
const ids = (m: MessageItem[]) => m.map((x) => Number(x.key.split(':')[1]));

describe('a fresh page over what was already scrolled back to', () => {
  const held = { messages: range(1, 20), nextBefore: 'old' };

  it('keeps the old part and its cursor when the two meet', () => {
    const out = joinPages(held, { messages: range(15, 24), nextBefore: 'new' });
    expect(ids(out.messages)).toEqual(ids(range(1, 24)));
    expect(out.nextBefore).toBe('old');
  });

  it('lets the old part go when something is missing between them', () => {
    const page = { messages: range(30, 39), nextBefore: 'new' };
    expect(joinPages(held, page)).toBe(page);
  });

  it('takes a page that already reaches the beginning as the whole of it', () => {
    const page = { messages: range(3, 9), nextBefore: null };
    expect(joinPages(held, page)).toBe(page);
    expect(joinPages(null, page)).toBe(page);
  });
});

describe('what a timeline listens to', () => {
  it('is its conversations, its mission stages and the open votes — each a real channel', () => {
    const open: OpenState = { voteKind: 'fini', round: 0, signed: [], waitingForMe: true, deadline: null };
    const act: TimelineItem = {
      key: 'x', at: message(1).at, type: 'act', subject: { kind: 'act', id: '9' },
      data: { name: '', doers: [], done: false, confirmed: false }
    };
    const cards: TimelineItem[] = [
      { ...act, key: 'a', subject: { kind: 'mission', id: '5' } },
      { ...act, key: 'b', subject: { kind: 'openMission', id: '6' } },
      { ...act, key: 'c', subject: { kind: 'fini', id: '7' }, open },
      { ...act, key: 'd', subject: { kind: 'fini', id: '8' } },
      act
    ];
    const out = timelinePatterns({ cards, forums: { '3': { kind: 'mission' } } });
    expect(out).toEqual(['forum:3', 'mission:5', 'mission:6', 'decision:finiapruval:7']);
    expect(out.every(isScopePattern)).toBe(true);
  });
});
