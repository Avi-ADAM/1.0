// T6 — genesis snapshot: pure layer + reducer merge semantics.
// The tests here are the acceptance criteria of HANDOFF_DISTRIBUTED_DB T6:
// export → signed parentless snapshot.commit → deterministic apply → members
// vote → maturity. Everything runs in memory (no IDB), like the rest of the
// consent suite.

import { describe, it, expect } from 'vitest';
import {
  GENESIS_UP_TO,
  buildGenesisState,
  buildGenesisPredicate,
  verifyGenesisPredicate,
  diffGenesisAgainstExport
} from './genesis';
import { project } from './projection';
import type { ConsentEvent } from './event';
import { canonicalBytesOfState } from './stateRoot';
import { isSnapshotMatured } from '$lib/space/compaction';
import type { SnapshotPredicate } from '$lib/space/compaction';

function ev(
  partial: Partial<ConsentEvent> & { id: string; action: string; parents?: string[] }
): ConsentEvent {
  return {
    v: 1,
    id: partial.id,
    actor: partial.actor ?? 'u1',
    device: partial.device ?? 'dev-1',
    action: partial.action as ConsentEvent['action'],
    subject: partial.subject ?? { type: 'project', id: 'p54' },
    predicate: partial.predicate,
    parents: partial.parents ?? [],
    ts: partial.ts ?? 0,
    nonce: partial.nonce ?? 'n',
    sig: partial.sig ?? 's'
  };
}

const EXPORT = [
  { id: 'u1', hervachti: 120.5 },
  { id: 'u2', hervachti: 0 },
  { id: 'u3', hervachti: null }
];

async function genesisEvent(id = 'g1', ts = 10): Promise<ConsentEvent> {
  const state = buildGenesisState('p54', EXPORT);
  const predicate = await buildGenesisPredicate(state);
  return ev({
    id,
    ts,
    action: 'snapshot.commit',
    subject: { type: 'project', id: 'p54' },
    predicate: predicate as unknown as Record<string, unknown>,
    parents: []
  });
}

describe('buildGenesisState — Strapi export → opening state', () => {
  it('imports members and converts hervachti shekels → bigint agorot', () => {
    const s = buildGenesisState('p54', EXPORT);
    expect([...s.members].sort()).toEqual(['u1', 'u2', 'u3']);
    expect(s.balances.get('u1')).toBe(12050n);
    expect(s.balances.get('u2')).toBe(0n);
    expect(s.balances.has('u3')).toBe(false); // null hervachti → no row
    expect(s.projectId).toBe('p54');
  });
});

describe('genesis predicate — integrity', () => {
  it('round-trips: build → verify ok, restored state matches', async () => {
    const state = buildGenesisState('p54', EXPORT);
    const predicate = await buildGenesisPredicate(state);
    expect(predicate.upTo).toBe(GENESIS_UP_TO);
    expect(predicate.heads).toEqual([]);
    const check = await verifyGenesisPredicate(predicate);
    expect(check.ok).toBe(true);
    if (check.ok) {
      expect(canonicalBytesOfState(check.state)).toEqual(canonicalBytesOfState(state));
    }
  });

  it('rejects a tampered inline state (root mismatch)', async () => {
    const predicate = await buildGenesisPredicate(buildGenesisState('p54', EXPORT));
    const tampered: SnapshotPredicate = {
      ...predicate,
      state: JSON.parse(JSON.stringify(
        (await buildGenesisPredicate(buildGenesisState('p54', [{ id: 'u1', hervachti: 999 }]))).state
      ))
    };
    const check = await verifyGenesisPredicate(tampered);
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.reason).toBe('inline_state_does_not_match_root');
  });

  it('rejects a non-genesis snapshot (covered heads present)', async () => {
    const predicate = await buildGenesisPredicate(buildGenesisState('p54', EXPORT));
    const check = await verifyGenesisPredicate({ ...predicate, upTo: 'ev-x', heads: ['ev-x'] });
    expect(check.ok).toBe(false);
  });
});

describe('snapshotCommit reducer — genesis apply + merge', () => {
  it('a lone genesis populates members, balances and the mark', async () => {
    const g = await genesisEvent();
    const s = project([g], 'p54');
    expect(s.members.size).toBe(3);
    expect(s.balances.get('u1')).toBe(12050n);
    expect(s.snapshots).toHaveLength(1);
    expect(s.snapshots[0].upTo).toBe(GENESIS_UP_TO);
  });

  it('genesis REPLACES balances for imported members (Strapi already includes pre-genesis effects)', async () => {
    // Two pre-genesis credits: one to an imported member (u1), one to a
    // chain-only member (u9, not in the Strapi export).
    const creditImported = ev({
      id: 'ap1', ts: 5, actor: 'u2', action: 'mission.approve',
      subject: { type: 'mission', id: 'm1' },
      predicate: { payee: 'u1', amount: { amount: '7777', code: 'ILS' } }
    });
    const creditChainOnly = ev({
      id: 'ap1b', ts: 6, actor: 'u2', action: 'mission.approve',
      subject: { type: 'mission', id: 'm1b' },
      predicate: { payee: 'u9', amount: { amount: '333', code: 'ILS' } }
    });
    const g = await genesisEvent('g1', 10);
    const s = project([creditImported, creditChainOnly, g], 'p54');
    // u1's pre-genesis credit is superseded by the imported opening balance…
    expect(s.balances.get('u1')).toBe(12050n);
    // …while the chain-only member u9 keeps both membership and balance (union).
    expect(s.members.has('u9')).toBe(true);
    expect(s.balances.get('u9')).toBe(333n);
  });

  it('post-genesis events apply ON TOP of the imported balance', async () => {
    const g = await genesisEvent('g1', 10);
    const credit = ev({
      id: 'ap2', ts: 20, actor: 'u2', action: 'mission.approve',
      subject: { type: 'mission', id: 'm2' },
      predicate: { payee: 'u1', amount: { amount: '1000', code: 'ILS' } },
      parents: ['g1']
    });
    const s = project([g, credit], 'p54');
    expect(s.balances.get('u1')).toBe(13050n);
  });

  it('is order-independent: both arrival orders converge to identical canonical bytes', async () => {
    const g = await genesisEvent('g1', 10);
    const join = ev({
      id: 'j1', ts: 3, actor: 'u7', action: 'project.join',
      subject: { type: 'project', id: 'p54' }
    });
    const credit = ev({
      id: 'ap3', ts: 20, actor: 'u2', action: 'mission.approve',
      subject: { type: 'mission', id: 'm3' },
      predicate: { payee: 'u2', amount: { amount: '500', code: 'ILS' } },
      parents: ['g1']
    });
    const a = project([g, join, credit], 'p54');
    const b = project([credit, join, g], 'p54');
    expect(canonicalBytesOfState(a)).toEqual(canonicalBytesOfState(b));
    expect(a.members.has('u7')).toBe(true); // union kept the signed join
  });

  it('only the FIRST genesis (topo order) applies; a second only records its mark', async () => {
    const g1 = await genesisEvent('g1', 10);
    // A rival genesis by a DIFFERENT actor (same-actor rivals collapse via
    // dedupeKey to latest-ts — also deterministic, but a different rule),
    // with different balances, later in (ts, id) order.
    const rivalState = buildGenesisState('p54', [{ id: 'u1', hervachti: 999 }]);
    const rivalPred = await buildGenesisPredicate(rivalState);
    const g2 = ev({
      id: 'g2', ts: 11, actor: 'u2', action: 'snapshot.commit',
      subject: { type: 'project', id: 'p54' },
      predicate: rivalPred as unknown as Record<string, unknown>,
      parents: []
    });
    const a = project([g1, g2], 'p54');
    const b = project([g2, g1], 'p54');
    expect(a.balances.get('u1')).toBe(12050n); // g1 won in both orders
    expect(canonicalBytesOfState(a)).toEqual(canonicalBytesOfState(b));
    expect(a.snapshots).toHaveLength(2); // both attestations recorded
  });
});

describe('genesis maturity — snapshot.vote unanimity over imported members', () => {
  async function withVotes(voters: string[]) {
    const g = await genesisEvent('g1', 10);
    const votes = voters.map((u, i) =>
      ev({
        id: `v-${u}`, ts: 20 + i, actor: u, action: 'snapshot.vote',
        subject: { type: 'snapshot', id: 'g1' },
        predicate: { what: true, order: 0 },
        parents: ['g1']
      })
    );
    return project([g, ...votes], 'p54');
  }

  it('matures when every imported member signed', async () => {
    const s = await withVotes(['u1', 'u2', 'u3']);
    expect(isSnapshotMatured(s, 'g1')).toBe(true);
  });

  it('does not mature on partial signatures', async () => {
    const s = await withVotes(['u1', 'u2']);
    expect(isSnapshotMatured(s, 'g1')).toBe(false);
  });
});

describe('genesisStatus — two genesis proposals (A4 pilot, 2026-12-11)', () => {
  // Members who propose before seeing each other's genesis leave two
  // parentless snapshots in one space. The panel must ask about the one the
  // rikma already agreed to, whatever arrives first.
  // Different proposers, as in the pilot: two commits by ONE actor on one
  // subject are deduped to the later one before anything is projected. The
  // exports differ too (a balance moved between the two proposals): two
  // geneses with the SAME root collapse into one mark in the reducer
  // (idempotency), which is the case this rule cannot see — see the log.
  async function pair() {
    const stateA = buildGenesisState('p54', [{ id: 'u1', hervachti: 100 }, ...EXPORT.slice(1)]);
    const gA = ev({
      id: 'gA', ts: 10, actor: 'u2', // earlier in topo order
      action: 'snapshot.commit',
      subject: { type: 'project', id: 'p54' },
      predicate: (await buildGenesisPredicate(stateA)) as unknown as Record<string, unknown>,
      parents: []
    });
    const gB = await genesisEvent('gB', 11);
    return { gA, gB };
  }

  async function twoGeneses(maturedId: 'gA' | 'gB') {
    const { gA, gB } = await pair();
    const votes = ['u1', 'u2', 'u3'].map((u, i) =>
      ev({
        id: `v-${u}`, ts: 20 + i, actor: u, action: 'snapshot.vote',
        subject: { type: 'snapshot', id: maturedId },
        predicate: { what: true, order: 0 },
        parents: [maturedId]
      })
    );
    return { all: [gA, gB, ...votes] };
  }

  it('shows the matured genesis even when an unsigned one is earlier', async () => {
    const { genesisStatus } = await import('$lib/space/genesis');
    const { all } = await twoGeneses('gB');
    expect(project(all, 'p54').snapshots.filter((x) => x.upTo === 'genesis')).toHaveLength(2);
    for (const order of [all, [...all].reverse()]) {
      const st = genesisStatus(project(order, 'p54'));
      expect(st?.eventId).toBe('gB');
      expect(st?.matured).toBe(true);
      expect(st?.approvals.sort()).toEqual(['u1', 'u2', 'u3']);
    }
  });

  it('with none matured, shows the first in topo order', async () => {
    const { genesisStatus } = await import('$lib/space/genesis');
    const { gA, gB } = await pair();
    expect(genesisStatus(project([gB, gA], 'p54'))?.eventId).toBe('gA');
  });

  it('silence closes it: a restime with nobody objecting is agreement', async () => {
    const { genesisStatus } = await import('$lib/space/genesis');
    const { gA } = await pair(); // ts 10, three members, nobody voted
    const p = project([gA], 'p54');
    const restimeMs = 1000;
    expect(genesisStatus(p)?.matured).toBe(false); // no clock known: signatures only
    expect(genesisStatus(p, { restimeMs, now: 1009 })?.matured).toBe(false);
    expect(genesisStatus(p, { restimeMs, now: 1010 })?.matured).toBe(true);
  });

  it('a standing objection holds the clock, and a later yes releases it', async () => {
    const { genesisStatus } = await import('$lib/space/genesis');
    const { gA } = await pair();
    const say = (id: string, ts: number, what: boolean) =>
      ev({
        id, ts, actor: 'u3', action: 'snapshot.vote',
        subject: { type: 'snapshot', id: 'gA' },
        predicate: { what, order: what ? 1 : 0 },
        parents: ['gA']
      });
    const late = { restimeMs: 1000, now: 1_000_000 };
    expect(genesisStatus(project([gA, say('n', 20, false)], 'p54'), late)?.matured).toBe(false);
    expect(genesisStatus(project([gA, say('n', 20, false), say('y', 30, true)], 'p54'), late)?.matured).toBe(true);
  });
});

describe('genesis with the same content proposed twice (rikma 43, 2026-12-11)', () => {
  // u1 and u2 each proposed the same export before seeing the other's: one
  // mark, two vote subjects. Each signed their own copy.
  async function sameRoot() {
    const gA = { ...(await genesisEvent('gA', 10)), actor: 'u2' };
    const gB = await genesisEvent('gB', 11); // actor u1, identical predicate
    const vote = (id: string, actor: string, subj: string, ts: number, what = true) =>
      ev({
        id, ts, actor, action: 'snapshot.vote',
        subject: { type: 'snapshot', id: subj },
        predicate: { what, order: 0 },
        parents: [subj]
      });
    return { gA, gB, vote };
  }

  it('folds the copy into one mark and remembers its id', async () => {
    const { gA, gB } = await sameRoot();
    for (const order of [[gA, gB], [gB, gA]]) {
      const marks = project(order, 'p54').snapshots.filter((s) => s.upTo === 'genesis');
      expect(marks).toHaveLength(1);
      expect(marks[0].eventId).toBe('gA');
      expect(marks[0].sameAs).toEqual(['gB']);
    }
  });

  it('counts a vote on either copy, and matures when all members agreed across them', async () => {
    const { genesisStatus } = await import('$lib/space/genesis');
    const { gA, gB, vote } = await sameRoot();
    const all = [gA, gB, vote('v1', 'u2', 'gA', 20), vote('v2', 'u1', 'gB', 21), vote('v3', 'u3', 'gB', 22)];
    for (const order of [all, [...all].reverse()]) {
      const st = genesisStatus(project(order, 'p54'));
      expect(st?.eventId).toBe('gA');
      expect(st?.approvals).toEqual(['u1', 'u2', 'u3']);
      expect(st?.matured).toBe(true);
    }
  });

  it('two of three is still not matured', async () => {
    const { genesisStatus } = await import('$lib/space/genesis');
    const { gA, gB, vote } = await sameRoot();
    const st = genesisStatus(project([gA, gB, vote('v1', 'u2', 'gA', 20), vote('v2', 'u1', 'gB', 21)], 'p54'));
    expect(st?.approvals).toEqual(['u1', 'u2']);
    expect(st?.matured).toBe(false);
  });

  it("a member's later withdrawal on one copy beats their older yes on the other", async () => {
    const { genesisStatus } = await import('$lib/space/genesis');
    const { gA, gB, vote } = await sameRoot();
    const st = genesisStatus(project([
      gA, gB,
      vote('v1', 'u1', 'gA', 20), vote('v2', 'u2', 'gA', 21), vote('v3', 'u3', 'gA', 22),
      vote('v4', 'u3', 'gB', 30, false)
    ], 'p54'));
    // gA on its own is unanimous — a copy that matured stays matured (the
    // per-subject rule, unchanged); the content count shows the withdrawal.
    expect(st?.matured).toBe(true);
    expect(st?.approvals).toEqual(['u1', 'u2']);
  });
});
