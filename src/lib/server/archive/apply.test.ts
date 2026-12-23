import { describe, it, expect, beforeEach } from 'vitest';
import { applyObjectChange, type StandingRound } from './apply.js';
import type { ArchiveTarget } from './targets.js';

/**
 * Records every document the applier sends, and answers the reads it makes.
 *
 * `ties` controls the membership assessment: how many other things bind the
 * mission's owner to the rikma. Zero means archiving this object also ends
 * their membership.
 */
function fakeExec(ties = 0, projectMembers = ['1', '2']) {
  const sent: string[] = [];
  const exec = async (query: string) => {
    sent.push(query);
    if (query.includes('createFinnishedMission')) {
      return { data: { createFinnishedMission: { data: { id: '900' } } } };
    }
    if (query.includes('finnishedMission(id:')) {
      return { data: { finnishedMission: { data: { id: '77', attributes: { noofhours: 5 } } } } };
    }
    if (query.includes('otherMissions:')) {
      const meta = (n: number) => ({ meta: { pagination: { total: n } } });
      return {
        data: {
          otherMissions: meta(ties),
          otherResources: meta(0),
          finnishedMissions: meta(0),
          sales: meta(0),
          halukas: meta(0),
          openAsks: meta(0),
          openAskms: meta(0),
        },
      };
    }
    if (query.includes('project(id:')) {
      return {
        data: {
          project: {
            data: { id: '5', attributes: { user_1s: { data: projectMembers.map((id) => ({ id })) } } },
          },
        },
      };
    }
    return { data: {} };
  };
  return {
    exec,
    sent,
    /** All documents mentioning a token — the assertion surface. */
    matching: (token: string) => sent.filter((q) => q.includes(token)),
  };
}

function missionInProgress(over: Partial<ArchiveTarget> = {}): ArchiveTarget {
  return {
    kind: 'missionInProgress',
    id: '10',
    name: 'עיצוב לוגו',
    lifecycle: 'archiveProposed',
    archiveEffectiveFrom: null,
    dormancyDays: null,
    projectId: '5',
    projectRestime: 'sth',
    projectDormancyDays: null,
    memberIds: ['1', '2'],
    ownerId: '2',
    hoursAlready: 12,
    perhour: 50,
    baseRate: null,
    hoursAssigned: 20,
    finnishedMissionIds: [],
    finnishedMissionRows: [],
    hasActiveTimer: false,
    lastActivityAt: '2026-05-01T00:00:00.000Z',
    openMissionId: '33',
    missionId: '44',
    recurring: false,
    cycleEnd: null,
    openOfferIds: [],
    openCycleIds: [],
    openDecisionIds: [],
    origin: null,
    ...over,
  };
}

const archiveRound = (over: Partial<StandingRound> = {}): StandingRound => ({
  ordern: 1,
  mode: 'archive',
  hoursOutcome: 'waive',
  ...over,
});

describe('applyObjectChange — mode "keep"', () => {
  it('keeps the object and returns it to active, applying the negotiated terms', async () => {
    const { exec, matching } = fakeExec();
    const result = await applyObjectChange(exec, {
      target: missionInProgress(),
      round: { ordern: 2, mode: 'keep', hm: 8, price: 60, name: 'עיצוב לוגו מצומצם' },
    });

    expect(result.lifecycle).toBe('active');
    const [mutation] = matching('updateMesimabetahalich');
    expect(mutation).toContain('hoursassinged: 8');
    expect(mutation).toContain('perhour: 60');
    expect(mutation).toContain('lifecycle: active');
    // Nothing was settled — the mission is still alive and carrying its hours.
    expect(matching('createFinnishedMission')).toHaveLength(0);
  });
});

/**
 * A new hourly value splits the mission into two rate eras. The books are
 * closed on the old one before the new value is written, or nothing
 * downstream could tell which hours were worked at which price
 * (src/lib/timers/rate.ts).
 */
describe('applyObjectChange — a kept mission whose hourly value moved', () => {
  function execWithRunningTimer() {
    const sent: string[] = [];
    const exec = async (query: string) => {
      sent.push(query);
      if (query.includes('activeTimer { data { id attributes { rate')) {
        return {
          data: {
            mesimabetahalich: {
              data: {
                id: '10',
                attributes: {
                  name: 'עיצוב לוגו',
                  perhour: 50,
                  howmanyhoursalready: 4,
                  totalHoursSaved: 9,
                  users_permissions_user: { data: { id: '2' } },
                  mission: { data: { id: '44' } },
                  project: {
                    data: {
                      id: '5',
                      attributes: { restime: 'feh', user_1s: { data: [{ id: '1' }, { id: '2' }] } },
                    },
                  },
                  activeTimer: {
                    data: {
                      id: '700',
                      attributes: {
                        rate: 50,
                        isActive: true,
                        saved: false,
                        totalHours: 2,
                        timers: [{ start: '2026-08-20T10:00:00.000Z', stop: null }],
                      },
                    },
                  },
                  finnished_missions: { data: [] },
                },
              },
            },
          },
        };
      }
      if (query.includes('createFiniapruval')) {
        return { data: { createFiniapruval: { data: { id: '801' } } } };
      }
      if (query.includes('createTimer')) {
        return { data: { createTimer: { data: { id: '701' } } } };
      }
      return { data: {} };
    };
    return { exec, sent, matching: (token: string) => sent.filter((q) => q.includes(token)) };
  }

  const priceRound = (price: number): StandingRound => ({ ordern: 2, mode: 'keep', price });

  it('sends the hours worked so far to approval at the old value', async () => {
    const { exec, matching } = execWithRunningTimer();
    const result = await applyObjectChange(exec, {
      target: missionInProgress({ perhour: 50 }),
      round: priceRound(80),
    });

    expect(result.rateFlush?.flushed).toBe(true);
    expect(result.rateFlush?.rate).toBe(50);
    expect(matching('createFiniapruval')[0]).toContain('perhour: 50');
  });

  it('closes the old era before writing the new value, never after', async () => {
    const { exec, sent } = execWithRunningTimer();
    await applyObjectChange(exec, {
      target: missionInProgress({ perhour: 50 }),
      round: priceRound(80),
    });

    const closedAt = sent.findIndex((q) => q.includes('createFiniapruval'));
    const writtenAt = sent.findIndex((q) => q.includes('perhour: 80'));
    expect(closedAt).toBeGreaterThan(-1);
    expect(writtenAt).toBeGreaterThan(closedAt);
  });

  it('hands the running timer back at the new value', async () => {
    const { exec, matching } = execWithRunningTimer();
    await applyObjectChange(exec, {
      target: missionInProgress({ perhour: 50 }),
      round: priceRound(80),
    });
    expect(matching('createTimer')[0]).toContain('rate: 80');
  });

  it('leaves the timer alone when only the hours changed', async () => {
    const { exec, matching } = execWithRunningTimer();
    const result = await applyObjectChange(exec, {
      target: missionInProgress({ perhour: 50 }),
      round: { ordern: 2, mode: 'keep', hm: 30 },
    });
    expect(result.rateFlush).toBeUndefined();
    expect(matching('createFiniapruval')).toHaveLength(0);
    expect(matching('updateTimer')).toHaveLength(0);
  });

  it('leaves the timer alone when the value is restated unchanged', async () => {
    const { exec, matching } = execWithRunningTimer();
    await applyObjectChange(exec, {
      target: missionInProgress({ perhour: 50 }),
      round: priceRound(50),
    });
    expect(matching('createFiniapruval')).toHaveLength(0);
  });

  it('does not cut a resource — its cycles already carry their own price', async () => {
    const { exec, matching } = execWithRunningTimer();
    await applyObjectChange(exec, {
      target: { ...missionInProgress({ perhour: 50 }), kind: 'resourceInProgress' },
      round: priceRound(80),
    });
    expect(matching('createFiniapruval')).toHaveLength(0);
  });
});

describe('applyObjectChange — settling accrued hours', () => {
  it('credit turns the accrued hours into a FinnishedMission at the agreed rate', async () => {
    const { exec, matching } = fakeExec();
    const result = await applyObjectChange(exec, {
      target: missionInProgress(),
      round: archiveRound({ hoursOutcome: 'credit', hoursToCredit: 10 }),
      why: 'הפרויקט שינה כיוון',
    });

    const [created] = matching('createFinnishedMission');
    expect(created).toContain('noofhours: 10');
    expect(created).toContain('total: 500'); // 10 × 50
    expect(created).toContain('mesimabetahalich: "10"');
    expect(created).toContain('users_permissions_user: "2"');
    expect(result.hoursCredited).toBe(10);
    expect(result.finnishedMissionId).toBe('900');
    expect(result.lifecycle).toBe('archived');
  });

  it('credit defaults to the hours actually accrued when no amount is negotiated', async () => {
    const { exec, matching } = fakeExec();
    await applyObjectChange(exec, {
      target: missionInProgress(),
      round: archiveRound({ hoursOutcome: 'credit' }),
    });
    expect(matching('createFinnishedMission')[0]).toContain('noofhours: 12');
  });

  it('credit grows the mission’s existing FinnishedMission instead of duplicating it', async () => {
    const { exec, matching } = fakeExec();
    await applyObjectChange(exec, {
      target: missionInProgress({
        finnishedMissionIds: ['77'],
        finnishedMissionRows: [{ id: '77', noofhours: 5, perhour: 50 }],
      }),
      round: archiveRound({ hoursOutcome: 'credit', hoursToCredit: 3 }),
    });
    expect(matching('createFinnishedMission')).toHaveLength(0);
    const [grown] = matching('updateFinnishedMission');
    expect(grown).toContain('noofhours: 8'); // 5 already there + 3
    expect(grown).toContain('total: 400');
  });

  it('waive archives without crediting anything', async () => {
    const { exec, matching } = fakeExec();
    const result = await applyObjectChange(exec, {
      target: missionInProgress(),
      round: archiveRound({ hoursOutcome: 'waive' }),
    });
    expect(matching('createFinnishedMission')).toHaveLength(0);
    expect(result.hoursCredited).toBe(0);
    expect(result.lifecycle).toBe('archived');
  });

  it('transfer books the hours onto the receiving mission, never merging silently', async () => {
    const { exec, matching } = fakeExec();
    await applyObjectChange(exec, {
      target: missionInProgress({
        finnishedMissionIds: ['77'],
        finnishedMissionRows: [{ id: '77', noofhours: 5, perhour: 50 }],
      }),
      round: archiveRound({ hoursOutcome: 'transfer', hoursToCredit: 12, transferToId: '99' }),
    });
    const [created] = matching('createFinnishedMission');
    expect(created).toContain('mesimabetahalich: "99"');
    // The source mission's own row is left alone.
    expect(matching('updateFinnishedMission')).toHaveLength(0);
  });

  it('stops a running timer before the mission leaves', async () => {
    const { exec, matching } = fakeExec();
    await applyObjectChange(exec, {
      target: missionInProgress({ hasActiveTimer: true }),
      round: archiveRound(),
    });
    expect(matching('activeTimer: null')).toHaveLength(1);
  });

  it('settles a resource through its cycles, never as FinnishedMission hours', async () => {
    const { exec, matching } = fakeExec();
    const result = await applyObjectChange(exec, {
      target: missionInProgress({ kind: 'resourceInProgress', openCycleIds: ['70', '71'] }),
      round: archiveRound({ hoursOutcome: 'credit' }),
    });

    // credit keeps the delivery record standing — nothing is archived away.
    expect(matching('updateMaap')).toHaveLength(0);
    expect(matching('createFinnishedMission')).toHaveLength(0);
    // …but the engine stops, so no further cycle opens.
    expect(matching('status_mashab: closed')).toHaveLength(1);
    expect(result.lifecycle).toBe('archived');
  });

  it('waive archives the cycles that were opened but never delivered', async () => {
    const { exec, matching } = fakeExec();
    await applyObjectChange(exec, {
      target: missionInProgress({ kind: 'resourceInProgress', openCycleIds: ['70', '71'] }),
      round: archiveRound({ hoursOutcome: 'waive' }),
    });
    expect(matching('updateMaap')).toHaveLength(2);
    expect(matching('status_mashab: closed')).toHaveLength(1);
  });

  it('refuses to transfer a resource commitment — there is nowhere to move it', async () => {
    const { exec } = fakeExec();
    await expect(
      applyObjectChange(exec, {
        target: missionInProgress({ kind: 'resourceInProgress' }),
        round: archiveRound({ hoursOutcome: 'transfer', transferToId: '99' }),
      }),
    ).rejects.toThrow(/cannot be transferred/);
  });
});

describe('applyObjectChange — scope', () => {
  it('release ends the commitment and puts the need back in the open pool', async () => {
    const { exec, matching } = fakeExec();
    const result = await applyObjectChange(exec, {
      target: missionInProgress({ hoursAlready: 0 }),
      round: archiveRound(),
      scope: 'release',
    });

    expect(result.lifecycle).toBe('released');
    expect(result.reopenedOpenMissionId).toBe('33');
    const [reopened] = matching('updateOpenMission');
    expect(reopened).toContain('archived: false');
    expect(reopened).toContain('rishon: null');
  });

  it('archive removes the need and does not reopen anything', async () => {
    const { exec, matching } = fakeExec();
    const result = await applyObjectChange(exec, {
      target: missionInProgress({ hoursAlready: 0 }),
      round: archiveRound(),
      scope: 'archive',
    });
    expect(result.lifecycle).toBe('archived');
    expect(result.reopenedOpenMissionId).toBeUndefined();
    expect(matching('updateOpenMission')).toHaveLength(0);
  });

  it('closes the open offers that only existed because the need existed', async () => {
    const { exec, matching } = fakeExec();
    const result = await applyObjectChange(exec, {
      target: missionInProgress({ kind: 'openMission', openOfferIds: ['7', '8'], hoursAlready: 0 }),
      round: archiveRound(),
    });
    expect(result.closedOfferIds).toEqual(['7', '8']);
    expect(matching('updateAsk(')).toHaveLength(2);
  });
});

describe('applyObjectChange — recurring commitments', () => {
  it('endOfCycle schedules the archive instead of cutting mid-cycle', async () => {
    const { exec, matching } = fakeExec();
    const result = await applyObjectChange(exec, {
      target: missionInProgress({
        kind: 'resourceInProgress',
        recurring: true,
        cycleEnd: '2026-07-01T00:00:00.000Z',
      }),
      round: archiveRound({ hoursOutcome: 'endOfCycle' }),
    });

    expect(result.lifecycle).toBe('archiveProposed');
    expect(result.effectiveFrom).toBe('2026-07-01T00:00:00.000Z');
    const [scheduled] = matching('updateMashabetahalich');
    expect(scheduled).toContain('archiveEffectiveFrom');
    expect(scheduled).toContain('lifecycle: archiveProposed');
    // A date nothing acts on would read as archived while the object keeps
    // running — the flip has to be scheduled.
    const [clock] = matching('createTimegrama');
    expect(clock).toContain('whatami: "mashabetahalich"');
    expect(clock).toContain('2026-07-01');
  });

  it('refuses endOfCycle when no cycle boundary is known', async () => {
    const { exec } = fakeExec();
    await expect(
      applyObjectChange(exec, {
        target: missionInProgress({ kind: 'resourceInProgress', cycleEnd: null }),
        round: archiveRound({ hoursOutcome: 'endOfCycle' }),
      }),
    ).rejects.toThrow(/effectiveFrom/);
  });
});

describe('applyObjectChange — membership', () => {
  it('ends the membership when the archived mission was the member’s last tie', async () => {
    const { exec, matching } = fakeExec(0);
    const result = await applyObjectChange(exec, {
      target: missionInProgress({ hoursAlready: 0 }),
      round: archiveRound(),
    });

    expect(result.membershipEnded).toEqual({
      userId: '2',
      projectId: '5',
      remainingMembers: 1,
    });
    expect(matching('updateProject')[0]).toContain('user_1s: ["1"]');
  });

  it('a release ends it too — the tie is gone either way', async () => {
    const { exec } = fakeExec(0);
    const result = await applyObjectChange(exec, {
      target: missionInProgress({ hoursAlready: 0 }),
      round: archiveRound(),
      scope: 'release',
    });
    expect(result.membershipEnded?.userId).toBe('2');
  });

  it('keeps the membership when something else still binds them', async () => {
    const { exec, matching } = fakeExec(1);
    const result = await applyObjectChange(exec, {
      target: missionInProgress({ hoursAlready: 0 }),
      round: archiveRound(),
    });
    expect(result.membershipEnded).toBeUndefined();
    expect(matching('updateProject')).toHaveLength(0);
  });

  it('keeps the membership when hours accrued, whatever the settlement', async () => {
    const { exec, matching } = fakeExec(0);
    const result = await applyObjectChange(exec, {
      target: missionInProgress({ hoursAlready: 12 }),
      round: archiveRound({ hoursOutcome: 'waive' }),
    });
    expect(result.membershipEnded).toBeUndefined();
    expect(matching('updateProject')).toHaveLength(0);
  });

  it('re-checks at apply time rather than trusting the proposal', async () => {
    // Nothing bound them when the proposal opened; by maturation they had
    // taken on another mission — so they stay.
    const { exec } = fakeExec(1);
    const result = await applyObjectChange(exec, {
      target: missionInProgress({ hoursAlready: 0 }),
      round: archiveRound(),
    });
    expect(result.membershipEnded).toBeUndefined();
  });

  it('archives the object anyway when the membership check itself fails', async () => {
    const sent: string[] = [];
    const flaky = async (query: string) => {
      sent.push(query);
      if (query.includes('otherMissions:')) throw new Error('strapi down');
      return { data: {} };
    };
    const result = await applyObjectChange(flaky, {
      target: missionInProgress({ hoursAlready: 0 }),
      round: archiveRound(),
    });
    expect(result.lifecycle).toBe('archived');
    expect(result.membershipEnded).toBeUndefined();
  });

  it('does not touch membership for an object nobody personally carries', async () => {
    const { exec, matching } = fakeExec(0);
    await applyObjectChange(exec, {
      target: missionInProgress({ kind: 'openMission', hoursAlready: 0 }),
      round: archiveRound(),
    });
    expect(matching('updateProject')).toHaveLength(0);
  });
});

describe('applyObjectChange — idempotency', () => {
  it('does nothing to an object that is already archived', async () => {
    const { exec, sent } = fakeExec();
    const result = await applyObjectChange(exec, {
      target: missionInProgress({ lifecycle: 'archived' }),
      round: archiveRound({ hoursOutcome: 'credit', hoursToCredit: 12 }),
    });
    expect(sent).toHaveLength(0);
    expect(result.lifecycle).toBe('archived');
  });
});

describe('applyObjectChange — the other target types', () => {
  let sink: ReturnType<typeof fakeExec>;
  beforeEach(() => {
    sink = fakeExec();
  });

  it('archives a product without touching its sales history', async () => {
    const result = await applyObjectChange(sink.exec, {
      target: missionInProgress({ kind: 'matanot', hoursAlready: 0, openMissionId: null }),
      round: archiveRound(),
    });
    expect(result.lifecycle).toBe('archived');
    expect(sink.matching('updateMatanot')[0]).toContain('lifecycle: archived');
    expect(sink.matching('deleteMatanot')).toHaveLength(0);
  });

  it('applies a kept product’s new price to the product’s own field names', async () => {
    await applyObjectChange(sink.exec, {
      target: missionInProgress({ kind: 'matanot' }),
      round: { ordern: 2, mode: 'keep', price: 25, hm: 4 },
    });
    const [mutation] = sink.matching('updateMatanot');
    expect(mutation).toContain('price: 25');
    expect(mutation).toContain('quant: 4');
  });
});
