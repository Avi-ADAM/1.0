/** A mission's timeline with one of everything, for the component's tests. */
import type { MessageItem, SubjectTimeline, TimelineItem } from '$lib/timeline/types';

const at = (day: number, hour = 9) => new Date(Date.UTC(2026, 2, day, hour)).toISOString();
const m = (id: number, day: number, actorId: string, text: string, forumId = '100'): MessageItem => ({
  key: `message:${id}`,
  at: at(day, 10 + (id % 10)),
  type: 'message',
  subject: { kind: 'forum', id: forumId },
  actorId,
  data: { text, author: null, forumId, source: null }
});

const cards: TimelineItem[] = [
  { key: 'proposal:pendm-1', at: at(1), type: 'proposal', subject: { kind: 'pendm', id: '1' }, actorId: '1', data: { name: 'Garden design', hours: 10, rate: 120 } },
  { key: 'round:pendm-1:1', at: at(2), type: 'round', subject: { kind: 'pendm', id: '1' }, actorId: '2', data: { of: 'pendm', round: 1, diff: [{ field: 'noofhours', from: 10, to: 8 }, { field: 'perhour', from: 120, to: 140 }, { field: 'sqadualed', from: at(4), to: at(9) }, { field: 'descrip', from: 'a', to: '<p>Draw the beds, then plant</p>' }], why: null } },
  { key: 'signatures:pendm-1:1', at: at(3), type: 'signatures', subject: { kind: 'pendm', id: '1' }, data: { round: 1, signed: ['1', '3'], objected: [], notes: [{ userId: '3', text: 'Looks right to me' }] } },
  { key: 'published:om-2', at: at(3, 12), type: 'published', subject: { kind: 'openMission', id: '2' }, data: { name: 'Garden design', proposed: true, approved: 'clock' } },
  { key: 'candidacy:ask-3', at: at(4), type: 'candidacy', subject: { kind: 'ask', id: '3' }, actorId: '2', data: { candidateId: '2', state: 'accepted', diff: [] } },
  { key: 'started:bm-4', at: at(5), type: 'started', subject: { kind: 'mission', id: '4' }, data: { assigneeId: '2', hours: 8, rate: 140 } },
  { key: 'act:5', at: at(6), type: 'act', subject: { kind: 'act', id: '5' }, data: { name: 'Measure the plot', doers: ['2'], done: true, confirmed: false } },
  { key: 'timer:6:1', at: at(7), type: 'timerSession', subject: { kind: 'mission', id: '4' }, actorId: '2', data: { hours: 1.5, note: 'First sketch', sessions: 1 } },
  { key: 'timer:6:2', at: at(7, 12), type: 'timerSession', subject: { kind: 'mission', id: '4' }, actorId: '2', data: { hours: 2, note: null, sessions: 1 } },
  { key: 'hours:fini-7', at: at(8), type: 'hours', subject: { kind: 'fini', id: '7' }, actorId: '2', open: { voteKind: 'fini', round: 0, signed: ['3'], waitingForMe: true, deadline: at(12) }, data: { hours: 3.5, rate: 140, month: null, why: 'Sketches and a visit', state: 'open', approved: null } },
  { key: 'change:decision-8', at: at(9), type: 'change', subject: { kind: 'decision', id: '8' }, actorId: '3', open: { voteKind: 'decision', round: 1, signed: ['3'], waitingForMe: true, deadline: at(11) }, data: { decisionKind: 'archiveObject', mode: 'archive', why: 'The plot was sold', endsMembership: true, memberId: '2', diff: [], closed: false } }
];

export const fixture: SubjectTimeline = {
  cards,
  messages: [
    m(1, 5, '1', 'Good luck! Plans are at https://example.com/plan'),
    m(2, 6, '2', 'Starting tomorrow', '101'),
    m(3, 8, '2', '<b>Sent the hours</b>'),
    m(4, 9, '1', 'Looking at it now')
  ],
  nextBefore: null,
  forums: { '100': { kind: 'mission' }, '101': { kind: 'candidacy', userId: '2' } },
  people: [
    { id: '1', username: 'Dana', pic: null },
    { id: '2', username: 'Omer', pic: null },
    { id: '3', username: 'Noa', pic: null }
  ],
  currency: 'ILS'
};
