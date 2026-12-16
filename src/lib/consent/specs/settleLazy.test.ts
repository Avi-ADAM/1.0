// The chain's balances follow every split Strapi settles. The acceptance tests
// run the planned events through project() and compare with rikmaSplitBalances,
// the very number the shadow comparison uses.

import { describe, it, expect } from 'vitest';
import { project, emptyState } from '../projection';
import type { ConsentEvent } from '../event';
import { normalizeState, computeStateRoot } from '../stateRoot';
import { restoreState } from '../stateRestore';
import { rikmaSplitBalances } from '../rikmaBalances';
import { settledPhases, type DatedSplitRow } from '$lib/server/consent/rikmaBalancesExport';
import { planSettleSigns, CLOCK_SLACK_MS, MAX_DOUBTFUL } from './settleLazy';
import type { LazySignJob } from './splitLazy';

const HOUR = 3_600_000;
const GENESIS = 100 * HOUR;
const BEFORE = GENESIS - 50 * HOUR;
const AFTER = GENESIS + 5 * HOUR;

let n = 0;
function ev(p: Partial<ConsentEvent> & { action: string }): ConsentEvent {
  const id = `e${String(++n).padStart(4, '0')}`;
  return { v: 1, id, actor: 'A', device: 'd', subject: { type: 'project', id: 'p' }, parents: [], ts: 0, nonce: 'n', sig: 's', ...p } as ConsentEvent;
}

/** An opening state with the given balances, the way proposeGenesis signs it. */
async function genesis(balances: Record<string, bigint>): Promise<ConsentEvent> {
  const s = emptyState('p');
  for (const [m, b] of Object.entries(balances)) { s.members.add(m); s.balances.set(m, b); }
  return ev({
    action: 'snapshot.commit', ts: GENESIS,
    predicate: { upTo: 'genesis', heads: [], stateRoot: await computeStateRoot(s), state: normalizeState(s) as unknown }
  });
}

const sign = (jobs: LazySignJob[], actor: string, parent: ConsentEvent): ConsentEvent[] =>
  jobs.map((j, i) => ev({
    action: j.spec.action as ConsentEvent['action'], actor,
    subject: { type: 'tosplit', id: String(j.params.tosplitId) },
    predicate: j.spec.predicateFromParams!(j.params) as Record<string, unknown>,
    parents: [parent.id], ts: AFTER + HOUR + i
  }));

/** Split 33 of rikma 87: no plain entry, one transfer. */
const split = (over: Partial<DatedSplitRow> = {}): DatedSplitRow => ({
  id: '33', finished: true, createdAt: AFTER, updatedAt: AFTER,
  entries: [
    { member: 'A', amount: 537.1, mekabel: true },
    { member: 'B', amount: 377.9, noten: true },
    { member: 'C', amount: 10.005 }
  ],
  halukasConfirmed: [false],
  ...over
});

const balancesOf = (events: ConsentEvent[]) => Object.fromEntries(project(events, 'p').balances);
const strapi = (rows: DatedSplitRow[]) => Object.fromEntries(rikmaSplitBalances(rows));

describe('planSettleSigns', () => {
  it('follows a split through both phases, to the same number Strapi has', async () => {
    const g = await genesis({ A: 0n, B: 0n, C: 0n });
    const approved = [split()];
    const first = sign(planSettleSigns(settledPhases(approved), project([g], 'p'), 'p'), 'A', g);
    expect(first.map((e) => e.predicate?.order)).toEqual(['approved']);
    expect(balancesOf([g, ...first])).toMatchObject(strapi(approved));

    const received = [split({ halukasConfirmed: [true] })];
    const second = sign(planSettleSigns(settledPhases(received), project([g, ...first], 'p'), 'p'), 'B', g);
    expect(second.map((e) => e.predicate?.order)).toEqual(['received']);
    expect(balancesOf([g, ...first, ...second])).toEqual(strapi(received));
    expect(planSettleSigns(settledPhases(received), project([g, ...first, ...second], 'p'), 'p')).toEqual([]);
  });

  it('counts a phase once when two devices sign it at the same time, in any arrival order', async () => {
    const g = await genesis({ A: 0n, B: 0n, C: 0n });
    const rows = [split({ halukasConfirmed: [true] })];
    const jobs = planSettleSigns(settledPhases(rows), project([g], 'p'), 'p');
    const a = sign(jobs, 'A', g);
    const b = sign(jobs, 'B', g);
    expect(balancesOf([g, ...a, ...b])).toEqual(strapi(rows));
    expect(balancesOf([...b, ...a, g])).toEqual(strapi(rows));
  });

  it('needs no tosplit.create and no transfer: a scheduled run, a rikma of one', async () => {
    const g = await genesis({ A: 0n });
    const rows = [split({ id: '9', entries: [{ member: 'A', amount: 12.5 }], halukasConfirmed: [] })];
    const signed = sign(planSettleSigns(settledPhases(rows), project([g], 'p'), 'p'), 'A', g);
    expect(balancesOf([g, ...signed])).toEqual({ A: 1250n });
  });

  it('never signs a split the opening state already contains', async () => {
    const old = split({ createdAt: BEFORE, updatedAt: BEFORE, halukasConfirmed: [true] });
    const touchedLater = { ...old, updatedAt: AFTER };
    const g = await genesis(Object.fromEntries(rikmaSplitBalances([old])));
    expect(planSettleSigns(settledPhases([old]), project([g], 'p'), 'p')).toEqual([]);
    expect(planSettleSigns(settledPhases([touchedLater]), project([g], 'p'), 'p')).toEqual([]);
  });

  it('a transfer that waited across the opening state: only its receipt is missing', async () => {
    const open = split({ createdAt: BEFORE, updatedAt: BEFORE });
    const g = await genesis({ A: 0n, B: 0n, ...Object.fromEntries(rikmaSplitBalances([open])) });
    const rows = [{ ...open, halukasConfirmed: [true], updatedAt: AFTER }, split({ id: '34', halukasConfirmed: [true] })];
    const jobs = planSettleSigns(settledPhases(rows), project([g], 'p'), 'p');
    expect(jobs.map((j) => [j.params.tosplitId, j.params.phase])).toEqual([
      ['34', 'approved'], ['34', 'received'], ['33', 'received']
    ]);
    expect(balancesOf([g, ...sign(jobs, 'A', g)])).toEqual(strapi(rows));
  });

  it('does not guess: two equal doubtful splits, one of them missing', async () => {
    const one = { entries: [{ member: 'A', amount: 5 }], halukasConfirmed: [], createdAt: BEFORE, updatedAt: AFTER };
    const rows = [split({ id: '1', ...one }), split({ id: '2', ...one })];
    const g = await genesis({ A: 500n });
    expect(planSettleSigns(settledPhases(rows), project([g], 'p'), 'p')).toEqual([]);
    const many = Array.from({ length: MAX_DOUBTFUL + 1 }, (_, i) =>
      split({ id: String(i), ...one, entries: [{ member: 'A', amount: 2 ** i }] }));
    const g0 = await genesis({ A: 0n });
    expect(planSettleSigns(settledPhases(many), project([g0], 'p'), 'p')).toEqual([]);
  });

  it('a split created within the clock slack is doubtful, not certain', async () => {
    const near = split({ createdAt: GENESIS + CLOCK_SLACK_MS - 1, updatedAt: GENESIS + CLOCK_SLACK_MS });
    const included = await genesis({ A: 0n, B: 0n, C: rikmaSplitBalances([near]).get('C')! });
    expect(planSettleSigns(settledPhases([near]), project([included], 'p'), 'p')).toEqual([]);
    const missing = await genesis({ A: 0n, B: 0n, C: 0n });
    expect(planSettleSigns(settledPhases([near]), project([missing], 'p'), 'p')).toHaveLength(1);
  });

  it('someone who left does not block the others', async () => {
    const g = await genesis({ A: 0n, B: 0n, C: 0n });
    const rows = [
      split({ id: '1', createdAt: BEFORE, updatedAt: BEFORE, entries: [{ member: 'Z', amount: 70 }] }),
      split({ createdAt: BEFORE, updatedAt: AFTER })
    ];
    expect(planSettleSigns(settledPhases(rows), project([g], 'p'), 'p').map((j) => j.params.tosplitId)).toEqual(['33']);
  });

  it('signs nothing without an opening state', () => {
    expect(planSettleSigns(settledPhases([split()]), emptyState('p'), 'p')).toEqual([]);
  });
});

describe('tosplit.settle', () => {
  it('refuses a stranger, an unknown phase and a malformed amount, and a refused event leaves the phase open', async () => {
    const g = await genesis({ A: 0n });
    const settle = (over: object, actor = 'A', ts = AFTER) => ev({
      action: 'tosplit.settle', actor, ts, parents: [g.id], subject: { type: 'tosplit', id: '1' },
      predicate: { order: 'approved', entries: [{ member: 'A', amount: '5' }], ...over }
    });
    for (const bad of [
      settle({}, 'stranger'),
      settle({ order: 'other' }),
      settle({ entries: [] }),
      settle({ entries: [{ member: 'A', amount: '1.5' }] }),
      settle({ entries: [{ member: 'A', amount: 5 }] }),
      settle({ entries: [{ member: 'A', amount: '1' }, { member: 'A', amount: '1' }] })
    ]) expect(balancesOf([g, bad])).toEqual({ A: 0n });
    expect(balancesOf([g, settle({}, 'stranger'), settle({}, 'A', AFTER + 1)])).toEqual({ A: 5n });
  });

  it('survives compaction: a restored state still knows the phase was counted', async () => {
    const g = await genesis({ A: 0n, B: 0n, C: 0n });
    const rows = [split()];
    const state = project([g, ...sign(planSettleSigns(settledPhases(rows), project([g], 'p'), 'p'), 'A', g)], 'p');
    const back = restoreState(JSON.parse(JSON.stringify(normalizeState(state))));
    if (!back.ok) throw new Error(back.reason);
    expect(planSettleSigns(settledPhases(rows), back.state, 'p')).toEqual([]);
  });
});
