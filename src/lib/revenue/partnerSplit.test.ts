/**
 * A partner rikma's share in a split (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md K4): it is
 * paid exactly its share, by the ordinary matching, and the split still adds up
 * to the whole revenue.
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { memberShares, partnersIn } from './memberShares';
import { givesToMember, splitPreview } from './splitPreview';
import { matchTransfers, roundCents } from './matchTransfers';
import { planAutoSplit } from '$lib/haluka/autoSplit';

const user = (id: string, username = `u${id}`) => ({ id, attributes: { username } });
const by = (id: string) => ({ data: { id } });
const work = (id: string, total: number) => ({ attributes: { total, users_permissions_user: by(id) } });
const partnerResource = (pid: string, total: number, projectName = `rikma ${pid}`) => ({
  attributes: {
    total,
    users_permissions_user: { data: null },
    owner_project: { data: { id: pid, attributes: { projectName } } }
  }
});
const sale = (holder: string, amount: number) => ({
  attributes: { in: amount, splited: false, users_permissions_user: by(holder) }
});
const toRikma = (rows: ReturnType<typeof splitPreview>['rows'], pid: string) =>
  roundCents(rows.flatMap((r) => r.le).filter((l) => l.toProject === pid).reduce((s, l) => s + l.amount, 0));

const users = [user('1'), user('2')];
const closesAt = new Date('2026-12-01T06:00:00Z');

describe('partnersIn', () => {
  it('lists each owning rikma once, and keeps the name whichever row carried it', () => {
    const nameless = { attributes: { total: 5, owner_project: { data: { id: 77 } } } };
    expect(partnersIn([work('1', 5), nameless, partnerResource('77', 10, 'Site'), partnerResource('78', 1, 'Land')])).toEqual([
      { id: '77', attributes: { projectName: 'Site' } },
      { id: '78', attributes: { projectName: 'Land' } }
    ]);
    expect(partnersIn(null)).toEqual([]);
  });
});

describe('a split with a partner rikma', () => {
  it('pays the partner its share and the members theirs — the whole revenue', () => {
    const { rows, partners, revach } = splitPreview({
      users,
      fmiData: [work('1', 400), work('2', 200)],
      rikmashes: [partnerResource('77', 400, 'Site')],
      sales: [sale('1', 1000)]
    });
    expect(partners).toEqual([{ pid: '77', projectName: 'Site', p: 40, x: 400, cover: 400 }]);
    expect(rows.map((r) => r.x)).toEqual([400, 200]);
    expect(rows[0].le).toEqual([
      { toId: 'rikma:77', toName: 'Site', toProject: '77', amount: 400 },
      { toId: '2', toName: 'u2', amount: 200 }
    ]);
    expect(rows.reduce((s, r) => s + r.x, 0) + partners[0].x).toBe(revach);
  });

  it('goes on paying a rikma whose stake ended: the value it left is what is paid', () => {
    // Nothing here knows about the stake — only the resource it brought remains.
    const plan = planAutoSplit({
      users,
      fmiData: [work('1', 600)],
      rikmashes: [partnerResource('77', 200)],
      sales: [{ id: '9', attributes: { in: 100, users_permissions_user: by('1') } }],
      closesAt
    });
    expect(plan.transfers).toEqual([{ from: '1', to: null, toProject: '77', amount: 25 }]);
  });

  it('a host with one member still owes the partner its share', () => {
    const plan = planAutoSplit({
      users: [user('1')],
      fmiData: [work('1', 700)],
      rikmashes: [partnerResource('77', 300)],
      sales: [{ id: '9', attributes: { in: 999.99, users_permissions_user: by('1') } }],
      closesAt
    });
    expect(plan.transfers).toEqual([{ from: '1', to: null, toProject: '77', amount: 300 }]);
    // Pays only a rikma: waits for no member, so the earnings land at approval.
    expect(plan.hervachti).toEqual([
      { users_permissions_user: 1, amount: 699.99, mekabel: false, noten: false, nirsham: false }
    ]);
  });

  it('a giver who pays a member too still waits for the member', () => {
    const { rows } = splitPreview({
      users,
      fmiData: [work('1', 400), work('2', 200)],
      rikmashes: [partnerResource('77', 400)],
      sales: [sale('1', 1000)]
    });
    expect(givesToMember(rows[0])).toBe(true);
    expect(givesToMember(rows[1])).toBe(false);
    // A surplus nobody is there to receive reads as it did before partners.
    expect(givesToMember({ noten: 5, le: [] })).toBe(true);
  });

  it('a partner id equal to a member id never swallows a leg', () => {
    const { rows } = splitPreview({
      users,
      rikmashes: [partnerResource('1', 100)],
      sales: [sale('1', 50)]
    });
    expect(rows[0].le).toEqual([{ toId: 'rikma:1', toName: 'rikma 1', toProject: '1', amount: 50 }]);
  });

  it('a former member\'s value stays with nobody, and takes nothing from the partner', () => {
    const { partners, rows } = splitPreview({
      users: [user('1')],
      fmiData: [work('1', 500), work('9', 250)],
      rikmashes: [partnerResource('77', 250)],
      sales: [sale('1', 1000)]
    });
    expect(partners[0].x).toBe(250);
    expect(toRikma(rows, '77')).toBe(250);
  });

  it('a member whose whole surplus is one cent hands that cent on', () => {
    // fast-check seed -694780246: the partner was paid 2048 of its 2048.01.
    const { rows, partners } = splitPreview({
      users,
      fmiData: [work('1', 0.01), work('2', 0.01)],
      rikmashes: [partnerResource('100', 1536.01)],
      sales: [sale('1', 2048.01), sale('2', 0.02)]
    });
    expect(partners[0].x).toBe(2048.01);
    expect(rows.map((r) => r.le.map((l) => l.amount))).toEqual([[2048], [0.01]]);
    expect(toRikma(rows, '100')).toBe(2048.01);
  });

  it('property: legs to a partner are whole cents and add up to exactly its share', () => {
    const amount = fc.integer({ min: 1, max: 5_000_000 }).map((n) => n / 100);
    fc.assert(
      fc.property(
        fc.array(fc.record({ value: amount, holds: amount }), { minLength: 1, maxLength: 7 }),
        fc.array(amount, { minLength: 1, maxLength: 3 }),
        (members, stakes) => {
          const us = members.map((_, i) => user(String(i + 1)));
          const { rows, partners, revach } = splitPreview({
            users: us,
            fmiData: members.map((m, i) => work(String(i + 1), m.value)),
            rikmashes: stakes.map((v, i) => partnerResource(String(100 + i), v)),
            sales: members.map((m, i) => sale(String(i + 1), m.holds))
          });
          for (const p of partners) {
            expect(toRikma(rows, p.pid)).toBe(roundCents(p.x));
            for (const l of rows.flatMap((r) => r.le).filter((l) => l.toProject === p.pid)) {
              expect(l.amount).toBe(roundCents(l.amount));
            }
          }
          // And nobody is left a cent over or short: what they held, less what
          // they hand on, plus what they receive, is their share.
          for (const r of rows) {
            const out = r.le.reduce((s, l) => s + l.amount, 0);
            const got = rows.flatMap((o) => o.le).filter((l) => l.toProject == null && l.toId === r.uid).reduce((s, l) => s + l.amount, 0);
            expect(Math.abs(r.ihave - out + got - r.x)).toBeLessThan(0.001);
          }
          const shares = rows.reduce((s, r) => s + r.x, 0) + partners.reduce((s, p) => s + p.x, 0);
          expect(Math.abs(shares - revach)).toBeLessThan(1e-6 * Math.max(1, revach));
        }
      )
    );
  });
});

describe('memberShares with the partners read off the resources', () => {
  it('members and partners make a hundred percent', () => {
    const rikmashes = [partnerResource('77', 300), partnerResource('77', 100), partnerResource('78', 200)];
    const r = memberShares({ users, fmiData: [work('1', 400)], rikmashes, partners: partnersIn(rikmashes) });
    expect(r.partnerRows.map((p) => [p.pid, p.total, p.p])).toEqual([
      ['77', 400, 40],
      ['78', 200, 20]
    ]);
    expect(r.others).toBe(0);
  });
});

describe('matchTransfers', () => {
  it('writes only what the givers could cover', () => {
    const legs = matchTransfers([{ of: 'a', id: '1', give: 10.004 }], [{ of: 'R', id: '9', need: 50, outside: true }]);
    expect(legs).toEqual([{ from: 'a', to: 'R', amount: 10 }]);
  });

  it('many one-cent givers are all heard, and less than half a cent is nobody', () => {
    const cents = Array.from({ length: 7 }, (_, i) => ({ of: i, id: i, give: 0.03 - 0.02 }));
    const legs = matchTransfers([...cents, { of: 9, id: 9, give: 0.004 }], [{ of: 'R', id: 'R', need: 0.07, outside: true }]);
    expect(legs.map((l) => l.amount)).toEqual(Array(7).fill(0.01));
  });

  it('fractions of a cent never make a leg negative', () => {
    const givers = Array.from({ length: 10 }, (_, i) => ({ of: i, id: i, give: 0.006 }));
    const legs = matchTransfers(givers, [{ of: 'R', id: 'R', need: 0.06, outside: true }]);
    expect(legs.every((l) => l.amount > 0)).toBe(true);
    expect(roundCents(legs.reduce((s, l) => s + l.amount, 0))).toBe(0.06);
  });
});
