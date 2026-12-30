import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const env: Record<string, string> = {};
vi.mock('$env/dynamic/private', () => ({ env }));
const { goOn, loadPast, savePast, startPast, WALK } = await import('./past');
const { forgetPublished } = await import('./published');
const { forgetLooks, scansLeft } = await import('./review');
const { qids } = await import('../../../routes/api/send/qids.js');

const FINE = { verdict: 'clear', kind: null, why: '' };
let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'past-'));
  for (const k of Object.keys(env)) delete env[k];
  Object.assign(env, { CONTENT_REPORTS: 'on', REPORT_AI_KEY: 'k', REPORT_AI_DAILY: '1000' });
  forgetPublished();
  forgetLooks();
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

/** A site of rikmas (with or without a picture) and skills. */
function site(rikmas: Record<string, { text: string; image?: string }>, skills: string[] = []) {
  const cases: any[] = [];
  const run = async (q: string, v: any) => {
    const list = (ids: string[]) => ids.filter((id) => Number(id) > Number(v.after)).slice(0, v.limit).map((id) => ({ id }));
    if (q === 'scanIdsProject') return { data: { projects: { data: list(Object.keys(rikmas)) } } };
    if (q === 'scanIdsSkill') return { data: { skills: { data: list(skills.map((_, i) => String(i + 1))) } } };
    if (q.startsWith('scanIds')) return { data: { [WALK.find(([, qid]) => qid === q)![2]]: { data: [] } } };
    if (q === 'reportItemProject') {
      const r = rikmas[v.id];
      return { data: { project: { data: { id: v.id, attributes: { projectName: `R${v.id}`, publicDescription: r.text, user_1s: { data: [{ id: '7' }] }, profilePic: { data: r.image ? { attributes: { url: r.image } } : null } } } } } };
    }
    if (q === 'reportItemSkill') return { data: { skill: { data: { id: v.id, attributes: { skillName: skills[Number(v.id) - 1] } } } } };
    if (q === 'contentReportItemCases') return { data: { contentReports: { data: cases.filter((c) => c.attributes.itemId === v.itemId && c.attributes.itemType === v.itemType) } } };
    if (q === 'contentReportCreate') {
      cases.push({ id: cases.length + 1, attributes: v.data });
      return { data: { createContentReport: { data: { id: cases.length } } } };
    }
    return { data: {} };
  };
  const team: string[] = [];
  const asked: string[] = [];
  const deps = (answer: (text: string) => any) =>
    ({ run, tell: { authors: vi.fn(async () => {}), reporters: vi.fn() }, tellTeam: async (t: string) => void team.push(t), look: async (c: any) => (asked.push(`${c.name}|${c.text}`), answer(`${c.name} ${c.text}`)) }) as any;
  return { cases, team, asked, deps };
}
const quick = { wait: async () => {} };

describe('the pass over what was already published', () => {
  it('knows how to list every kind', () => {
    expect(new Set(WALK.map(([t]) => t)).size).toBe(16);
    for (const [, qid, root] of WALK) expect((qids as any)[qid]).toContain(`${root}(filters`);
  });

  it('asks about short texts together, and says once that it is over', async () => {
    const s = site({ 1: { text: 'a' }, 2: { text: 'b' } }, Array.from({ length: 25 }, (_, i) => `skill ${i}`));
    const end = await goOn(dir, s.deps(() => FINE), quick);
    expect(end).toMatchObject({ read: 27, hidden: 0, doubts: 0 });
    expect(end.done).toBeTruthy();
    expect(s.asked).toHaveLength(4);
    expect(s.team).toHaveLength(1);
    await goOn(dir, s.deps(() => FINE), quick);
    expect(s.asked).toHaveLength(4);
    expect(s.team).toHaveLength(1);
  });

  it('decides about one thing at a time', async () => {
    const s = site({ 1: { text: 'good' }, 2: { text: 'BAD' }, 3: { text: 'ODD' }, 4: { text: 'fine', image: 'https://x/y.png' } });
    const end = await goOn(dir, s.deps((t) => (t.includes('BAD') ? { verdict: 'severe', kind: 'hate', why: 'x' } : t.includes('ODD') ? { verdict: 'doubt', kind: 'scam', why: 'x' } : FINE)), quick);
    expect(end).toMatchObject({ hidden: 1, doubts: 1, read: 4 });
    expect(s.cases.map((c) => [c.attributes.itemId, c.attributes.held])).toEqual([['2', true], ['3', false]]);
    // The group, its three, and the one with a picture.
    expect(s.asked).toHaveLength(5);
  });

  it('leaves room for what is published today, and goes on from there', async () => {
    env.REPORT_AI_DAILY = '25';
    expect(scansLeft()).toBe(20);
    const s = site({ 1: { text: 'a' }, 2: { text: 'b' } });
    expect(await goOn(dir, s.deps(() => FINE), quick)).toMatchObject({ step: 0, after: '0', done: null });
    expect(s.asked).toHaveLength(0);
    env.REPORT_AI_DAILY = '1000';
    forgetLooks();
    expect((await goOn(dir, s.deps(() => FINE), quick)).done).toBeTruthy();
  });

  it('stays where there was no answer, passes it after three times, and names it', async () => {
    const s = site({ 5: { text: 'a' } });
    expect(await goOn(dir, s.deps(() => null), quick)).toMatchObject({ after: '0', tries: 1 });
    await goOn(dir, s.deps(() => null), quick);
    const end = await goOn(dir, s.deps(() => null), quick);
    expect(end.skipped).toEqual(['project:5']);
    expect(end.done).toBeTruthy();
    expect(s.team[0]).toContain('/project/5');
  });

  it('passes at once a picture that does not open', async () => {
    const s = site({ 5: { text: 'a', image: 'https://x/y.svg' }, 6: { text: 'b', image: 'https://x/z.png' } });
    const end = await goOn(dir, s.deps((t) => (t.startsWith('R5') ? { unseen: true } : FINE)), quick);
    expect(end).toMatchObject({ skipped: ['project:5'], read: 2 });
  });

  it('works only for its time, and keeps its place', async () => {
    const s = site(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i + 1, { text: `t${i}` }])));
    let t = 0;
    const slow = { now: () => t, wait: async () => void (t += 15 * 60_000) };
    expect((await goOn(dir, s.deps(() => FINE), slow)).done).toBeNull();
    expect(Number(loadPast(dir).after) >= 20).toBe(true);
  });

  it('is off until it is asked for, and does not start over from a broken place', () => {
    const f = vi.fn() as any;
    env.TRANSLATE_STATE_DIR = dir;
    expect(startPast(f)).toBe('off');
    env.PUBLISH_SCAN_PAST = 'on';
    env.TRANSLATE_STATE_DIR = '';
    expect(startPast(f)).toBe('nowhere to keep the place');
    env.TRANSLATE_STATE_DIR = dir;
    savePast(dir, loadPast(dir));
    writeFileSync(join(dir, 'content-review', 'past.json'), '{broken');
    expect(startPast(f)).toBe('unreadable');
  });
});
