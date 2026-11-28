import { describe, it, expect } from 'vitest';
import {
  HANDOFF_KEEP,
  appendHandoff,
  beforeAndAfter,
  followUpDescription,
  handoffInput,
  handoffOf,
  handoffsOf,
  lastDone,
  relatedActOf,
  relationOf,
  repoKeyOf,
  type RelatedAct
} from './handoffs';

const at = '2026-11-26T10:00:00.000Z';

describe('handoffInput', () => {
  it('keeps the report as structure, drops unsafe links and empty items', () => {
    const e = handoffInput({
      phase: 'done',
      report: {
        summary: '  fixed  ',
        links: ['https://github.com/o/r/pull/1', 'javascript:alert(1)'],
        verifySteps: ['open lesson 2', '  '],
        remaining: ['captions for lesson 3'],
        changes: ['subs/lesson2.vtt']
      },
      byId: '270',
      viaAgent: true,
      at,
      messageId: '55'
    });
    expect(e).toEqual({
      phase: 'done',
      summary: 'fixed',
      changes: ['subs/lesson2.vtt'],
      links: ['https://github.com/o/r/pull/1'],
      verifySteps: ['open lesson 2'],
      remaining: ['captions for lesson 3'],
      by: '270',
      via: 'agent',
      at,
      messageId: '55'
    });
  });

  it('a not-yet carries its note as the summary', () => {
    const e = handoffInput({ phase: 'return', note: 'still 2s early', byId: '271', viaAgent: false, at, messageId: null });
    expect(e).toMatchObject({ phase: 'return', summary: 'still 2s early', via: 'site' });
    expect(e).not.toHaveProperty('messageId');
  });
});

describe('appendHandoff', () => {
  it('sends every kept entry by its id, then the new one', () => {
    const existing = [{ id: 1, phase: 'plan', summary: 'p', by: { data: { id: 270 } }, via: 'agent', at }];
    const out = appendHandoff(existing, { phase: 'done', summary: 'd' });
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ id: '1', phase: 'plan', by: '270', changes: [] });
    expect(out[1]).toEqual({ phase: 'done', summary: 'd' });
  });

  it('is bounded to the newest entries', () => {
    const existing = Array.from({ length: HANDOFF_KEEP }, (_, i) => ({ id: i + 1, phase: 'progress' }));
    const out = appendHandoff(existing, { phase: 'done' });
    expect(out).toHaveLength(HANDOFF_KEEP);
    expect(out[0]).toMatchObject({ id: '2' });
    expect(out.at(-1)).toEqual({ phase: 'done' });
  });
});

describe('reading the log', () => {
  it('drops unknown phases and links that are not http(s)', () => {
    const log = handoffsOf([
      { phase: 'done', summary: 's', links: ['https://x.y/z', 'data:text/html,1'], by: { data: { id: 3 } }, via: 'agent' },
      { phase: 'weird' },
      null
    ]);
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ phase: 'done', links: ['https://x.y/z'], byId: '3', via: 'agent' });
  });

  it('lastDone is voided by a not-yet after it', () => {
    const done = handoffOf({ phase: 'done', summary: 'first' })!;
    const back = handoffOf({ phase: 'return', summary: 'no' })!;
    const again = handoffOf({ phase: 'done', summary: 'second' })!;
    expect(lastDone([done])?.summary).toBe('first');
    expect(lastDone([done, back])).toBeNull();
    expect(lastDone([done, back, again])?.summary).toBe('second');
    expect(lastDone([])).toBeNull();
  });
});

const act = (id: string, over: Partial<RelatedAct> = {}): RelatedAct => ({
  id,
  name: `task ${id}`,
  done: false,
  validated: false,
  updatedAt: `2026-11-${10 + Number(id)}T00:00:00Z`,
  missionIds: [],
  roleIds: [],
  externalId: null,
  log: [],
  ...over
});

describe('before and after', () => {
  it('repoKeyOf reads the GitHub issue key, nothing else', () => {
    expect(repoKeyOf('gh:1001#42')).toBe('gh:1001#');
    expect(repoKeyOf('jira-7')).toBeNull();
    expect(repoKeyOf(null)).toBeNull();
  });

  it('relates by mission, role and repository', () => {
    const task = { missionIds: ['222'], roleIds: ['9'], externalId: 'gh:1#1' };
    expect(relationOf(task, act('1', { missionIds: ['222'], roleIds: ['9'], externalId: 'gh:1#5' }))).toEqual([
      'sameMission',
      'sameRole',
      'sameRepo'
    ]);
    expect(relationOf(task, act('2', { externalId: 'gh:2#5' }))).toEqual([]);
  });

  it('splits finished from open, newest first, and carries what this task left for later', () => {
    const doneLog = handoffsOf([{ phase: 'done', summary: 'subs fixed', remaining: ['lesson 3 too'] }]);
    const task = { id: '142', missionIds: ['222'], roleIds: [], externalId: null, log: doneLog };
    const out = beforeAndAfter(task, [
      act('142', { missionIds: ['222'], done: true }),
      act('1', { missionIds: ['222'], done: true, validated: true, log: handoffsOf([{ phase: 'done', summary: 'old' }]) }),
      act('3', { missionIds: ['222'], done: true }),
      act('2', { missionIds: ['222'] }),
      act('4', { missionIds: ['999'], done: true })
    ]);
    expect(out.before.map((r) => r.taskId)).toEqual(['3', '1']);
    expect(out.before[1].lastDone?.summary).toBe('old');
    expect(out.after.openTasks.map((r) => r.taskId)).toEqual(['2']);
    expect(out.after.leftForLater).toEqual(['lesson 3 too']);
  });

  it('relatedActOf reads a query row', () => {
    const r = relatedActOf({
      id: 5,
      attributes: {
        shem: 'x',
        naasa: true,
        mesimabetahaliches: { data: [{ id: 222 }] },
        tafkidims: { data: [{ id: 9 }] },
        handoffs: [{ phase: 'done', summary: 's' }]
      }
    });
    expect(r).toMatchObject({ id: '5', done: true, missionIds: ['222'], roleIds: ['9'] });
    expect(r?.log).toHaveLength(1);
    expect(relatedActOf(null)).toBeNull();
  });

  it('a follow-up points back to the task it came from', () => {
    expect(followUpDescription('lesson 3 too', '142', 'subs')).toBe('lesson 3 too\n\n↩ #142 subs');
  });
});
