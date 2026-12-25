import { describe, expect, it } from 'vitest';
import { deferAgreedSplit, readPlan, reconcileSchedule, runPlannedSplit, seedSiteShareForSplit, shouldDefer, type Run } from './splitSchedule';

type Call = { qid: string; vars: any };

/** A fake Strapi: answers reads from `reads`, records every call, numbers created rows. */
function fake(reads: Record<string, any | ((vars: any) => any)>) {
  const calls: Call[] = [];
  let next = 500;
  const run: Run = async (qid, vars) => {
    calls.push({ qid, vars });
    const r = reads[qid];
    if (typeof r === 'function') return r(vars);
    if (r !== undefined) return r;
    if (qid === 'splitCoverRead') return { data: { project: { data: { id: vars.pid, attributes: { coverOpening: null, tosplits: { data: [] } } } } } };
    if (qid === '69createHaluka') return { data: { createHaluka: { data: { id: String(next++) } } } };
    if (qid === '70.5createTosplit') return { data: { createTosplit: { data: { id: String(next++) } } } };
    if (qid === '79approveTosplit') return { data: { updateTosplit: { data: { id: vars.tosplitId, attributes: { sales: { data: [] } } } } } };
    if (qid === '167getUserHervachti') return { data: { usersPermissionsUser: { data: { attributes: { hervachti: 0 } } } } };
    return { data: {} };
  };
  const strapi = { execute: (qid: string, vars: any) => run(qid, vars) };
  const of = (qid: string) => calls.filter((c) => c.qid === qid);
  return { run, strapi, calls, of };
}

const planRow = (over: Record<string, any> = {}) => ({
  data: {
    tosplit: {
      data: {
        id: '40',
        attributes: {
          finished: false,
          trigger: 'scheduled',
          closesAt: '2026-12-01T06:00:00.000Z',
          planState: 'waiting',
          project: { data: { id: '7' } },
          vots: [],
          halukas: { data: [] },
          sales: { data: [] },
          timegrama: { data: { id: '900' } },
          ...over
        }
      }
    }
  }
});

const by = (id: string) => ({ data: { id } });
const financials = (sales: any[], splitRule: any = { freq: 'monthly', day: 1 }) => ({
  data: {
    project: {
      data: {
        id: '7',
        attributes: {
          restime: 'feh',
          splitRule,
          user_1s: { data: [{ id: '1', attributes: { username: 'noa' } }, { id: '2', attributes: { username: 'yossi' } }] },
          finnished_missions: { data: [{ attributes: { total: 500, users_permissions_user: by('1') } }, { attributes: { total: 500, users_permissions_user: by('2') } }] },
          rikmashes: { data: [] },
          stipend_payments: { data: [] },
          sales: { data: sales }
        }
      }
    }
  }
});

const NOW = new Date('2026-12-01T06:00:30.000Z');

describe('readPlan / shouldDefer', () => {
  it('reads a plan, and reads nothing when 1.0b refuses the fields', async () => {
    const ok = fake({ splitPlanRead: planRow() });
    expect((await readPlan(ok.run, '40'))?.planState).toBe('waiting');

    const refused = fake({ splitPlanRead: () => Promise.reject(new Error('Cannot query field "planState"')) });
    expect(await readPlan(refused.run, '40')).toBeNull();
  });

  it('defers only an ordinary proposal whose amounts close later', async () => {
    const f = fake({ splitPlanRead: planRow({ planState: null, trigger: null, closesAt: '2026-12-08T23:59:00Z' }) });
    const plan = await readPlan(f.run, '40');
    expect(shouldDefer(plan, NOW)).toBe(true);
    expect(shouldDefer(plan, new Date('2026-12-09T00:00:00Z'))).toBe(false);
    expect(shouldDefer(null, NOW)).toBe(false);
  });

  it('a deferred split keeps its signatures, drops the unapproved transfers and moves its clock', async () => {
    const f = fake({ splitPlanRead: planRow({ planState: null, trigger: null, closesAt: '2026-12-08T23:59:00Z' }) });
    const plan = await readPlan(f.run, '40');
    if (!shouldDefer(plan, NOW)) throw new Error('expected a deferral');
    const vots = [{ what: true, users_permissions_user: '1' }, { what: true, users_permissions_user: '2' }];
    await deferAgreedSplit(f.run, plan, vots);
    expect(f.of('splitPlanUpdate')[0].vars.data).toEqual({ vots, planState: 'waiting', trigger: 'agreedDate', halukas: [] });
    expect(f.of('35updateTimeGrama')[0].vars).toEqual({ id: '900', done: true });
    expect(f.of('32createTimeGrama')[0].vars).toEqual({ whatami: 'tosplit', tosplit: '40', date: '2026-12-08T23:59:00.000Z' });
  });
});

describe('runPlannedSplit', () => {
  it('computes the split from the numbers of the day, settles it, and opens the next run', async () => {
    const f = fake({
      splitPlanRead: planRow(),
      splitRunFinancials: financials([
        { id: '11', attributes: { in: 1000, users_permissions_user: by('1') } },
        // After the closing instant — not in this split.
        { id: '12', attributes: { in: 400, date: '2026-12-02T00:00:00Z', users_permissions_user: by('1') } }
      ]),
      splitWaitingOfProject: { data: { tosplits: { data: [] } } }
    });
    const out = await runPlannedSplit(f.run, f.strapi, '40', NOW);

    expect(out.outcome).toBe('ran');
    // 50/50 of 1000, all held by noa → one transfer of 500 to yossi.
    expect(f.of('69createHaluka').map((c) => [c.vars.data.usersend, c.vars.data.userrecive, c.vars.data.amount])).toEqual([
      ['1', '2', 500]
    ]);
    const fill = f.of('splitPlanUpdate')[0].vars.data;
    expect(fill.planState).toBe('ran');
    expect(fill.sales).toEqual(['11']);
    expect(f.of('71updateSaleSplited').map((c) => c.vars.id)).toEqual(['11']);
    // Settled through the same path a signature takes — with no signatures.
    expect(f.of('79approveTosplit')[0].vars).toEqual({ tosplitId: '40', vots: [] });
    expect(f.of('81updateHaluka').map((c) => c.vars.halukaId)).toEqual(['500']);
    // The next monthly run, from now.
    const created = f.of('70.5createTosplit')[0].vars.data;
    expect(created).toMatchObject({ project: '7', trigger: 'scheduled', planState: 'waiting', closesAt: '2027-01-01T06:00:00.000Z' });
    expect(f.of('32createTimeGrama')[0].vars).toMatchObject({ whatami: 'tosplit', date: '2027-01-01T06:00:00.000Z' });
  });

  it('pays a partner rikma its exact share, to the rikma and to nobody in it', async () => {
    const fin = financials([{ id: '11', attributes: { in: 1000, users_permissions_user: by('1') } }]);
    // The stake that brought it may have ended; the resource it left in the ledger is what counts.
    (fin.data.project.data.attributes.rikmashes as any) = {
      data: [{ attributes: { total: 1000, users_permissions_user: { data: null }, owner_project: { data: { id: '77', attributes: { projectName: 'Site' } } } } }]
    };
    const f = fake({ splitPlanRead: planRow(), splitRunFinancials: fin, splitWaitingOfProject: { data: { tosplits: { data: [] } } } });
    expect((await runPlannedSplit(f.run, f.strapi, '40', NOW)).outcome).toBe('ran');

    const rows = f.of('69createHaluka').map((c) => c.vars.data);
    const toRikma = rows.filter((r) => r.recive_project);
    expect(toRikma).toHaveLength(1);
    expect(toRikma[0]).toMatchObject({ project: '7', usersend: '1', recive_project: '77', amount: 500 });
    expect(toRikma[0]).not.toHaveProperty('userrecive');
    expect(rows.filter((r) => !r.recive_project).map((r) => [r.usersend, r.userrecive, r.amount])).toEqual([['1', '2', 250]]);
    // 250 stays with noa, 250 goes to yossi, 500 to the rikma: the whole 1000.
    const kept = f.of('splitPlanUpdate')[0].vars.data.hervachti.find((h: any) => h.users_permissions_user === 1).amount;
    expect(kept + rows.reduce((s, r) => s + r.amount, 0)).toBe(1000);
  });

  it('a rikma whose whole value is a partner’s still splits: the money goes there, not into an empty run', async () => {
    const fin = financials([{ id: '11', attributes: { in: 1000, users_permissions_user: by('1') } }]);
    const a = fin.data.project.data.attributes as any;
    a.finnished_missions = { data: [] };
    a.rikmashes = { data: [{ attributes: { total: 10, users_permissions_user: { data: null }, owner_project: { data: { id: '77' } } } }] };
    const f = fake({ splitPlanRead: planRow(), splitRunFinancials: fin, splitWaitingOfProject: { data: { tosplits: { data: [] } } } });
    expect((await runPlannedSplit(f.run, f.strapi, '40', NOW)).outcome).toBe('ran');
    expect(f.of('69createHaluka').map((c) => [c.vars.data.recive_project, c.vars.data.amount])).toEqual([['77', 1000]]);
  });

  it('closes an empty run without transfers and still opens the next one', async () => {
    const f = fake({
      splitPlanRead: planRow(),
      splitRunFinancials: financials([]),
      splitWaitingOfProject: { data: { tosplits: { data: [] } } }
    });
    const out = await runPlannedSplit(f.run, f.strapi, '40', NOW);
    expect(out.outcome).toBe('empty');
    expect(f.of('69createHaluka')).toHaveLength(0);
    expect(f.of('79approveTosplit')).toHaveLength(0);
    expect(f.of('splitPlanUpdate')[0].vars.data).toMatchObject({ planState: 'empty', finished: true });
    expect(f.of('70.5createTosplit')).toHaveLength(1);
  });

  it('never runs before its instant, nor a row that is not waiting', async () => {
    const early = fake({ splitPlanRead: planRow() });
    expect((await runPlannedSplit(early.run, early.strapi, '40', new Date('2026-12-01T05:00:00Z'))).outcome).toBe('notYet');
    expect(early.of('splitRunFinancials')).toHaveLength(0);

    const done = fake({ splitPlanRead: planRow({ planState: 'ran', finished: true }) });
    expect((await runPlannedSplit(done.run, done.strapi, '40', NOW)).outcome).toBe('skipped');
  });

  it('a scheduled row whose rule went back to "when proposed" is cancelled, not run', async () => {
    const f = fake({ splitPlanRead: planRow(), splitRunFinancials: financials([{ id: '11', attributes: { in: 10, users_permissions_user: by('1') } }], null) });
    expect((await runPlannedSplit(f.run, f.strapi, '40', NOW)).outcome).toBe('cancelled');
    expect(f.of('69createHaluka')).toHaveLength(0);
  });

  it('an agreed-date run keeps the signatures it got and opens no next run', async () => {
    const vots = [{ what: true, users_permissions_user: { data: { id: '2' } } }];
    const f = fake({
      splitPlanRead: planRow({ trigger: 'agreedDate', vots }),
      splitRunFinancials: financials([{ id: '11', attributes: { in: 1000, users_permissions_user: by('1') } }], null)
    });
    expect((await runPlannedSplit(f.run, f.strapi, '40', NOW)).outcome).toBe('ran');
    expect(f.of('79approveTosplit')[0].vars.vots).toEqual([{ what: true, users_permissions_user: '2' }]);
    expect(f.of('70.5createTosplit')).toHaveLength(0);
  });
});

describe('seedSiteShareForSplit — each partner’s own giving to 1💗1', () => {
  const platform = { data: { projects: { data: [{ id: '99' }] } } };
  const none = { data: { siteShareContributions: { data: [] } } };

  it('an automatic run asks every partner with a share, suggesting 1% of it', async () => {
    const f = fake({
      splitPlanRead: planRow(),
      splitRunFinancials: financials([{ id: '11', attributes: { in: 1000, users_permissions_user: by('1') } }]),
      splitWaitingOfProject: { data: { tosplits: { data: [] } } },
      '205getPlatformProject': platform,
      '209getSiteShareContributionByUserTosplit': none
    });
    await runPlannedSplit(f.run, f.strapi, '40', NOW);
    const rows = f.of('207createSiteShareContribution').map((c) => c.vars.data);
    expect(rows.map((r) => [r.users_permissions_user, r.basisAmount, r.proposedAmount, r.des_status, r.recive_project])).toEqual([
      ['1', 500, 5, 'pending', '99'],
      ['2', 500, 5, 'pending', '99']
    ]);
    // A suggestion, not a deduction: the split's own transfer is the whole 500.
    expect(f.of('69createHaluka').map((c) => c.vars.data.amount)).toEqual([500]);
  });

  it('brings a pending row up to the amounts it ran on, and never touches a decision already made', async () => {
    const f = fake({
      '205getPlatformProject': platform,
      '209getSiteShareContributionByUserTosplit': (v: any) => ({
        data: {
          siteShareContributions: {
            data: [{ id: v.user === '1' ? '70' : '71', attributes: { des_status: v.user === '1' ? 'pending' : 'decided' } }]
          }
        }
      })
    });
    const n = await seedSiteShareForSplit(f.run, {
      tosplitId: '40',
      projectId: '7',
      hervachti: [
        { users_permissions_user: 1, amount: 800 },
        { users_permissions_user: 2, amount: 200 }
      ]
    });
    expect(n).toBe(1);
    expect(f.of('208updateSiteShareContribution').map((c) => c.vars)).toEqual([
      { id: '70', data: { basisAmount: 800, proposedAmount: 8 } }
    ]);
    expect(f.of('207createSiteShareContribution')).toHaveLength(0);
  });

  it('asks nobody on the platform’s own split', async () => {
    const f = fake({ '205getPlatformProject': platform });
    expect(await seedSiteShareForSplit(f.run, { tosplitId: '40', projectId: '99', hervachti: [{ users_permissions_user: 1, amount: 800 }] })).toBe(0);
    expect(f.of('209getSiteShareContributionByUserTosplit')).toHaveLength(0);
  });
});

describe('reconcileSchedule', () => {
  const waiting = (rows: any[]) => ({ data: { tosplits: { data: rows } } });

  it('cancels every scheduled run when the rule goes back to "when proposed", and leaves agreed dates alone', async () => {
    const f = fake({
      splitWaitingOfProject: waiting([
        { id: '40', attributes: { trigger: 'scheduled', closesAt: '2026-12-01T06:00:00Z', timegrama: { data: { id: '900' } } } },
        { id: '41', attributes: { trigger: 'agreedDate', closesAt: '2026-12-05T06:00:00Z', timegrama: { data: { id: '901' } } } }
      ])
    });
    expect(await reconcileSchedule(f.run, '7', { freq: 'onPropose' }, NOW)).toBeNull();
    expect(f.of('splitPlanUpdate').map((c) => [c.vars.id, c.vars.data.planState])).toEqual([['40', 'cancelled']]);
    expect(f.of('35updateTimeGrama')[0].vars).toEqual({ id: '900', done: true });
  });

  it('moves the waiting run and its clock to the new rule’s next date', async () => {
    const f = fake({
      splitWaitingOfProject: waiting([
        { id: '40', attributes: { trigger: 'scheduled', closesAt: '2026-12-01T06:00:00Z', timegrama: { data: { id: '900' } } } }
      ])
    });
    const next = await reconcileSchedule(f.run, '7', { freq: 'weekly', weekday: 0 }, new Date('2026-11-25T10:00:00Z'));
    expect(next?.toISOString()).toBe('2026-11-29T06:00:00.000Z');
    expect(f.of('splitPlanUpdate')[0].vars).toEqual({ id: '40', data: { closesAt: '2026-11-29T06:00:00.000Z' } });
    expect(f.of('35updateTimeGrama')[0].vars).toEqual({ id: '900', date: '2026-11-29T06:00:00.000Z', done: false });
    expect(f.of('70.5createTosplit')).toHaveLength(0);
  });
});
