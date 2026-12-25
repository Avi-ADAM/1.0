// The value ledger (SPEC §6.9): every number continues the one before it, so the
// chain sums to what the server has, whoever signed and in whatever order it came.

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { emptyState, project, type ProjectState } from './projection';
import type { ConsentEvent } from './event';
import { applyLedgerEntries, ledgerTotals, parseLedgerEntries, type LedgerEntry } from './ledger';
import { computeStateRoot, normalizeState } from './stateRoot';
import { restoreState } from './stateRestore';
import { ledgerPostConsentSpec, planLedgerEntries, stillStanding, type ValueSourceRow } from './specs/ledgerLazy';
import { heldConfirmConsentSpec, heldWord, planHeldConfirms } from './specs/heldConfirm';
import { auditHeld, auditLedger } from './ledgerAudit';

let n = 0;
const ev = (actor: string, action: string, subject: [string, string], predicate: any, ts: number, parents: string[] = []) =>
  ({ v: 1, id: `e${String(++n).padStart(5, '0')}`, actor, device: 'd', action, subject: { type: subject[0], id: subject[1] }, predicate, parents, ts, nonce: 'n', sig: 's' }) as unknown as ConsentEvent;
const join = (actor: string, ts = 0) => ev(actor, 'project.join', ['project', '5'], undefined, ts);
const post = (actor: string, entries: unknown, ts: number, parents: string[] = []) =>
  ev(actor, 'ledger.post', ['project', '5'], { order: ts, entries }, ts, parents);
const step = (from: string, to: string, over: Partial<LedgerEntry> = {}): LedgerEntry =>
  ({ account: 'value/user:1', source: 'finnished-mission:55', from, to, ...over });
const totals = (s: ProjectState) => Object.fromEntries(ledgerTotals(s.ledger));
const fold = (...events: ConsentEvent[]) => project(events, '5');

describe('ledger.post', () => {
  it('sums a member’s sources, and a correction is one more entry', () => {
    const s = fold(
      join('1'),
      post('1', [step('0', '100000'), step('0', '5000', { source: 'rikmash:3' })], 10),
      post('1', [step('100000', '150000')], 20),
      post('1', [step('150000', '140000')], 30)
    );
    expect(totals(s)).toEqual({ 'value/user:1': 145000n });
  });

  it('the same growth signed by two devices counts once', () => {
    const s = fold(join('1'), join('2'), post('1', [step('0', '100000')], 10), post('2', [step('0', '100000')], 11));
    expect(totals(s)).toEqual({ 'value/user:1': 100000n });
  });

  it('an entry that continues nothing is skipped alone', () => {
    const s = fold(join('1'), post('1', [step('700', '900'), step('0', '5000', { source: 'rikmash:3' })], 10));
    expect(totals(s)).toEqual({ 'value/user:1': 5000n });
  });

  it('a source that goes to zero leaves no trace in the state', () => {
    const s = fold(join('1'), post('1', [step('0', '100')], 10), post('1', [step('100', '0')], 20));
    expect(s.ledger.size).toBe(0);
  });

  it('refuses a stranger, another subject, and a malformed list as a whole', () => {
    const bad: unknown[] = [
      [step('0', '100'), step('0', '1.5', { source: 'rikmash:1' })],
      [step('0', '+5')], [step('0', '007')], [step('-0', '5')], [step('5', '5')],
      [step('0', '5'), step('0', '6')], // one source twice
      [step('0', '5', { account: 'value/dana' })], [step('0', '5', { source: 'x' })],
      [step('0', 5 as any)], [], null, 'x'
    ];
    for (const entries of bad) {
      expect(parseLedgerEntries(entries)).toBeNull();
      expect(fold(join('1'), post('1', entries, 10)).ledger.size).toBe(0);
    }
    expect(fold(join('1'), post('9', [step('0', '100')], 10)).ledger.size).toBe(0);
    expect(fold(join('1'), ev('1', 'ledger.post', ['mission', '5'], { order: 1, entries: [step('0', '1')] }, 10)).ledger.size).toBe(0);
  });

  it('never touches the ledger it was given', () => {
    const before = applyLedgerEntries(new Map(), [step('0', '100')]).ledger;
    applyLedgerEntries(before, [step('100', '300')]);
    expect(before.get('value/user:1')?.get('finnished-mission:55')).toBe(100n);
  });
});

describe('the state root', () => {
  const founded = () => fold(join('1'), post('1', [step('0', '100000')], 10));

  it('v2 does not know the ledger; v3 carries it, and only when it is not empty', async () => {
    const bare = { ...founded(), ledger: new Map() };
    expect(await computeStateRoot(founded(), 2)).toBe(await computeStateRoot(bare, 2));
    expect(await computeStateRoot(founded(), 3)).not.toBe(await computeStateRoot(bare, 3));
    expect(normalizeState(bare, 3)).not.toHaveProperty('ledger');
  });

  it('a v3 snapshot gives the ledger back', () => {
    const flat = JSON.parse(JSON.stringify(normalizeState(founded(), 3)));
    const back = restoreState(flat);
    expect(back.ok).toBe(true);
    expect((back as any).state.ledger).toEqual(founded().ledger);
  });
});

describe('planLedgerEntries', () => {
  const row = (over: Partial<ValueSourceRow> = {}): ValueSourceRow =>
    ({ account: 'value/user:1', source: 'finnished-mission:55', amount: '100000', ...over });

  it('opens from zero, then signs only what moved, naming each approval once', () => {
    const first = planLedgerEntries([row({ because: ['finiapruval:9'], basis: { minutes: 600, perhour: 100 } })], new Map());
    expect(first).toEqual([step('0', '100000', { basis: { minutes: 600, perhour: 100 }, because: ['finiapruval:9'] })]);
    const s = fold(join('1'), post('1', first, 10));
    expect(planLedgerEntries([row()], s.ledger)).toEqual([]);
    const grown = [row({ amount: '150000', because: ['finiapruval:9', 'finiapruval:12'] })];
    expect(planLedgerEntries(grown, s.ledger, [post('1', first, 10)])).toEqual([
      step('100000', '150000', { because: ['finiapruval:12'] })
    ]);
  });

  it('takes a source the server does not have to zero, and leaves other books alone', () => {
    const { ledger } = applyLedgerEntries(new Map(), [step('0', '777'), step('0', '5', { account: 'held/user:1' })]);
    expect(planLedgerEntries([], ledger)).toEqual([step('777', '0')]);
    expect(planLedgerEntries([], ledger, [], ['value/', 'held/'])).toEqual([step('5', '0', { account: 'held/user:1' }), step('777', '0')]);
  });

  it('drops what someone else signed while the server answered', () => {
    const { ledger } = applyLedgerEntries(new Map(), [step('0', '100000')]);
    expect(stillStanding([step('0', '100000'), step('0', '5', { source: 'rikmash:1' })], ledger)).toHaveLength(1);
  });

  // Two devices, each reading the server at its own moment and hearing of the other
  // late, or never until the end. Whatever happens, one more look settles it.
  it('two devices that sign at the same time end where the server is', () => {
    const act = fc.record({
      device: fc.constantFrom('1', '2'),
      source: fc.constantFrom('finnished-mission:1', 'finnished-mission:2', 'rikmash:1'),
      amount: fc.integer({ min: -500, max: 100_000 }),
      sync: fc.boolean()
    });
    fc.assert(
      fc.property(fc.array(act, { maxLength: 25 }), fc.array(fc.integer({ min: 0, max: 1000 }), { minLength: 40, maxLength: 40 }), (acts, dice) => {
        const server = new Map<string, number>();
        const rows = (): ValueSourceRow[] =>
          [...server].filter(([, a]) => a !== 0).map(([source, a]) => row({ source, amount: String(a) }));
        const start = [join('1'), join('2')];
        const seen: Record<string, ConsentEvent[]> = { '1': [...start], '2': [...start] };
        let ts = 100;
        const sign = (device: string) => {
          const mine = seen[device];
          const entries = planLedgerEntries(rows(), fold(...mine).ledger, mine);
          if (!entries.length) return;
          const heads = mine.filter((e) => !mine.some((x) => x.parents.includes(e.id))).map((e) => e.id);
          const params = { at: ++ts, entries };
          mine.push(ev(device, 'ledger.post', ['project', '5'], ledgerPostConsentSpec.predicateFromParams!(params), ts, heads));
        };
        const meet = () => {
          const all = [...new Map([...seen['1'], ...seen['2']].map((e) => [e.id, e])).values()];
          seen['1'] = [...all];
          seen['2'] = [...all];
        };
        for (const a of acts) {
          server.set(a.source, a.amount);
          sign(a.device);
          if (a.sync) meet();
        }
        meet();
        sign('1');
        const want = [...server.values()].reduce((x, y) => x + y, 0);
        const final = fold(...seen['1']);
        expect([...ledgerTotals(final.ledger).values()].reduce((x, y) => x + y, 0n)).toBe(BigInt(want));
        // The order events arrive in is not part of the result.
        const shuffled = seen['1'].map((e, i) => [dice[i % dice.length], e] as const).sort((x, y) => x[0] - y[0]).map(([, e]) => e);
        expect(fold(...shuffled).ledger).toEqual(final.ledger);
      }),
      { numRuns: 150 }
    );
  });
});

describe('auditLedger', () => {
  const yes = (actor: string, amount: string | null, ts: number, order = 0, id = '9') =>
    ev(actor, 'mission.approve.vote', ['finiapruval', id], { what: true, order, ...(amount ? { terms: { minutes: 600, perhour: 100, amount } } : {}) }, ts);
  const silence = (ts: number, closingRound = 0) =>
    ev('1', 'consensus.timeout', ['finiapruval', '9'], { closingRound, decision: 'approve' }, ts);
  const value = (to = '100000', because = ['finiapruval:9']) => post('1', [step('0', to, { because })], 50);
  const audit = (...events: ConsentEvent[]) => {
    const all = [join('1'), join('2'), ...events];
    const { total, signed } = auditLedger(fold(...all), all);
    return [Number(total), Number(signed)];
  };

  it('counts value whose approval everyone signed on the same number', () => {
    expect(audit(yes('1', '100000', 10), yes('2', '100000', 11), value())).toEqual([100000, 100000]);
  });

  it('or that the rikma’s clock ran out on', () => {
    expect(audit(yes('1', '100000', 10), silence(20), value())).toEqual([100000, 100000]);
  });

  it('does not count a missing yes, a yes with no number, or two numbers', () => {
    expect(audit(yes('1', '100000', 10), value())).toEqual([100000, 0]);
    expect(audit(yes('1', '100000', 10), yes('2', null, 11), value())).toEqual([100000, 0]);
    expect(audit(yes('1', '100000', 10), yes('2', '90000', 11), value())).toEqual([100000, 0]);
  });

  it('a yes on an older round is not a yes on the counter', () => {
    const first = [yes('1', '100000', 10), yes('2', '100000', 11)];
    expect(audit(...first, yes('2', '80000', 12, 1), value('80000'))).toEqual([80000, 0]);
    expect(audit(...first, yes('2', '80000', 12, 1), yes('1', '80000', 13, 1), value('80000'))).toEqual([80000, 80000]);
  });

  it('never claims more than was approved, nor uses one approval twice', () => {
    const both = [yes('1', '100000', 10), yes('2', '100000', 11)];
    expect(audit(...both, value('250000'))).toEqual([250000, 100000]);
    const twice = post('1', [
      step('0', '100000', { because: ['finiapruval:9'] }),
      step('0', '100000', { source: 'finnished-mission:56', because: ['finiapruval:9'] })
    ], 50);
    expect(audit(...both, twice)).toEqual([200000, 100000]);
  });

  it('whoever joined later was not asked', () => {
    expect(audit(yes('1', '100000', 10), yes('2', '100000', 11), join('3', 30), value())).toEqual([100000, 100000]);
  });

  // ── resources and stipends (V2ב, SPEC §6.10) ──
  const says = (actor: string, ref: [string, string], terms: unknown, ts: number, order = 0, what = true) =>
    ev(actor, 'value.vote', ref, { what, order, ...(terms ? { terms } : {}) }, ts);
  const quiet = (ref: [string, string], order = 0) => ev('1', 'value.timeout', ref, { order, expectedEnd: 30, attestedNow: 40 }, 40);
  const RES: [string, string] = ['maap', '12'];
  const gives = (who: string, amount: string) => ({ moves: [{ account: `value/user:${who}`, amount }] });
  const resource = (to = '70000') => post('1', [step('0', to, { source: 'rikmash:3', because: ['maap:12'] })], 50);

  it('counts a resource everyone signed for its giver, and for nobody else', () => {
    const both = (terms: unknown) => [says('1', RES, terms, 10), says('2', RES, terms, 11)];
    expect(audit(...both(gives('1', '70000')), resource())).toEqual([70000, 70000]);
    expect(audit(...both(gives('2', '70000')), resource())).toEqual([70000, 0]);
    expect(audit(says('1', RES, gives('1', '70000'), 10), says('2', RES, gives('1', '60000'), 11), resource())).toEqual([70000, 0]);
  });

  it('a silent month counts on the round that stood, unless someone objected', () => {
    const report = says('1', RES, gives('1', '70000'), 10);
    expect(audit(report, resource())).toEqual([70000, 0]);
    expect(audit(report, quiet(RES), resource())).toEqual([70000, 70000]);
    expect(audit(report, quiet(RES, 1), resource())).toEqual([70000, 0]);
    expect(audit(report, says('2', RES, null, 11, 0, false), quiet(RES), resource())).toEqual([70000, 0]);
  });

  const PAY: [string, string] = ['stipend-payment', '7'];
  const deal = (paid: number) => ({
    moves: [{ account: 'value/user:1', amount: String(paid * 2) }, { account: 'value/user:2', amount: String(-paid) }],
    basis: { paid: String(paid), from: 'user:1', to: 'user:2' }
  });
  const paidRows = (paid: number) => post('1', [
    step('0', '500000', { source: 'finnished-mission:55', account: 'value/user:2' }),
    step('0', String(paid * 2), { source: 'stipend-payment:7', because: ['stipend-payment:7'] }),
    step('0', String(-paid), { account: 'value/user:2', source: 'stipend-payment:7', because: ['stipend-payment:7'] })
  ], 50);

  it('a stipend rests on the one who received, or on their silence after the one who paid', () => {
    const [sent, got] = [says('1', PAY, deal(100000), 10), says('2', PAY, deal(100000), 11)];
    expect(audit(sent, paidRows(100000))).toEqual([600000, 0]);
    expect(audit(got, paidRows(100000))).toEqual([600000, 200000]);
    expect(audit(sent, quiet(PAY), paidRows(100000))).toEqual([600000, 200000]);
  });

  it('less arrived than was sent: the receiver’s number is the one that stands', () => {
    expect(audit(says('1', PAY, deal(100000), 10), says('2', PAY, deal(40000), 11, 1), paidRows(40000))).toEqual([540000, 80000]);
  });

  it('an empty ledger is zero', () => {
    expect(auditLedger(emptyState('5'), [])).toEqual({ total: 0n, signed: 0n });
  });
});

describe('auditHeld: whose word stands behind money that is in their hands', () => {
  const money = (who: string, source: string, to: string, from = '0') => step(from, to, { account: `held/user:${who}`, source });
  const row = (who: string, source: string, amount: string, more: Partial<ValueSourceRow> = {}): ValueSourceRow =>
    ({ account: `held/user:${who}`, source, amount, ...more });
  const confirm = (who: string, holds: unknown, ts: number) => ev(who, 'held.confirm', ['project', '5'], { order: ts, holds, why: 'device-match' }, ts);
  const audit = (...all: ConsentEvent[]) => {
    const { total, confirmed } = auditHeld(fold(join('1'), join('2'), ...all), all);
    return [Number(total), Number(confirmed)];
  };

  it("counts the holder's own word, and only on this very amount", () => {
    const posted = post('2', [money('1', 'sale:3', '90000')], 10);
    const hold = (amount: string) => [{ source: 'sale:3', amount }];
    expect(audit(posted)).toEqual([90000, 0]);
    expect(audit(posted, confirm('2', hold('90000'), 11))).toEqual([90000, 0]); // not theirs to say
    expect(audit(posted, confirm('1', hold('90000'), 11))).toEqual([90000, 90000]);
    expect(audit(posted, confirm('1', hold('90000'), 11), confirm('1', hold('40000'), 12))).toEqual([90000, 0]);
  });

  it('a sale the holder reported, or agreed to, is their word already; silence is not', () => {
    const report = (by: string, more: any) => ev(by, 'sale.record', ['sale', '3'], { total: 900, holder: '1', ...more }, 5);
    const posted = post('2', [money('1', 'sale:3', '90000')], 10);
    expect(audit(report('1', { holderStatus: 'self' }), posted)).toEqual([90000, 90000]);
    const claim = report('2', { holderStatus: 'open', decisionId: '44' });
    expect(audit(claim, posted)).toEqual([90000, 0]);
    expect(audit(claim, ev('1', 'decision.vote', ['decision', '44'], { what: true, order: 1 }, 6), posted)).toEqual([90000, 90000]);
  });

  it('a device signs what is with its own member, once, and never for someone who only kept silent', () => {
    const rows = [row('1', 'sale:3', '90000'), row('1', 'sale:4', '500', { silent: true }), row('2', 'sale:5', '700')];
    const none = heldWord(emptyState('5'), []);
    const [params, ...rest] = planHeldConfirms(rows, none, '1');
    expect(params.holds).toEqual([{ source: 'sale:3', amount: '90000' }]);
    expect(rest).toEqual([]);
    const signed = ev('1', 'held.confirm', ['project', '5'], heldConfirmConsentSpec.predicateFromParams({ at: 9, ...params }), 9);
    expect(planHeldConfirms(rows, heldWord(emptyState('5'), [signed]), '1')).toEqual([]);
  });
});
