import { beforeEach, describe, expect, it, vi } from 'vitest';

const env: Record<string, string> = {};
vi.mock('$env/dynamic/private', () => ({ env }));

import { parseTarget, reportable, reportablePage, targetOf } from '$lib/report/targets';
import { heldItem, isHeld, refreshHeld, setHeld, withoutHeld } from '$lib/server/discovery/held';
const { afterLook, alreadySeen, answer, canTalk, clock, contentUpkeep, decide, firstLook, forgetReminder, mayDecide, remindOfWaiting, seenAs, submit } = await import('./content');
const { readItem } = await import('./items');
const { noteFor, teller } = await import('./tell');

const NOW = new Date('2026-12-27T10:00:00Z');
const inDays = (n: number) => new Date(NOW.getTime() + n * 86_400_000).toISOString();
const base = { itemType: 'matanot', itemId: '5', reason: 'hurtful', status: 'new', authors: ['7'], held: false, log: [] } as any;

beforeEach(() => setHeld([]));

describe('what can be reported', () => {
  it('is a known kind with a number', () => {
    expect(targetOf('matanot', '5')).toEqual({ type: 'matanot', id: '5' });
    for (const [t, i] of [['decision', '5'], ['matanot', '5 or 1'], ['matanot', ''], ['constructor', '1']]) expect(targetOf(t, i)).toBeNull();
    expect(parseTarget('user:12')).toEqual({ type: 'user', id: '12' });
    expect(parseTarget('user:12:3')).toBeNull();
    expect(reportable('user', undefined)).toEqual({});
    expect(reportablePage('user', 12, 'Dana')).toEqual({ 'data-report': 'user:12', 'data-report-whole': '', 'data-report-name': 'Dana' });
  });
});

describe('the reported thing', () => {
  const run = (rows: Record<string, any>) => async (qid: string) => ({ data: rows[qid] });
  const members = (...ids: string[]) => ({ data: ids.map((id) => ({ id })) });

  it('is read by the server, with who stands behind it', async () => {
    const product = (more: any) => ({ reportItemMatanot: { matanot: { data: { id: '5', attributes: { name: 'A chair', desc: '<p>Hello <b>there</b></p>', pic: { data: { attributes: { url: 'https://x/y.jpg' } } }, ...more } } } } });
    const ofRikma = await readItem({ type: 'matanot', id: '5' }, null, run(product({ projectcreates: { data: [{ id: '1', attributes: { user_1s: members('7', '8') } }] } })), NOW);
    expect(ofRikma).toEqual({ copy: { name: 'A chair', text: 'Hello there', image: 'https://x/y.jpg', at: NOW.toISOString() }, authors: ['7', '8'] });
    const personal = await readItem({ type: 'matanot', id: '5' }, null, run(product({ owner_user: { data: { id: '9' } }, projectcreates: { data: [{ id: '1', attributes: { user_1s: members('7') } }] } })), NOW);
    expect(personal?.authors).toEqual(['9']);
    expect(await readItem({ type: 'matanot', id: '6' }, null, run({ reportItemMatanot: { matanot: { data: null } } }))).toBeNull();
  });

  it('is not there for somebody who may not see it', async () => {
    const wish = (a: any, guestView: boolean) =>
      run({
        reportItemRatson: { ratson: { data: { id: '3', attributes: { name: 'A wish', access_mode: 'free_threshold', status_ratson: 'open', users_permissions_users: members('7'), ...a } } } },
        wishGuestView: { ratson: { data: { attributes: { guestView } } } }
      });
    const see = async (viewer: string | null, a: any = {}, guest = false) => (await readItem({ type: 'ratson', id: '3' }, viewer, wish(a, guest))) !== null;
    expect(await see(null)).toBe(false);
    expect(await see(null, {}, true)).toBe(true);
    expect(await see('12')).toBe(true);
    expect(await see('12', { access_mode: 'personal' })).toBe(false);
    expect(await see('12', { status_ratson: 'draft' })).toBe(false);
    expect(await see('7', { access_mode: 'personal' })).toBe(true);
  });
});

describe('a report', () => {
  const store = (open: any[] = []) => {
    const calls: [string, any][] = [];
    const run = async (qid: string, vars: any) => {
      calls.push([qid, vars]);
      if (qid === 'reportItemUser') return { data: { usersPermissionsUser: { data: { id: '7', attributes: { username: 'Dana', bio: 'words' } } } } };
      if (qid === 'contentReportOpenCase') return { data: { contentReports: { data: open } } };
      if (qid === 'contentReportCreate') return { data: { createContentReport: { data: { id: 41 } } } };
      return { data: {} };
    };
    return { run, calls, saved: () => calls.find(([q]) => q === 'contentReportCreate')?.[1].data };
  };
  const report = { target: { type: 'user' as const, id: '7' }, reason: 'spam' as const, words: '', inImage: false, page: '/user/7', lang: 'he', reporterId: '12', wantsReply: true };

  it('keeps the words as they were, and changes nothing by itself', async () => {
    const s = store();
    expect(await submit(report, s.run, NOW)).toMatchObject({ id: '41', caseId: '41', copy: { text: 'words' } });
    expect(s.saved()).toMatchObject({ itemType: 'user', itemId: '7', caseId: null, status: 'new', held: false, authors: ['7'], copy: { name: 'Dana', text: 'words' } });
  });

  it('joins a case that is open', async () => {
    const s = store([{ id: 30, attributes: {} }]);
    expect(await submit(report, s.run, NOW)).toMatchObject({ id: '41', caseId: '30' });
    expect(s.saved().caseId).toBe('30');
    expect(s.saved().held).toBe(false);
  });

  it('about something not in the list needs words, and a guest has no reply', async () => {
    const s = store();
    expect(await submit({ ...report, target: null }, s.run, NOW)).toEqual({ refused: 'needWords' });
    await submit({ ...report, target: null, words: 'the banner', reporterId: null }, s.run, NOW);
    expect(s.saved()).toMatchObject({ itemType: 'page', itemId: '/user/7', wantsReply: false, copy: null });
  });
});

describe('what is decided', () => {
  it('hides for three days, or for as long as a conversation is open', () => {
    expect(decide(base, 'hold', '1', '', NOW)).toMatchObject({ patch: { held: true, heldUntil: inDays(3) }, news: 'held' });
    expect(decide({ ...base, status: 'talking', answerUntil: inDays(6) }, 'hold', '1', '', NOW)?.patch.heldUntil).toBe(inDays(6));
    expect(decide({ ...base, held: true, heldUntil: inDays(1) }, 'talk', '1', 'please change', NOW)?.patch).toMatchObject({ status: 'talking', answerUntil: inDays(7), heldUntil: inDays(7) });
    expect(decide({ ...base, held: true }, 'hold', '1', '', NOW)).toBeNull();
  });

  it('hides for good only after a hold or an answer', () => {
    expect(decide(base, 'hide', '1', '', NOW)).toBeNull();
    expect(decide({ ...base, status: 'answered' }, 'hide', '1', '', NOW)).toMatchObject({ patch: { held: true, heldUntil: null, outcome: 'hidden' }, news: 'hidden' });
    expect(decide({ ...base, held: true, heldUntil: inDays(1) }, 'hide', '1', '', NOW)?.patch.heldUntil).toBeNull();
  });

  it('needs words to propose, and somebody to propose to', () => {
    expect(decide(base, 'talk', '1', '', NOW)).toBeNull();
    expect(canTalk({ ...base, authors: [] })).toBe(false);
    expect(decide({ ...base, itemType: 'page', authors: [] }, 'hold', '1', '', NOW)).toBeNull();
  });

  it('does not bother somebody whose content was fine', () => {
    expect(decide(base, 'fine', '1', '', NOW)?.news).toBeNull();
    expect(decide({ ...base, held: true }, 'fine', '1', '', NOW)).toMatchObject({ patch: { held: false, status: 'closed' }, news: 'released' });
  });

  it('is by somebody else, when the content is their own', () => {
    expect(mayDecide('7', base, ['7', '8'])).toBe(false);
    expect(mayDecide('8', base, ['7', '8'])).toBe(true);
    expect(mayDecide('7', { ...base, authors: ['7', '8'] }, ['7', '8'])).toBe(true);
  });

  it('can be answered by whoever stands behind it, also after it was hidden', () => {
    const talking = { ...base, status: 'talking', answerUntil: inDays(5) };
    expect(answer(talking, '7', 'it is a quote', NOW)).toMatchObject({ status: 'answered', answerUntil: null });
    expect(answer(talking, '12', 'it is a quote', NOW)).toBeNull();
    expect(answer({ ...base, status: 'closed', outcome: 'hidden', held: true }, '7', 'changed it', NOW)?.status).toBe('answered');
    expect(answer({ ...base, status: 'closed', outcome: 'fine' }, '7', 'thanks', NOW)).toBeNull();
    expect(answer(base, '7', 'what', NOW)).toBeNull();
  });
});

describe('a clock', () => {
  it('hides what was not answered, and brings back what was not decided', () => {
    expect(clock({ ...base, status: 'talking', answerUntil: inDays(-1) }, NOW)).toMatchObject({ patch: { held: true, heldUntil: null, status: 'closed', outcome: 'hidden' }, news: 'hidden' });
    expect(clock({ ...base, held: true, heldUntil: inDays(-1) }, NOW)).toMatchObject({ patch: { held: false }, news: 'released' });
    expect(clock({ ...base, held: true, heldUntil: inDays(1) }, NOW)).toBeNull();
    expect(clock({ ...base, status: 'closed', held: true, heldUntil: null }, NOW)).toBeNull();
  });

  it('writes and tells', async () => {
    const calls: [string, any][] = [];
    const run = async (qid: string, vars: any) => {
      calls.push([qid, vars]);
      return qid === 'contentReportsDue' ? { data: { contentReports: { data: [{ id: 4, attributes: { ...base, status: 'talking', answerUntil: inDays(-1) } }] } } } : { data: {} };
    };
    const tell = { authors: vi.fn(async () => {}), reporters: vi.fn(async () => {}) };
    expect(await contentUpkeep(run, tell, NOW)).toEqual({ hidden: 1, released: 0 });
    expect(calls.find(([q]) => q === 'contentReportUpdate')?.[1]).toMatchObject({ id: '4', data: { held: true } });
    expect(tell.authors).toHaveBeenCalledTimes(1);
    expect(tell.reporters).toHaveBeenCalledTimes(1);
  });
});

describe('the first look of the AI', () => {
  const copy = { name: 'A chair', text: 'the words', image: '', at: NOW.toISOString() };
  const seen = seenAs(copy);

  it('hides with no date, until a person decides', () => {
    const next = afterLook(base, 'threat', seen, NOW);
    expect(next).toMatchObject({ patch: { held: true, heldUntil: null, log: [{ by: 'ai', did: 'aiHold', found: 'threat', seen }] }, news: 'checked' });
    const hidden = { ...base, ...next?.patch };
    expect(clock(hidden, new Date(inDays(60)))).toBeNull();
    expect(decide(hidden, 'fine', '1', '', NOW)).toMatchObject({ patch: { held: false }, news: 'released' });
    expect(answer(hidden, '7', 'it is a quote', NOW)).toMatchObject({ status: 'answered' });
  });

  it('changes nothing when it found nothing, or when there is nothing to hide', () => {
    expect(afterLook(base, 'clear', seen, NOW)?.patch).toEqual({ log: [{ at: NOW.toISOString(), by: 'ai', did: 'aiClear', seen }] });
    for (const c of [{ held: true }, { status: 'closed', outcome: 'fine' }, { itemType: 'page' }]) expect(afterLook({ ...base, ...c }, 'threat', seen, NOW)).toBeNull();
  });

  it('is not taken twice at the same words, nor at words a person found fine', () => {
    const line = { at: '', by: 'ai', did: 'aiHold', seen };
    expect(alreadySeen({ ...base, log: [line] }, seen)).toBe(true);
    expect(alreadySeen({ ...base, log: [line] }, seenAs({ ...copy, text: 'other words' }))).toBe(false);
    expect(alreadySeen({ ...base, status: 'closed', outcome: 'fine', copy: { ...copy, at: 'then' } }, seen)).toBe(true);
    // Corrected, and put back as it was.
    expect(alreadySeen({ ...base, status: 'closed', outcome: 'changed', log: [line] }, seen)).toBe(false);
    expect(alreadySeen(base, seen)).toBe(false);
  });

  const store = (first: any, second = first, cases = [{ id: 4, attributes: first }]) => {
    const written: any[] = [];
    let reads = 0;
    const run = async (qid: string, vars: any) => {
      if (qid === 'contentReportById') return { data: { contentReport: { data: { id: 4, attributes: reads++ ? second : first } } } };
      if (qid === 'contentReportItemCases') return { data: { contentReports: { data: cases } } };
      if (qid === 'contentReportUpdate') written.push(vars);
      return { data: {} };
    };
    return { run, written, tell: { authors: vi.fn(async () => {}), reporters: vi.fn(async () => {}) } };
  };

  it('writes, and tells whoever stands behind it', async () => {
    const s = store(base);
    expect(await firstLook('4', copy, async () => 'exposed', s.run, s.tell, () => NOW)).toBe(true);
    expect(s.written).toMatchObject([{ id: '4', data: { held: true, heldUntil: null } }]);
    expect(s.tell.authors).toHaveBeenCalledTimes(1);
  });

  it('gives way to a person who decided meanwhile', async () => {
    const s = store(base, { ...base, status: 'closed', outcome: 'fine' });
    expect(await firstLook('4', copy, async () => 'threat', s.run, s.tell, () => NOW)).toBe(false);
    expect(s.written).toHaveLength(0);
  });

  it('leaves an ordinary report when it could not be read, and does not ask when a person already did', async () => {
    const s = store(base);
    expect(await firstLook('4', copy, async () => null, s.run, s.tell)).toBe(false);
    const look = vi.fn(async () => 'threat' as const);
    const settled = store(base, base, [{ id: 2, attributes: { ...base, status: 'closed', outcome: 'fine', copy } }] as any);
    expect(await firstLook('4', copy, look, settled.run, settled.tell)).toBe(false);
    expect(look).not.toHaveBeenCalled();
    expect(s.written).toHaveLength(0);
  });

  it('is not forgotten: what waits for more than a day is said once a day', async () => {
    forgetReminder();
    const waiting = (days: number) => ({ ...base, held: true, heldUntil: null, log: [{ at: inDays(-days), by: 'ai', did: 'aiHold', found: 'threat' }] });
    const run = async () => ({ data: { contentReports: { data: [{ id: 4, attributes: waiting(2) }, { id: 5, attributes: waiting(0.5) }] } } });
    const said: string[] = [];
    const tell = async (t: string) => void said.push(t);
    expect(await remindOfWaiting(run, tell, NOW)).toBe(1);
    expect(await remindOfWaiting(run, tell, new Date(NOW.getTime() + 3_600_000))).toBe(0);
    expect(said).toHaveLength(1);
    expect(said[0]).toContain('#4');
    expect(said[0].includes('#5')).toBe(false);
  });
});

describe('the messages', () => {
  const row = { id: '4', attributes: { ...base, copy: { name: 'A chair', text: 'the bad words', image: '', at: '' }, status: 'closed', outcome: 'hidden', reporterId: '12', wantsReply: true, answerUntil: inDays(7) } } as any;

  it('exist in every language, name the thing, and quote nothing', () => {
    for (const [who, what] of [['author', 'talk'], ['author', 'held'], ['author', 'checked'], ['author', 'scanned'], ['author', 'hidden'], ['author', 'released'], ['reporter', 'fine'], ['reporter', 'changed'], ['reporter', 'hidden']] as const) {
      const note = noteFor(who, what, row);
      for (const lang of ['he', 'en', 'ar', 'ru', 'es', 'fr', 'zh', 'hi', 'ja']) {
        const said = (note.body as any)[lang] as string;
        expect(said).toContain('A chair');
        expect(said.includes('{{') || said.includes('the bad words')).toBe(false);
        expect((note.title as any)[lang].length > 3).toBe(true);
      }
    }
    expect(noteFor('author', 'talk', row).links?.[0].href).toBe('/content-notes/4');
    expect(noteFor('reporter', 'hidden', row).links).toBeUndefined();
  });

  it('reach only who asked, each with their own number', async () => {
    const joined = [
      { id: '6', attributes: { ...row.attributes, reporterId: '13', wantsReply: false } },
      { id: '8', attributes: { ...row.attributes, reporterId: '14', wantsReply: true } }
    ];
    const run = async (qid: string, vars: any) =>
      qid === 'contentReportJoined'
        ? { data: { contentReports: { data: joined } } }
        : { data: { usersPermissionsUsers: { data: vars.ids.map((id: string) => ({ id, attributes: { username: `u${id}`, email: `${id}@x.y`, lang: 'en' } })) } } };
    const sent: [string[], string][] = [];
    await teller(run, async (people, note) => void sent.push([people.map((p) => p.id), note.title.en])).reporters(row);
    expect(sent).toEqual([
      [['12'], 'What was decided about report 4'],
      [['14'], 'What was decided about report 8']
    ]);
  });
});

describe('what is held', () => {
  const held = (more: any = {}) => ({ id: 4, attributes: { itemType: 'matanot', itemId: '5', authors: ['7'], status: 'new', heldUntil: new Date(Date.now() + 60_000).toISOString(), ...more } });

  it('leaves the lists, and ends by itself without a decision', () => {
    setHeld([held()]);
    expect(withoutHeld('matanot', [{ id: 5 }, { id: 6 }])).toEqual([{ id: 6 }]);
    expect(isHeld('user', 5)).toBe(false);
    expect(heldItem('matanot', '5')?.authors).toEqual(['7']);
    setHeld([held({ heldUntil: new Date(Date.now() - 1000).toISOString() })]);
    expect(isHeld('matanot', 5)).toBe(false);
    setHeld([held({ status: 'closed', heldUntil: null })]);
    expect(isHeld('matanot', 5)).toBe(true);
  });

  it('stays known when it cannot be read', async () => {
    setHeld([held()]);
    const { forgetHeldAge } = await import('$lib/server/discovery/held');
    forgetHeldAge();
    await refreshHeld(async () => {
      throw new Error('down');
    });
    expect(isHeld('matanot', 5)).toBe(true);
  });
});
