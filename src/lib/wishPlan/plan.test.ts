import { describe, expect, it } from 'vitest';
import type { AssistantState } from '$lib/assistant/types.js';
import { placeRows, planWishApply, wishToState } from '$lib/assistant/wish.js';
import { buildPlan, cleanSvg } from './build.js';
import { applyPlanOps, carryPlan, contribute, hearers, helpers, say, worthTelling, type Contribution } from './ops.js';
import { heldRows, keepMark, markOf } from './link.js';
import { narrowed, planView } from './view.js';

const input = {
  title: 'Class party',
  currency: 'ils',
  goBy: '2027-07-02',
  questions: [
    { ref: 'hall', ask: 'Until when is the hall open?', why: 'It sets how long we hire sound for', who: 'the school office' },
    { ref: 'power', ask: 'Is there power outside?', must: false }
  ],
  rows: [
    { kind: 'work', name: 'Coordination', hours: 4, low: 0, high: 400 },
    { ref: 'sound', kind: 'thing', name: 'Sound for 60', low: 1800, high: 600, waitsFor: ['hall'], who: 'skilled' },
    { kind: 'thing', name: 'Balloons', must: false, low: 50, high: 90 }
  ]
};

const build = (raw: unknown): AssistantState => {
  const r = buildPlan(raw);
  if (!('state' in r)) throw new Error(r.message);
  return r.state;
};
const keyOf = (s: AssistantState, label: string) => s.items.find((it) => it.label === label)!.key;
const offer = (s: AssistantState, c: Contribution, id = 'o1', uid?: string) => contribute(s, c, { id, at: '2026-12-23T10:00:00.000Z', uid });
const must = (r: ReturnType<typeof contribute>): AssistantState => {
  if (!('state' in r)) throw new Error(r.reason);
  return r.state;
};

describe('buildPlan', () => {
  it('turns refs into keys and says what is missing', () => {
    const s = build(input);
    const v = planView(s);
    expect(v.missing).toEqual({ answers: 1, hands: 2, choice: false });
    // The reversed pair is turned around, and the nice-to-have is outside the total.
    expect(v.range).toEqual({ low: 600, high: 2200 });
    expect(v.first).toEqual(v.range);
    expect(v.currency).toBe('ILS');
    expect(v.rows.find((r) => r.name === 'Sound for 60')).toMatchObject({ basis: 'guess', who: 'skilled', waitsFor: [keyOf(s, 'Until when is the hall open?')] });
    expect(v.questions[0].blocks).toEqual(['Sound for 60']);
  });

  it('reports a ref that points nowhere instead of guessing', () => {
    const r = buildPlan({ title: 'Trip', rows: [{ kind: 'work', name: 'Drive', waitsFor: ['nope'], option: 'bus' }] });
    expect('warnings' in r && r.warnings).toHaveLength(2);
  });

  it('refuses a plan with no title', () => {
    expect(buildPlan({ rows: [] }).ok).toBe(false);
  });

  it('keeps a plain drawing and refuses one that runs or loads something', () => {
    expect(cleanSvg('text <svg viewBox="0 0 1 1"><path d="M0 0"/></svg>')).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(cleanSvg('<svg><script>alert(1)</script></svg>')).toBeNull();
    expect(cleanSvg('<svg onload="x()"><path/></svg>')).toBeNull();
    expect(cleanSvg('<svg><a href="https://evil.example"><path/></a></svg>')).toBeNull();
  });
});

describe('options', () => {
  const s = build({
    title: 'Way in',
    options: [{ name: 'Ramp' }, { name: 'Lift' }],
    rows: [
      { kind: 'work', name: 'Engineer', low: 100, high: 200 },
      { kind: 'work', name: 'Concrete', option: 'Ramp', low: 1000, high: 2000 },
      { kind: 'thing', name: 'Platform', option: 'Lift', low: 5000, high: 9000 }
    ]
  });

  it('runs from the cheapest option to the dearest until one is chosen', () => {
    const v = planView(s);
    expect(v.range).toEqual({ low: 1100, high: 9200 });
    expect(v.missing).toEqual({ answers: 0, hands: 1, choice: true });
  });

  it('choosing one narrows the range and counts its rows', () => {
    const v = planView(applyPlanOps(s, [{ op: 'choose', option: 'Ramp' }]).state);
    expect(v.range).toEqual({ low: 1100, high: 2200 });
    expect(v.missing).toEqual({ answers: 0, hands: 2, choice: false });
    expect(narrowed(v)).toBe(true);
    expect(applyPlanOps(s, [{ op: 'choose', option: 'Boat' }]).applied).toBe(0);
  });
});

describe('what people offer through the link', () => {
  const s = build(input);
  const hall = keyOf(s, 'Until when is the hall open?');
  const sound = keyOf(s, 'Sound for 60');

  it('waits: the plan does not change until the owner puts it in', () => {
    const after = must(offer(s, { gap: hall, kind: 'answer', text: 'Until ten', name: 'Noa' }));
    expect(planView(after).missing.answers).toBe(1);
    expect(planView(after).questions[0]).toMatchObject({ waiting: 1, answer: null });

    const settled = applyPlanOps(after, [{ op: 'settle', id: 'o1', to: 'in' }]).state;
    const v = planView(settled);
    expect(v.missing.answers).toBe(0);
    expect(v.questions[0].answer).toEqual({ text: 'Until ten', by: 'Noa', basis: 'said' });
    expect(v.rows.find((r) => r.key === sound)?.waitsFor).toEqual([]);
  });

  it('never shows others the words, the contact or the account of an offer', () => {
    const after = must(offer(s, { gap: sound, kind: 'someone', text: 'My cousin Avi', name: 'Dan', contact: '050-1234567' }, 'o1', '77'));
    const publicJson = JSON.stringify(planView(after));
    for (const secret of ['cousin', '050-1234567', '"77"']) expect(publicJson).not.toContain(secret);
    expect(planView(after, { owner: true }).rows.find((r) => r.key === sound)?.offers?.[0]).toMatchObject({ contact: '050-1234567', text: 'My cousin Avi' });
    expect(JSON.stringify(planView(after, { owner: true }))).not.toContain('"77"');
  });

  it('asks for what each kind needs', () => {
    expect(offer(s, { gap: hall, kind: 'answer', text: ' ', name: 'Noa' })).toMatchObject({ reason: 'text' });
    expect(offer(s, { gap: hall, kind: 'answer', text: 'Ten' })).toMatchObject({ reason: 'name' });
    expect(offer(s, { gap: hall, kind: 'me', name: 'Noa', contact: 'x' })).toMatchObject({ reason: 'kind' });
    expect(offer(s, { gap: sound, kind: 'me', name: 'Noa' })).toMatchObject({ reason: 'contact' });
    expect(offer(s, { gap: sound, kind: 'me', name: 'Noa' }, 'o1', '7').ok).toBe(true);
    expect(offer(s, { gap: 'w99', kind: 'answer', text: 'x', name: 'y' })).toMatchObject({ reason: 'gone' });
  });

  it('a gap takes only so many unread offers', () => {
    let state = s;
    for (let i = 0; i < 20; i++) state = must(offer(state, { gap: hall, kind: 'answer', text: 'x', name: 'y' }, `o${i}`));
    expect(offer(state, { gap: hall, kind: 'answer', text: 'x', name: 'y' }, 'o20')).toMatchObject({ reason: 'full' });
  });

  it('a second answer replaces the first, which is set aside and can come back', () => {
    let state = must(offer(s, { gap: hall, kind: 'answer', text: 'Ten', name: 'Noa' }, 'a'));
    state = must(offer(state, { gap: hall, kind: 'answer', text: 'Eleven', name: 'Office' }, 'b'));
    state = applyPlanOps(state, [{ op: 'settle', id: 'a', to: 'in' }, { op: 'settle', id: 'b', to: 'in' }]).state;
    expect(planView(state).questions[0].answer?.text).toBe('Eleven');
    expect(state.plan?.offers?.map((o) => o.status)).toEqual(['aside', 'in']);
    state = applyPlanOps(state, [{ op: 'settle', id: 'b', to: 'aside' }]).state;
    expect(planView(state).questions[0].answer).toBeNull();
  });
});

describe('the owner', () => {
  it('fills every gap and the plan is ready', () => {
    const s = build(input);
    const r = applyPlanOps(s, [
      { op: 'answer', key: keyOf(s, 'Until when is the hall open?'), text: 'Ten', by: 'Me' },
      { op: 'assign', key: keyOf(s, 'Coordination'), name: 'Me' },
      { op: 'assign', key: keyOf(s, 'Sound for 60'), name: 'Dan' },
      { op: 'setSpec', key: keyOf(s, 'Sound for 60'), spec: { low: 700, high: 800, takenBy: { name: 'someone else' } } },
      { op: 'add', group: 'wishQuestions', label: 'Any allergies?', spec: { importance: 'nice' } },
      { op: 'nonsense' }
    ]);
    expect(r).toMatchObject({ applied: 5 });
    expect(r.rejected).toHaveLength(1);
    const v = planView(r.state);
    expect(v.ready).toBe(true);
    expect(v.range).toEqual({ low: 700, high: 1200 });
    expect(narrowed(v)).toBe(true);
    // setSpec cannot say who does a row; that has an op of its own.
    expect(v.rows.find((x) => x.name === 'Sound for 60')?.takenBy).toBe('Dan');
  });

  it('sets a row aside without losing it, and only they see it there', () => {
    const s = build(input);
    const state = applyPlanOps(s, [{ op: 'drop', key: keyOf(s, 'Sound for 60') }]).state;
    expect(planView(state).range).toEqual({ low: 0, high: 400 });
    expect(planView(state).aside).toEqual([]);
    expect(planView(state, { owner: true }).aside.map((a) => a.name)).toEqual(['Sound for 60']);
  });
});

describe('a plan that became a wish', () => {
  it('keeps its ranges, questions and offers when the list is rebuilt from the wish', () => {
    let s = build(input);
    s = must(offer(s, { gap: keyOf(s, 'Sound for 60'), kind: 'me', name: 'Dan', contact: 'dan@x' }));
    const saved = planWishApply(s);
    expect(saved.extracted_missions.map((m) => m.name)).toEqual(['Coordination']);
    // The row Dan does is in the wish too: it is one list.
    expect(saved.extracted_resources.map((m) => m.name)).toEqual(['Sound for 60', 'Balloons']);
    const after = carryPlan(s, wishToState({ name: 'Class party', ...saved }));
    expect(planView(after, { owner: true })).toEqual({ ...planView(s, { owner: true }) });
    // And the next save writes the same rows, not a second copy of them.
    expect(planWishApply(after, saved).changed).toBe(false);
  });

  const twoWays = {
    title: 'A lift for the entrance',
    options: [{ name: 'Ramp' }, { name: 'Lift' }],
    rows: [
      { kind: 'work', name: 'Permit' },
      { kind: 'work', name: 'Pour the ramp', option: 'Ramp', low: 5, high: 9 },
      { kind: 'work', name: 'Install the lift', option: 'Lift' }
    ]
  };
  const names = (s: AssistantState) => planWishApply(s).extracted_missions.map((m) => m.name);

  it('sends only the way that was chosen, and keeps the other way in the plan', () => {
    let s = applyPlanOps(build(twoWays), [{ op: 'choose', option: 'Lift' }]).state;
    expect(names(s)).toEqual(['Permit', 'Install the lift']);
    s = placeRows(s, planWishApply(s).order);
    s = carryPlan(s, wishToState(planWishApply(s)));
    expect(planView(s).rows.find((r) => r.name === 'Pour the ramp')).toMatchObject({ option: 'Ramp', low: 5 });
    // The other way after all: its rows come in, the first one's go out.
    s = applyPlanOps(s, [{ op: 'choose', option: 'Ramp' }]).state;
    expect(names(s)).toEqual(['Permit', 'Pour the ramp']);
  });

  it('follows what was done on the wish: a rename, a removal, a new row', () => {
    let s = build(input);
    s = applyPlanOps(s, [{ op: 'assign', key: keyOf(s, 'Balloons'), name: 'Noa' }]).state;
    const out = planWishApply(s);
    s = placeRows(s, out.order);
    const wish = { extracted_missions: [{ name: 'Coordinating the day', hoursEst: 6 }, { name: 'Clearing up' }], extracted_resources: [out.extracted_resources[1]] };
    const after = carryPlan(s, wishToState(wish));
    const v = planView(after, { owner: true });
    expect(v.rows.map((r) => [r.name, r.hours, r.high, r.takenBy])).toEqual([
      ['Coordinating the day', 6, 400, null],
      ['Balloons', null, 90, 'Noa'],
      ['Clearing up', null, null, null]
    ]);
    expect(v.aside.map((a) => a.name)).toEqual(['Sound for 60']);
    expect(markOf('9', after).taken).toEqual(['r:0']);
    // It comes back, at the end of the wish's list.
    const back = applyPlanOps(after, [{ op: 'restore', key: v.aside[0].key }]).state;
    expect(planWishApply(back).extracted_resources.map((r) => r.name)).toEqual(['Balloons', 'Sound for 60']);
  });

  it('does not move a row a supplier answered, and does not change it from here', () => {
    let s = build(input);
    const out = planWishApply(s);
    const offers = [{ attributes: { status_proposal: 'suggested', covered_resources: [{ extracted_resource_idx: '1' }] } }];
    s = carryPlan(placeRows(s, out.order), wishToState(out, offers));
    const balloons = keyOf(s, 'Balloons');
    const r = applyPlanOps(s, [
      { op: 'rename', key: balloons, label: 'Lanterns' },
      { op: 'setSpec', key: balloons, spec: { high: 120 } },
      { op: 'drop', key: keyOf(s, 'Sound for 60') }
    ]);
    // What it costs is the plan's own estimate; the name is what they answered.
    expect(r.rejected.map((x) => x.reason)).toEqual(['committed']);
    expect(planView(r.state).rows.find((x) => x.name === 'Balloons')).toMatchObject({ high: 120, answered: true });
    // The row before it left the plan and stays in the wish, to hold the place.
    const next = planWishApply(r.state);
    expect(next.extracted_resources.map((x) => x.name)).toEqual(['Sound for 60', 'Balloons']);
    expect(markOf('9', placeRows(r.state, next.order)).off).toEqual(['r:0']);
  });

  it('is no longer missing hands for a row whose supplier was chosen', () => {
    const s = build(input);
    const out = planWishApply(s);
    const chosen = [{ attributes: { status_proposal: 'accepted', covered_missions: [{ extracted_mission_idx: '0' }] } }];
    const v = planView(carryPlan(placeRows(s, out.order), wishToState(out, chosen)));
    expect(v.rows[0]).toMatchObject({ found: true, takenBy: null });
    expect(v.missing.hands).toBe(1);
  });

  it('marks places and never names, and a page that knows nothing of it cannot erase the mark', () => {
    const plan = { session: '9', taken: ['m:0', 'nope'], off: ['r:1'] };
    expect([...heldRows({ plan })]).toEqual(['m:0', 'r:1']);
    expect([...heldRows({ plan: { session: 'x', taken: ['m:0'] } })]).toEqual([]);
    expect(keepMark({ skills: [], plan: { session: '1', taken: [] } }, { plan })).toEqual({ skills: [], plan: { session: '9', taken: ['m:0'], off: ['r:1'] } });
    expect(keepMark({ plan }, null)).toEqual({});
  });

  it('leaves an ordinary wish list alone', () => {
    const rebuilt = wishToState({ extracted_missions: [{ name: 'A' }] });
    expect(carryPlan({ items: [] }, rebuilt)).toBe(rebuilt);
  });
});

describe('changes people propose to the list (C4)', () => {
  const s = build(input);
  const sound = keyOf(s, 'Sound for 60');
  const settle = (state: AssistantState, id = 'o1', to: 'in' | 'aside' = 'in') => applyPlanOps(state, [{ op: 'settle', id, to }]);

  it('a change waits, then becomes the row, with its price as something people said', () => {
    const after = must(offer(s, { gap: sound, kind: 'change', propose: { label: 'Sound for 80', high: 2500, low: 900 }, name: 'Dan', text: 'More families came' }));
    expect(planView(after).rows.find((r) => r.key === sound)).toMatchObject({ name: 'Sound for 60', waiting: 1 });
    // Others see that something waits, not what.
    expect(JSON.stringify(planView(after))).not.toContain('Sound for 80');
    const v = planView(settle(after).state);
    expect(v.rows.find((r) => r.key === sound)).toMatchObject({ name: 'Sound for 80', low: 900, high: 2500, basis: 'said' });
  });

  it('a change that changes nothing, and one with no reason to remove, are sent back', () => {
    expect(offer(s, { gap: sound, kind: 'change', propose: { label: 'Sound for 60', low: 600, high: 1800 }, name: 'Dan' })).toMatchObject({ reason: 'same' });
    expect(offer(s, { gap: sound, kind: 'drop', name: 'Dan' })).toMatchObject({ reason: 'text' });
    expect(offer(s, { kind: 'add', propose: { group: 'wishMissions', label: 'x' }, name: 'Dan' })).toMatchObject({ reason: 'label' });
    expect(offer(s, { kind: 'add', propose: { group: 'products', label: 'Tables' }, name: 'Dan' })).toMatchObject({ reason: 'kind' });
  });

  it('an addition belongs to no row until it is put in', () => {
    const after = must(offer(s, { kind: 'add', propose: { group: 'wishMissions', label: 'Clear up', low: 100 }, name: 'Dan', text: 'Someone has to' }));
    expect(planView(after).additions).toEqual({ waiting: 1 });
    expect(planView(after, { owner: true }).additions.offers?.[0]).toMatchObject({ propose: { group: 'wishMissions', label: 'Clear up', low: 100, high: 100 } });
    const v = planView(settle(after).state, { owner: true });
    expect(v.additions).toEqual({ waiting: 0, offers: [] });
    const row = v.rows.find((r) => r.name === 'Clear up')!;
    expect(row).toMatchObject({ low: 100, high: 100, note: 'Someone has to', kind: 'work' });
    expect(row.offers?.[0]).toMatchObject({ name: 'Dan', status: 'in' });
  });

  it('a removal takes the row off, where it can come back; the offer itself is not undone', () => {
    const off = settle(must(offer(s, { gap: sound, kind: 'drop', name: 'Dan', text: 'The hall has sound' }))).state;
    const v = planView(off, { owner: true });
    expect(v.rows.some((r) => r.key === sound)).toBe(false);
    expect(v.aside).toContainEqual({ key: sound, name: 'Sound for 60' });
    expect(settle(off, 'o1', 'aside').applied).toBe(0);
  });

  it('a change put in does not take the place of whoever does the row', () => {
    let state = must(offer(s, { gap: sound, kind: 'me', name: 'Noa', contact: 'n@x.il' }, 'hands'));
    state = settle(state, 'hands').state;
    state = settle(must(offer(state, { gap: sound, kind: 'change', propose: { low: 700, high: 900 }, name: 'Dan' }))).state;
    const row = planView(state, { owner: true }).rows.find((r) => r.key === sound)!;
    expect(row).toMatchObject({ takenBy: 'Noa', low: 700, high: 900 });
    expect(row.offers?.map((o) => o.status)).toEqual(['in', 'in']);
  });

  it('a row a supplier answered keeps its name, and a proposal to rename it goes nowhere', () => {
    const answered: AssistantState = { ...s, items: s.items.map((it) => (it.key === sound ? { ...it, committed: { proposalId: '1' } as any } : it)) };
    expect(offer(answered, { gap: sound, kind: 'drop', name: 'Dan', text: 'no need' })).toMatchObject({ reason: 'kind' });
    const renamed = must(offer(s, { gap: sound, kind: 'change', propose: { label: 'Other' }, name: 'Dan' }));
    const later: AssistantState = { ...renamed, items: answered.items };
    expect(settle(later)).toMatchObject({ applied: 0, rejected: [{ reason: 'committed' }] });
  });
});

describe('someone the owner chose to edit', () => {
  const s = build(input);
  const sound = keyOf(s, 'Sound for 60');
  it('changes the rows and nothing else', () => {
    const r = applyPlanOps(
      s,
      [
        { op: 'rename', key: sound, label: 'Sound for 80' },
        { op: 'add', group: 'wishMissions', label: 'Clear up' },
        { op: 'summary', text: 'mine now' },
        { op: 'settle', id: 'o1', to: 'in' },
        { op: 'invite', name: 'Friend' },
        { op: 'setField', field: 'title', value: 'x' }
      ],
      'manual',
      new Date(),
      { editor: true, mint: () => 'abcdefgh' }
    );
    expect(r.applied).toBe(2);
    expect(r.rejected.map((x) => x.reason)).toEqual(['notAllowed', 'notAllowed', 'notAllowed', 'notAllowed']);
  });
  it('sees what came off, and not what people offered', () => {
    const v = planView(applyPlanOps(must(offer(s, { gap: sound, kind: 'me', name: 'Noa', contact: '050-1' })), [{ op: 'drop', key: sound }]).state, { editor: true });
    expect(v.aside).toHaveLength(1);
    expect(JSON.stringify(v)).not.toContain('050-1');
  });
});

describe('the conversation beside a row', () => {
  const s = build(input);
  const sound = keyOf(s, 'Sound for 60');
  const put = (state: AssistantState, id: string, at: string, uid?: string, by?: 'owner') => {
    const r = say(state, { gap: sound, name: `n${id}`, text: `t${id}` }, { id, at, uid, by });
    if (!('note' in r)) throw new Error(r.reason);
    return r;
  };

  it('is read by everyone at once, without the account behind it', () => {
    const v = planView(put(s, '1', '2026-12-23T10:00:00Z', '77').state);
    expect(v.rows.find((r) => r.key === sound)?.talk).toEqual([{ id: '1', name: 'n1', text: 't1', at: '2026-12-23T10:00:00Z', by: null }]);
    expect(JSON.stringify(v)).not.toContain('"77"');
  });

  it('the owner takes a message off', () => {
    const { state } = put(s, '1', '2026-12-23T10:00:00Z');
    expect(planView(applyPlanOps(state, [{ op: 'unsay', id: '1' }]).state).rows.find((r) => r.key === sound)?.talk).toEqual([]);
  });

  it('tells the owner and whoever is in it, once for a run of messages', () => {
    const a = put(s, '1', '2026-12-23T10:00:00Z', '8');
    expect(hearers(a.state, a.note, '7')).toEqual(['7']);
    const b = put(a.state, '2', '2026-12-23T10:05:00Z', '9');
    // The owner has an unread message from five minutes ago; 8 has heard nothing back yet.
    expect(hearers(b.state, b.note, '7')).toEqual(['8']);
    const c = put(b.state, '3', '2026-12-23T10:06:00Z', '7', 'owner');
    expect(hearers(c.state, c.note, '7')).toEqual(['9']);
    const d = put(c.state, '4', '2026-12-23T10:07:00Z', '9');
    expect(hearers(d.state, d.note, '7')).toEqual(['7']);
    const e = put(d.state, '5', '2026-12-23T11:00:00Z');
    expect(hearers(e.state, e.note, '7').sort()).toEqual(['7', '8', '9']);
  });
});

describe('telling the people who helped', () => {
  const now = new Date('2026-12-23T10:00:00Z');
  const s = build(input);
  const sound = keyOf(s, 'Sound for 60');
  const narrow = (state: AssistantState, low: number, high: number) => applyPlanOps(state, [{ op: 'setSpec', key: sound, spec: { low, high } }]).state;

  it('only when the range got clearly tighter, and once a day', () => {
    // 600–2200 at first: a width of 1600.
    expect(worthTelling(s, narrow(s, 700, 1800), now)).toBeNull();
    const tight = narrow(s, 900, 1200);
    expect(worthTelling(s, tight, now)).toEqual({ low: 900, high: 1600 });
    const told: AssistantState = { ...tight, plan: { ...tight.plan!, told: { low: 900, high: 1600, at: '2026-12-23T08:00:00Z' } } };
    expect(worthTelling(told, narrow(told, 1000, 1000), now)).toBeNull();
    expect(worthTelling(told, narrow(told, 1000, 1000), new Date('2026-12-25T10:00:00Z'))).toEqual({ low: 1000, high: 1400 });
  });

  it('not when a price was only taken off', () => {
    expect(worthTelling(s, applyPlanOps(s, [{ op: 'setSpec', key: sound, spec: { low: null, high: null } }]).state, now)).toBeNull();
  });

  it('reaches the accounts whose words are in the plan, never the owner', () => {
    const hall = keyOf(s, 'Until when is the hall open?');
    let state = must(offer(s, { gap: hall, kind: 'answer', text: 'Ten', name: 'Noa' }, 'a', '8'));
    state = must(offer(state, { gap: sound, kind: 'me', name: 'Dan' }, 'b', '9'));
    expect(helpers(applyPlanOps(state, [{ op: 'settle', id: 'a', to: 'in' }]).state, '7')).toEqual(['8']);
    expect(helpers(applyPlanOps(state, [{ op: 'settle', id: 'a', to: 'in' }]).state, '8')).toEqual([]);
  });

  it('a plan that opened with no prices is measured from its first whole estimate', () => {
    const bare = build({ title: 'Trip', rows: [{ kind: 'work', name: 'Drive' }, { kind: 'thing', name: 'Bus' }] });
    const [a, b] = bare.items.map((it) => it.key);
    const half = applyPlanOps(bare, [{ op: 'setSpec', key: a, spec: { low: 10, high: 20 } }]).state;
    expect(planView(half).first).toBeNull();
    expect(planView(applyPlanOps(half, [{ op: 'setSpec', key: b, spec: { low: 100, high: 300 } }]).state).first).toEqual({ low: 110, high: 320 });
  });
});
