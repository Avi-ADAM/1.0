import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parse, valueFromASTUntyped, type FieldNode, type OperationDefinitionNode } from 'graphql';

vi.mock('$lib/server/deal/partsReceived.js', () => ({ settlePartsFromSplit: vi.fn(async () => []) }));
const fx = vi.hoisted(() => ({ table: null as any }));
vi.mock('$lib/server/fx/index.js', () => ({ serverRates: vi.fn(async () => fx.table) }));

import { settlePartsFromSplit } from '$lib/server/deal/partsReceived.js';
import { parseStakeIncomeNote } from '$lib/stake/income';
import { applyTosplitApproval } from '$lib/server/haluka/applyTosplitApproval';
import { transact } from '$lib/server/money/transfer';
import { transferActConfig, getTransferConfig } from './transferAct';
import { confirmStakeIncomeConfig, createStakeTransferConfig, getStakeIncomeConfig, holdStakeTransferConfig } from './stakeShare';

/**
 * PLAN_RIKMA_AS_PARTNER §1.3 end to end on the server, against a Strapi small enough to read:
 * rikma 5 (members 1, 2) splits its profit; rikma 77 (members 1, 8, 9) holds a share in it.
 * Member 1 is in both. The fake parses every query, so a malformed one fails here.
 */
type Row = Record<string, any>;

function world(halukas: Record<string, Row> = {}) {
  const db = {
    projects: {
      '5': { projectName: 'Host', restime: 'feh', currencyCode: 'ILS', user_1s: ['1', '2'] },
      '77': { projectName: 'Site', restime: 'feh', currencyCode: null as string | null, user_1s: ['1', '8', '9'] }
    } as Record<string, Row>,
    users: { '1': { username: 'noa' }, '2': { username: 'yossi' }, '8': { username: 'dana' }, '9': { username: 'gil' } } as Record<string, Row>,
    halukas: Object.fromEntries(
      Object.entries(halukas).map(([id, h]) => [id, { project: '5', tosplit: '30', ushar: false, createdAt: '2026-12-01T00:00:00Z', ...h }])
    ) as Record<string, Row>,
    rikmashes: [{ project: '5', owner_project: '77' }],
    sales: {} as Record<string, Row>,
    timegramas: {} as Record<string, Row>,
    hervachti: [] as Row[],
    balances: {} as Record<string, number>
  };
  let next = 900;
  const rel = (id: any, attributes?: Row) => ({ data: id == null ? null : { id: String(id), attributes } });
  const clockOf = (id: string) => Object.entries(db.timegramas).find(([, t]) => t.haluka === id);
  const halukaEntity = (id: string) => {
    const h = db.halukas[id];
    if (!h) return null;
    const p = db.projects[h.project];
    const rp = h.recive_project ? db.projects[h.recive_project] : null;
    const tg = clockOf(id);
    return {
      id,
      attributes: {
        ...h,
        usersend: rel(h.usersend),
        userrecive: rel(h.userrecive),
        recive_project: rel(h.recive_project, rp ?? undefined),
        matbea: rel(h.matbea),
        tosplit: rel(h.tosplit, { halukas: { data: siblings(h.tosplit) }, hervachti: db.hervachti }),
        timegrama: tg ? rel(tg[0], { done: tg[1].done }) : rel(null),
        project: rel(h.project, p)
      }
    };
  };
  const siblings = (tosplit: string) =>
    Object.entries(db.halukas)
      .filter(([, x]) => x.tosplit === tosplit)
      .map(([id, x]) => ({ id, attributes: { confirmed: x.confirmed, isSiteShare: x.isSiteShare, recive_project: rel(x.recive_project) } }));

  /** Just enough of Strapi's filters: eq / in / null / notNull, and / or, one relation deep or two. */
  const matches = (row: Row, f: Row): boolean =>
    Object.entries(f).every(([k, v]) => {
      if (k === 'and') return (v as Row[]).every((x) => matches(row, x));
      if (k === 'or') return (v as Row[]).some((x) => matches(row, x));
      const val = row[k];
      if (k === 'recive_project' && v.user_1s) return val != null && db.projects[val].user_1s.includes(v.user_1s.id.eq);
      const test = k !== 'id' && v.id ? v.id : v;
      if ('eq' in test) return typeof test.eq === 'boolean' ? val === test.eq : String(val) === String(test.eq);
      if ('ne' in test) return val != null && String(val) !== String(test.ne);
      if ('in' in test) return test.in.map(String).includes(String(val));
      if ('null' in test) return (val == null) === test.null;
      if ('notNull' in test) return (val != null) === test.notNull;
      throw new Error(`fake Strapi: unknown filter ${JSON.stringify(v)}`);
    });

  const mutations: { name: string; id?: string; data: Row }[] = [];
  const queries: string[] = [];
  const exec = async (query: string) => {
    queries.push(query);
    const op = parse(query).definitions[0] as OperationDefinitionNode;
    const data: Row = {};
    for (const node of op.selectionSet.selections as FieldNode[]) {
      const args: Row = Object.fromEntries((node.arguments ?? []).map((a) => [a.name.value, valueFromASTUntyped(a.value)]));
      const name = node.name.value;
      const key = node.alias?.value ?? name;
      const list = (rows: Row[]) => (data[key] = { data: rows });
      const all = (table: Record<string, Row>) =>
        Object.entries(table).filter(([id, r]) => matches({ ...r, id }, args.filters ?? {}));
      switch (name) {
        case 'haluka':
          data[key] = { data: halukaEntity(args.id) };
          break;
        case 'halukas':
          list(all(db.halukas).map(([id]) => halukaEntity(id)!));
          break;
        case 'projects':
          list(all(db.projects).map(([id, p]) => ({ id, attributes: { ...p, user_1s: { data: p.user_1s.map((u: string) => ({ id: u })) } } })));
          break;
        case 'rikmashes':
          list(db.rikmashes.filter((r) => matches(r, args.filters)).map((r, i) => ({ id: i, attributes: { owner_project: rel(r.owner_project) } })));
          break;
        case 'usersPermissionsUsers':
          list(all(db.users).map(([id, attributes]) => ({ id, attributes })));
          break;
        case 'sales':
          list(all(db.sales).map(([id, attributes]) => ({ id, attributes })));
          break;
        case 'rikmaStakes':
          list([]);
          break;
        default: {
          const table = (name.endsWith('Haluka') && db.halukas) || (name.endsWith('Sale') && db.sales) || (name.endsWith('Timegrama') && db.timegramas);
          if (!table) throw new Error(`fake Strapi: ${name}`);
          mutations.push({ name, id: args.id, data: args.data });
          const id = args.id ?? String(next++);
          table[id] = { ...table[id], ...args.data };
          data[key] = { data: { id } };
        }
      }
    }
    return { data };
  };

  /** The vetted qids the same flow still uses. */
  const execute = async (qid: string, vars: Row) => {
    switch (qid) {
      case '69createHaluka': {
        const id = String(next++);
        db.halukas[id] = { ...vars.data };
        return { data: { createHaluka: { data: { id } } } };
      }
      case '79approveTosplit':
        return { data: { updateTosplit: { data: { id: vars.tosplitId, attributes: { sales: { data: [] } } } } } };
      case '81updateHaluka':
        db.halukas[vars.halukaId].ushar = true;
        return { data: {} };
      case '155getHalukaForReceive':
        return { data: { haluka: { data: halukaEntity(vars.id) } } };
      case '71.6confirmHaluka':
        Object.assign(db.halukas[vars.id], { confirmed: true, senderconf: true });
        return { data: {} };
      case '158updateUserHervachti':
        db.balances[vars.id] = vars.hervachti;
        return { data: {} };
    }
    throw new Error(`fake Strapi: qid ${qid}`);
  };

  const fetch = (async (_url: string, init: any) => ({ ok: true, json: () => exec(JSON.parse(init.body).query) })) as any;
  const notices: { to: Row; title: string; url: string }[] = [];
  const notifier = {
    notify: async (config: any, _p: any, result: any) => {
      notices.push({ to: result, title: config.templates.title.en, url: config.metadata.url });
    },
    projectMemberIds: async (id: string) => db.projects[id].user_1s
  };
  const as = (userId: string, config: any, params: Row) =>
    config.graphqlOperation(params, { userId, jwt: 'j', fetch }, { strapi: { execute }, notifier }).then((r: any) => r.data);

  return { db, exec, execute, mutations, queries, notices, notifier, fetch, as };
}

const approve = (w: ReturnType<typeof world>, halukot: string[]) =>
  applyTosplitApproval({ execute: w.execute }, { exec: w.exec }, { tosplitId: '30', vots: [], halukot });

const share = (over: Row = {}): Row => ({ usersend: '2', recive_project: '77', amount: 400, matbea: '2', confirmed: false, ...over });

beforeEach(() => {
  fx.table = null;
  vi.mocked(settlePartsFromSplit).mockClear();
});

describe('createStakeTransfer — the row names the rikma, and nobody in it', () => {
  const make = (w: ReturnType<typeof world>, over: Row = {}) =>
    w.as('1', createStakeTransferConfig, { projectId: '5', partnerId: '77', senderId: '2', amount: 400.004, ...over });

  it('drafts a transfer to the rikma with no receiver', async () => {
    const w = world();
    const { halukaId } = await make(w);
    expect(w.db.halukas[halukaId]).toMatchObject({ project: '5', usersend: '2', recive_project: '77', amount: 400, confirmed: false });
    expect(w.db.halukas[halukaId]).not.toHaveProperty('userrecive');
  });

  it('refuses a rikma that brought nothing here, a sender from outside, and an empty amount', async () => {
    const w = world();
    await expect(make(w, { partnerId: '6' })).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    await expect(make(w, { senderId: '8' })).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    await expect(make(w, { amount: 0 })).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(Object.keys(w.db.halukas)).toHaveLength(0);
  });
});

describe('until someone holds it, the share waits — and goes to nobody', () => {
  it('approval owes it without an address: no receiver, no pay clock, and nothing the giver can press', async () => {
    const w = world({ '7': share(), '8': { usersend: '2', userrecive: '1', amount: 100, confirmed: false } });
    await approve(w, ['7', '8']);

    expect(w.db.halukas['7'].userrecive).toBeUndefined();
    expect(w.db.halukas['7'].ushar).toBe(true);
    // Only the transfer to a person got a clock.
    expect(Object.values(w.db.timegramas).map((t) => t.haluka)).toEqual(['8']);

    const read = await w.as('2', getTransferConfig, { halukaId: '7', projectId: '5' });
    expect(read).toMatchObject({ awaitsHolder: true, toRikma: { id: '77', name: 'Site' }, view: { acts: [] } });
    await expect(w.as('2', transferActConfig, { halukaId: '7', projectId: '5', act: 'sent' })).rejects.toThrow(/no_holder/);
  });

  it('tells the whole partner rikma that its share waits', async () => {
    const { announceShares } = await import('$lib/server/stake/shares');
    const w = world({ '7': share(), '9': share({ usersend: '1', amount: 100 }), '8': { usersend: '2', userrecive: '1', amount: 100 } });
    expect(await announceShares(w.exec, ['7', '8', '9'], w.fetch, w.notifier as any)).toBe(1);
    expect(w.notices).toHaveLength(1);
    expect(w.notices[0]).toMatchObject({ to: { projectId: '77' }, url: '/moach/77/stakes' });
    expect(w.notices[0].title).toContain('500');
  });

  it('is shown to every member of the partner rikma, and to nobody else', async () => {
    const w = world({ '7': share({ ushar: true }), '9': share({ usersend: '1', amount: 100, ushar: true }) });
    const seen = (await w.as('8', getStakeIncomeConfig, {})).shares;
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ amount: 500, holder: null, iHold: false, host: { id: '5', name: 'Host' }, partner: { id: '77' } });
    expect((await w.as('2', getStakeIncomeConfig, {})).shares).toEqual([]);
  });

  it('a share of a split still being voted on is not shown', async () => {
    const w = world({ '7': share() });
    expect((await w.as('8', getStakeIncomeConfig, {})).shares).toEqual([]);
  });
});

describe('holdStakeTransfer — a member takes it on themselves', () => {
  const held = async () => {
    const w = world({ '7': share({ ushar: true }), '9': share({ usersend: '1', amount: 100, ushar: true }) });
    await w.as('8', holdStakeTransferConfig, { projectId: '77', tosplitId: '30' });
    return w;
  };

  it('holds the whole share, starts each giver’s clock, and tells the givers', async () => {
    const w = await held();
    expect([w.db.halukas['7'].userrecive, w.db.halukas['9'].userrecive]).toEqual(['8', '8']);
    expect(w.db.halukas['7'].transferStatus).toBe('due');
    expect(Object.values(w.db.timegramas).map((t) => t.haluka).sort()).toEqual(['7', '9']);
    await vi.waitFor(() => expect(w.notices.map((n) => n.to.recipientIds)).toEqual([['2'], ['1']]));
  });

  it('a second volunteer does not replace the first', async () => {
    const w = await held();
    await expect(w.as('9', holdStakeTransferConfig, { projectId: '77', tosplitId: '30' })).rejects.toMatchObject({ message: 'stake.errors.held' });
    expect(w.db.halukas['7'].userrecive).toBe('8');
  });

  it('may step back while nothing was sent: the share waits again and its clocks close', async () => {
    const w = await held();
    await w.as('8', holdStakeTransferConfig, { projectId: '77', tosplitId: '30', release: true });
    expect([w.db.halukas['7'].userrecive, w.db.halukas['7'].transfer]).toEqual([null, null]);
    expect(Object.values(w.db.timegramas).every((t) => t.done)).toBe(true);
    // Someone else takes it, and the clock starts over.
    await w.as('9', holdStakeTransferConfig, { projectId: '77', tosplitId: '30' });
    expect(w.db.halukas['7'].userrecive).toBe('9');
    expect(Object.values(w.db.timegramas).some((t) => t.haluka === '7' && !t.done)).toBe(true);
  });

  it('cannot step back from money already on its way; nobody steps back for another', async () => {
    const w = await held();
    await expect(w.as('9', holdStakeTransferConfig, { projectId: '77', tosplitId: '30', release: true })).rejects.toMatchObject({ message: 'stake.errors.notHolder' });
    for (const [giver, id] of [['2', '7'], ['1', '9']]) await w.as(giver, transferActConfig, { halukaId: id, projectId: '5', act: 'sent' });
    await expect(w.as('8', holdStakeTransferConfig, { projectId: '77', tosplitId: '30', release: true })).rejects.toMatchObject({ message: 'stake.errors.alreadySent' });
  });
});

describe('confirmStakeIncome — the receipt becomes the partner rikma’s income', () => {
  const ready = async (over: Row = {}) => {
    const w = world({ '7': share({ ushar: true, ...over }) });
    await w.as('8', holdStakeTransferConfig, { projectId: '77', tosplitId: '30' });
    return w;
  };

  it('writes one Sale: the holder’s, from the host, no product, the exact amount', async () => {
    const w = await ready();
    expect(w.db.sales).toEqual({});
    const res = await w.as('8', confirmStakeIncomeConfig, { halukaId: '7' });
    const [sale, ...rest] = Object.values(w.db.sales);
    expect(rest).toEqual([]);
    expect(sale).toMatchObject({ project: '77', source_project: '5', users_permissions_user: '8', in: 400, isStakeIncome: true, holderStatus: 'self' });
    expect(sale).not.toHaveProperty('matanot');
    expect(sale).not.toHaveProperty('entryCurrency');
    expect(parseStakeIncomeNote(sale.note)).toMatchObject({ fromProjectId: '5', fromName: 'Host', tosplitId: '30', halukaId: '7', paid: 400, currency: 'ILS' });
    expect(res.stakeIncome).toMatchObject({ partnerId: '77', amount: 400, already: false });
    expect(w.db.halukas['7'].confirmed).toBe(true);
    // Nothing left to do on it.
    expect((await w.as('8', getStakeIncomeConfig, {})).shares).toEqual([]);
  });

  it('nothing is recorded before the holder confirms, nor by anyone but the holder', async () => {
    const w = await ready();
    await w.as('2', transferActConfig, { halukaId: '7', projectId: '5', act: 'sent' });
    expect(w.db.sales).toEqual({});
    await expect(w.as('9', confirmStakeIncomeConfig, { halukaId: '7' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(w.as('2', confirmStakeIncomeConfig, { halukaId: '7' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(w.db.sales).toEqual({});
  });

  it('a second confirmation records nothing twice', async () => {
    const w = await ready();
    await w.as('8', confirmStakeIncomeConfig, { halukaId: '7' });
    const again = await w.as('8', confirmStakeIncomeConfig, { halukaId: '7' });
    expect(again.stakeIncome.already).toBe(true);
    expect(Object.keys(w.db.sales)).toHaveLength(1);
  });

  it('a member of both rikmas may be the giver and the holder', async () => {
    const w = world({ '9': share({ usersend: '1', amount: 100, ushar: true }) });
    await w.as('1', holdStakeTransferConfig, { projectId: '77', tosplitId: '30' });
    await w.as('1', confirmStakeIncomeConfig, { halukaId: '9' });
    expect(Object.values(w.db.sales)[0]).toMatchObject({ in: 100, users_permissions_user: '1' });
  });

  it('part arrived: the rest reopens as its own share with the same holder, and each part is recorded once', async () => {
    const w = await ready();
    await w.as('2', transferActConfig, { halukaId: '7', projectId: '5', act: 'sent' });
    await w.as('8', confirmStakeIncomeConfig, { halukaId: '7', act: 'receivedPartial', amount: 250 });
    expect(w.db.sales).toEqual({});
    await w.as('2', transferActConfig, { halukaId: '7', projectId: '5', act: 'willTopUp' });
    const [topUpId, topUp] = Object.entries(w.db.halukas).find(([, h]) => h.topUpOf === '7')!;
    expect(topUp).toMatchObject({ recive_project: '77', userrecive: '8', amount: 150, ushar: true });
    await w.as('8', confirmStakeIncomeConfig, { halukaId: topUpId });
    expect(Object.values(w.db.sales).map((s) => s.in)).toEqual([250, 150]);
  });

  it('silence after "sent" records it too, and says it was silence', async () => {
    const w = await ready();
    await w.as('2', transferActConfig, { halukaId: '7', projectId: '5', act: 'sent' });
    const until = w.db.halukas['7'].transfer.clock.until;
    await transact({ exec: w.exec, runQid: w.execute as any }, '7', { type: 'clock', kind: 'receipt' }, until + 1);
    expect(Object.values(w.db.sales)[0]).toMatchObject({ in: 400, holderStatus: 'confirmed', confirmedBy: 'timeout' });
  });

  it('enters the partner’s books in its own currency, with the rate frozen on the row', async () => {
    const w = await ready();
    w.db.projects['77'].currencyCode = 'USD';
    fx.table = { base: 'USD', date: '2026-12-23', rates: { USD: 1, ILS: 4 } };
    await w.as('8', confirmStakeIncomeConfig, { halukaId: '7' });
    const [sale] = Object.values(w.db.sales);
    expect(sale).toMatchObject({ in: 100, entryCurrency: 'ILS', entryRate: 0.25 });
    expect(parseStakeIncomeNote(sale.note)).toMatchObject({ paid: 400, currency: 'ILS' });
  });

  it('with no rate today the money is received, the income shows as missing, and can be recorded later', async () => {
    const w = await ready();
    w.db.projects['77'].currencyCode = 'USD';
    await w.as('8', confirmStakeIncomeConfig, { halukaId: '7' });
    expect(w.db.halukas['7'].confirmed).toBe(true);
    expect(w.db.sales).toEqual({});
    expect((await w.as('8', getStakeIncomeConfig, {})).shares[0].legs[0]).toMatchObject({ halukaId: '7', status: 'settled' });

    fx.table = { base: 'USD', date: '2026-12-24', rates: { USD: 1, ILS: 4 } };
    await w.as('8', confirmStakeIncomeConfig, { halukaId: '7' });
    expect(Object.values(w.db.sales)[0].in).toBe(100);
  });
});

describe('the host’s own split does not wait for the partner', () => {
  it('members’ earnings are distributed when their transfers arrive, though the share still has no holder', async () => {
    const w = world({ '7': share({ ushar: true }), '8': { usersend: '2', userrecive: '1', amount: 100, confirmed: false, ushar: true } });
    w.db.hervachti = [
      { amount: 500, noten: true, users_permissions_user: { data: { id: '2', attributes: { hervachti: 0 } } } },
      { amount: 100, mekabel: true, users_permissions_user: { data: { id: '1', attributes: { hervachti: 0 } } } }
    ];
    const res = await w.as('1', transferActConfig, { halukaId: '8', projectId: '5', act: 'receivedFull' });
    expect(res.consensus).toBe(true);
    expect(w.db.balances).toEqual({ '2': 500, '1': 100 });
  });

  it('the share itself moves nobody’s earnings and settles no deal part', async () => {
    const w = world({ '7': share({ ushar: true }) });
    w.db.hervachti = [{ amount: 500, noten: true, users_permissions_user: { data: { id: '2', attributes: { hervachti: 0 } } } }];
    await w.as('8', holdStakeTransferConfig, { projectId: '77', tosplitId: '30' });
    await w.as('8', confirmStakeIncomeConfig, { halukaId: '7' });
    expect(w.db.balances).toEqual({});
    expect(settlePartsFromSplit).not.toHaveBeenCalled();
  });
});
