/**
 * A one-off resource on its way — the writes of `$lib/resources/delivery`.
 *
 *   putVersion      — the giver says what they brought, or anyone answers with another
 *                     version: a new round, signed by whoever proposed it, a new clock.
 *   signVersion     — a yes to the version on the table; the last one files it.
 *   withdrawGiver   — the giver cannot bring it: it comes off them and the need reopens.
 *   matureDelivery  — the clock ran out on an open version (timegrama `maap`).
 *
 * All of them end in `settle`, so what is filed by signatures and what is filed by
 * silence cannot differ. The rikma, the giver and the signers are read from the maap,
 * never from what a client sent. Writes on one maap run one after another (`withKeyLock`).
 */
import { ActionError } from '$lib/server/actions/errors.js';
import { calcDeadlineMs } from '$lib/server/actions/configs/actionUtils.js';
import { gqlStr, type Exec } from '$lib/server/archive/gql.js';
import { assessMembership, endMembership } from '$lib/server/archive/membership.js';
import { quorumIds } from '$lib/server/stake/quorum';
import { bestEffort, findGrantRow, releaseBookings, updateGrantRow } from './bookingStore.js';
import { openGrantBooking } from './grantBooking.js';
import { withKeyLock } from './acceptanceMaap';
import { releaseDealLine, type DealLine } from '$lib/server/deal/undeliveredLine';
import { applicationTerms, countsUnits, type ResourceTerms } from '$lib/resources/value';
import {
  allSignedDelivery,
  encodeVersion,
  mayPropose,
  mayWithdraw,
  missing,
  outcomeOf,
  plainWhy,
  promiseVote,
  readDelivery,
  refuseVersion,
  remainderTerms,
  versionTerms,
  type Delivery,
  type Outcome,
  type Rest
} from '$lib/resources/delivery';

export type Run = (qid: string, vars: Record<string, unknown>) => Promise<any>;

export interface Deps {
  run: Run;
  exec: Exec;
  /** A need opened (again): look for whoever can bring it. */
  matchNeed?: (openMashaabimId: string) => Promise<unknown>;
  /** What each at-cost deal's customers now pay less for. */
  onDealChanged?: (line: DealLine, d: LoadedDelivery) => Promise<unknown>;
  now?: Date;
}

type VoteRow = Record<string, any>;

export interface LoadedDelivery {
  maapId: string;
  name: string;
  archived: boolean;
  projectId: string;
  projectName: string;
  restime: string;
  memberIds: string[];
  signers: string[];
  names: Record<string, string>;
  giverId: string | null;
  spId: string;
  need: { id: string; attributes: any } | null;
  spec: { id: string; attributes: any } | null;
  forumId: string | null;
  rikmashId: string | null;
  timegramaId: string | null;
  vots: VoteRow[];
  terms: ResourceTerms & { units: number };
  delivery: Delivery;
}

const idOf = (rel: any): string | null => (rel?.data?.id != null ? String(rel.data.id) : null);

async function ask(run: Run, qid: string, vars: Record<string, unknown>): Promise<any> {
  const res = await run(qid, vars);
  if (res?.errors?.length) throw new Error(`${qid} failed: ${JSON.stringify(res.errors).slice(0, 300)}`);
  return res?.data ?? null;
}

const voteRow = (v: any): VoteRow | null => {
  const uid = idOf(v?.users_permissions_user);
  if (!uid) return null;
  return {
    what: v.what === true,
    users_permissions_user: uid,
    order: Number(v.order ?? 0),
    ide: Number(v.ide ?? uid),
    ...(v.zman ? { zman: v.zman } : {}),
    ...(v.why ? { why: v.why } : {})
  };
};

/** The one-off resource behind a maap; null when it is a recurring cycle (another flow). */
export async function loadDelivery(deps: Pick<Deps, 'run' | 'exec'>, maapId: string): Promise<LoadedDelivery | null> {
  const node = (await ask(deps.run, 'deliveryRead', { id: String(maapId) }))?.maap?.data;
  const a = node?.attributes;
  if (!a) throw new ActionError('NOT_FOUND', `Maap ${maapId} not found`);
  if (idOf(a.mashabetahalich)) return null;
  const spId = idOf(a.sp);
  if (!spId) throw new Error(`Maap ${maapId} has no associated Sp - cannot proceed`);
  const project = a.project?.data;
  if (!project?.id) throw new Error(`Maap ${maapId} belongs to no rikma`);

  const members: any[] = project.attributes?.user_1s?.data ?? [];
  const memberIds = members.map((m) => String(m.id));
  const giver = a.sp.data.attributes?.users_permissions_user?.data;
  const names: Record<string, string> = {};
  for (const u of [...members, giver]) if (u?.id != null) names[String(u.id)] = u.attributes?.username ?? '';
  const terms = applicationTerms({
    sp: a.sp.data.attributes,
    open: a.open_mashaabim?.data?.attributes,
    pmash: a.pmash?.data?.attributes
  });
  const vots = (a.vots ?? []).map(voteRow).filter(Boolean) as VoteRow[];
  const need = a.open_mashaabim?.data ?? null;
  const spec = a.pmash?.data ?? null;
  return {
    maapId: String(node.id ?? maapId),
    name: need?.attributes?.name || spec?.attributes?.name || a.name || a.sp.data.attributes?.name || '',
    archived: a.archived === true,
    projectId: String(project.id),
    projectName: project.attributes?.projectName ?? '',
    restime: project.attributes?.restime ?? 'feh',
    memberIds,
    signers: await quorumIds(deps.exec, String(project.id), memberIds, 'maap'),
    names,
    giverId: giver?.id != null ? String(giver.id) : null,
    spId,
    need,
    spec,
    forumId: idOf(a.forum),
    rikmashId: idOf(a.rikmash),
    timegramaId: idOf(a.timegrama),
    vots,
    terms,
    delivery: readDelivery(terms, { vots, quantityDelivered: a.quantityDelivered })
  };
}

async function loadMine(deps: Deps, args: { maapId: string; projectId: string; me: string }): Promise<LoadedDelivery> {
  const d = await loadDelivery(deps, args.maapId);
  if (!d) throw new ActionError('VALIDATION_FAILED', 'This is a cycle of a recurring resource, not a one-off one');
  if (d.projectId !== String(args.projectId)) {
    throw new ActionError('FORBIDDEN', `Maap ${args.maapId} does not belong to project ${args.projectId}`);
  }
  if (!d.signers.includes(args.me)) {
    throw new ActionError('FORBIDDEN', 'Only a signer of this rikma may answer on this resource');
  }
  if (d.archived) throw new ActionError('ALREADY_RESOLVED', 'This resource was already closed');
  return d;
}

/** The person answered a version that is no longer the one on the table. */
function sameRound(d: LoadedDelivery, order: unknown) {
  if (order !== undefined && order !== null && Number(order) !== d.delivery.order) {
    throw new ActionError('CONFLICT', 'Another version was put on the table since this was shown', { order: d.delivery.order });
  }
}

const yes = (me: string, order: number, now: Date, why?: string): VoteRow => ({
  what: true,
  users_permissions_user: me,
  order,
  ide: Number.parseInt(me, 10),
  zman: now.toISOString(),
  ...(why ? { why } : {})
});

const reread = (d: LoadedDelivery, vots: VoteRow[], amount: number | null): LoadedDelivery => ({
  ...d,
  vots,
  delivery: readDelivery(d.terms, {
    vots,
    quantityDelivered: amount
  })
});

async function startClock(deps: Deps, d: LoadedDelivery, now: Date): Promise<string> {
  const date = new Date(now.getTime() + calcDeadlineMs(d.restime)).toISOString();
  if (d.timegramaId) {
    await ask(deps.run, 'mrResetTimegrama', { id: d.timegramaId, date });
    return date;
  }
  const id = idOf((await ask(deps.run, 'mrCreateCycleTimegrama', { date, maapId: d.maapId }))?.createTimegrama);
  if (!id) throw new Error('The clock of this version was not created');
  d.timegramaId = id;
  await ask(deps.run, 'mrLinkMaapTimegrama', { id: d.maapId, timegrama: id });
  return date;
}

const stopClock = async (deps: Deps, d: LoadedDelivery) => {
  if (d.timegramaId) await ask(deps.run, 'mrSetTimegramaDone', { id: d.timegramaId, done: true });
};

export interface VersionResult {
  loaded: LoadedDelivery;
  order: number;
  terms: ReturnType<typeof versionTerms>;
  /** Set when this very answer completed the signatures. */
  outcome: Settled | null;
  deadline: string | null;
  by: 'giver' | 'member';
  first: boolean;
}

export async function putVersion(
  deps: Deps,
  args: { maapId: string; projectId: string; me: string; amount: unknown; rest?: unknown; note?: unknown; order?: unknown }
): Promise<VersionResult> {
  return withKeyLock(`maap:${args.maapId}`, async () => {
    const now = deps.now ?? new Date();
    const d = await loadMine(deps, args);
    sameRound(d, args.order);
    const refused = refuseVersion(d.delivery, { amount: args.amount, rest: args.rest, note: args.note });
    if (refused) throw new ActionError('VALIDATION_FAILED', `This version cannot be proposed: ${refused}`, { reason: refused });
    const left = missing(d.delivery, Number(args.amount));
    const amount = left === 0 ? d.delivery.expected : Number(args.amount);
    const rest: Rest = left === 0 ? 'none' : (args.rest as Rest);
    if (!mayPropose(d.delivery, { me: args.me, giverId: d.giverId, signers: d.signers }, { amount, rest })) {
      throw new ActionError('FORBIDDEN', 'Only whoever brings this resource can say that it was brought');
    }
    const first = d.delivery.stage === 'waiting';
    const order = d.delivery.order + 1;
    const note = plainWhy(args.note).slice(0, 1000);
    const vots = [...d.vots, yes(args.me, order, now, encodeVersion({ from: d.delivery.amount ?? d.delivery.expected, amount, rest, note }))];
    const next = reread(d, vots, amount);

    await ask(deps.run, 'mrUpdateCycleMaap', { id: d.maapId, data: { quantityDelivered: amount, vots } });
    const alone = allSignedDelivery(vots, d.signers);
    const outcome = alone ? await settle(deps, next, now) : null;
    const deadline = alone ? null : await startClock(deps, next, now);
    return {
      loaded: next,
      order,
      terms: versionTerms(d.terms, amount, d.giverId),
      outcome,
      deadline,
      by: args.me === d.giverId ? 'giver' : 'member',
      first
    };
  });
}

export async function signVersion(
  deps: Deps,
  args: { maapId: string; projectId: string; me: string; order?: unknown; why?: unknown }
): Promise<{ loaded: LoadedDelivery; order: number; vote: VoteRow; terms: ReturnType<typeof versionTerms>; outcome: Settled | null }> {
  return withKeyLock(`maap:${args.maapId}`, async () => {
    const now = deps.now ?? new Date();
    const d = await loadMine(deps, args);
    if (d.delivery.stage === 'waiting') {
      throw new ActionError('CONFLICT', 'Nobody said yet that this resource was brought, so there is nothing to approve');
    }
    sameRound(d, args.order);
    const { order } = d.delivery;
    const mine = (v: VoteRow) => v.users_permissions_user === args.me && v.order === order;
    // Whoever opened the round has signed it: their yes carries the version itself.
    const already = d.vots.find((v) => mine(v) && v.what === true);
    const vote = already ?? yes(args.me, order, now, plainWhy(args.why).slice(0, 1000));
    const vots = already ? d.vots : [...d.vots.filter((v) => !mine(v)), vote];
    const next = reread(d, vots, d.delivery.amount);
    if (!already) await ask(deps.run, 'mrUpdateCycleMaap', { id: d.maapId, data: { vots } });
    const done = allSignedDelivery(vots, d.signers);
    return {
      loaded: next,
      order,
      vote,
      terms: versionTerms(d.terms, d.delivery.amount ?? 0, d.giverId),
      outcome: done ? await settle(deps, next, now) : null
    };
  });
}

/** null: the clock had nothing to decide. */
export async function matureDelivery(deps: Deps, maapId: string): Promise<{ loaded: LoadedDelivery; outcome: Settled } | null> {
  return withKeyLock(`maap:${maapId}`, async () => {
    const d = await loadDelivery(deps, maapId);
    if (!d || d.archived || d.delivery.stage === 'waiting') return null;
    return { loaded: d, outcome: await settle(deps, d, deps.now ?? new Date()) };
  });
}

export interface Settled extends Outcome {
  rikmashId: string | null;
  /** The card that waits for the rest. */
  nextMaapId: string | null;
  /** The need that is open again. */
  openMashaabimId: string | null;
  membershipEnded: boolean;
}

/**
 * File what arrived and close the card, or send it back to wait. What a broken run could
 * lose comes first: the books, then the card for the rest or the open need, and only then
 * this card closes. A second run finds its `rikmash` and files nothing twice. What follows
 * the close (the deal, the calendar, the membership) is never a reason to undo it.
 */
async function settle(deps: Deps, d: LoadedDelivery, now: Date): Promise<Settled> {
  const { run } = deps;
  const o = outcomeOf(d.terms, d.delivery);
  const out: Settled = { ...o, rikmashId: d.rikmashId, nextMaapId: null, openMashaabimId: null, membershipEnded: false };

  if (o.then === 'back') {
    await ask(run, 'mrUpdateCycleMaap', { id: d.maapId, data: { quantityDelivered: null } });
    await stopClock(deps, d);
    return out;
  }

  const said = d.need?.attributes ?? d.spec?.attributes ?? {};
  if (o.file > 0 && !out.rikmashId) {
    const { terms } = d;
    const created = await ask(run, 'mrCreateRikmash', {
      data: {
        publishedAt: now.toISOString(),
        total: o.value,
        name: d.name,
        kindOf: terms.kindOf ?? 'total',
        price: Number(said.price) || 0,
        agprice: terms.price,
        project: d.projectId,
        hm: d.delivery.measure.kind === 'units' ? o.file : terms.units,
        spnot: said.spnot ?? '',
        maaps: [d.maapId],
        sp: d.spId,
        ...(d.need ? { open_mashaabim: d.need.id } : {}),
        ...(d.giverId ? { users_permissions_user: d.giverId } : {}),
        ...(terms.start ? { sqadualed: new Date(terms.start).toISOString() } : {}),
        // Rikmash spells its end date "sqadualef".
        ...(terms.end ? { sqadualef: new Date(terms.end).toISOString() } : {})
      }
    });
    out.rikmashId = idOf(created?.createRikmash);
    if (!out.rikmashId) throw new Error('What arrived was not recorded');
  }

  let reopened: Reopened | null = null;
  if (o.then === 'next' && d.giverId) {
    const created = await ask(run, '141createMaap', {
      data: {
        project: d.projectId,
        name: d.name,
        sp: d.spId,
        publishedAt: now.toISOString(),
        isAcceptanceMaap: true,
        archived: false,
        ...(d.need ? { open_mashaabim: d.need.id } : {}),
        ...(d.spec ? { pmash: d.spec.id } : {}),
        ...(d.forumId ? { forum: d.forumId } : {}),
        vots: [promiseVote(d.giverId, o.left, now.toISOString())]
      }
    });
    out.nextMaapId = idOf(created?.createMaap);
    if (!out.nextMaapId) throw new Error('The card for the rest was not created');
  } else if (o.then === 'reopen') {
    reopened = await reopenNeed(deps, d, o.left, now);
    out.openMashaabimId = reopened.needId;
  }

  await ask(run, 'mrUpdateCycleMaap', { id: d.maapId, data: { archived: true } });
  await stopClock(deps, d);
  await afterClose(deps, d, o, reopened, now, out);
  return out;
}

/** What follows a closed card. Each part on its own: one that fails is logged, not undone. */
async function afterClose(
  deps: Deps,
  d: LoadedDelivery,
  o: Outcome,
  reopened: Reopened | null,
  now: Date,
  out: Pick<Settled, 'rikmashId' | 'nextMaapId' | 'membershipEnded'>
) {
  const part = async (label: string, fn: () => Promise<unknown>) => {
    try {
      await fn();
    } catch (e) {
      console.error(`[delivery] maap ${d.maapId}: ${label} was not updated:`, e);
    }
  };
  if (o.left > 0 && o.then !== 'next') await part('the deal', () => dealLineLeft(deps, d, o.left, reopened, now));
  await part('the calendar', () => keepBooking(deps, d, o, out.rikmashId, out.nextMaapId));
  if (reopened) await part('matching', async () => deps.matchNeed?.(reopened.needId));
  if (!arrivedAtAll(d, o.file) && o.then !== 'next') {
    await part('the membership', async () => {
      if (await isLastTie(deps, d)) out.membershipEnded = (await endMembership(deps.exec, d.projectId, d.giverId as string)).removed;
    });
  }
}

const arrivedAtAll = (d: LoadedDelivery, file: number) => file > 0 || d.delivery.partial;

/** The calendar row of the resource: only what the rikma has, or still waits for. */
async function keepBooking(deps: Deps, d: LoadedDelivery, o: Outcome, rikmashId: string | null, nextMaapId: string | null) {
  // With the calendar off this flag is all that says the resource is out.
  if (o.file > 0) await deps.exec(`mutation { updateSp(id: ${gqlStr(d.spId)}, data: { panui: false }) { data { id } } }`);
  await bestEffort('deliveryBooking', async () => {
    const row = await findGrantRow(deps.exec, {
      spId: d.spId,
      projectId: d.projectId,
      maapId: d.maapId,
      openMashaabimId: d.need?.id ?? null
    });
    if (!arrivedAtAll(d, o.file) && o.then !== 'next') {
      if (row) await releaseBookings(deps.exec, { spId: d.spId, ids: [row], now: deps.now });
      return;
    }
    // One row for all the parts: it follows the card that is still open.
    if (row && nextMaapId) await updateGrantRow(deps.exec, row, { maapId: nextMaapId });
    const lost = o.then === 'next' ? 0 : o.left;
    await openGrantBooking(deps.exec, {
      spId: d.spId,
      projectId: d.projectId,
      openMashaabimId: d.need?.id ?? null,
      maapId: nextMaapId ?? d.maapId,
      rikmashId,
      ownerId: d.giverId,
      note: d.name,
      terms: {
        kindOf: d.terms.kindOf,
        sqadualed: d.terms.start,
        // What came of a resource given for a time is its beginning: the rest starts where it ended.
        sqadualedf: d.delivery.measure.kind === 'time' && lost > 0 ? remainderTerms(d.terms, lost).start : d.terms.end,
        hm: d.delivery.measure.kind === 'units' ? d.delivery.measure.full - lost : d.terms.units
      }
    });
  });
}

function dealLineOf(d: LoadedDelivery): DealLine | null {
  const specs = [d.need?.attributes?.pmash?.data, d.spec].filter(Boolean);
  for (const spec of specs) {
    for (const line of spec.attributes?.matanot_recipe_resources?.data ?? []) {
      const a = line.attributes ?? {};
      if (idOf(a.assignedMember) !== d.giverId || !a.matanot?.data?.id) continue;
      return {
        id: String(line.id),
        attributes: a,
        matanotId: String(a.matanot.data.id),
        sales: (a.matanot.data.attributes?.sheiruts?.data ?? [])
          .filter((s: any) => s.attributes?.archived !== true && idOf(s.attributes?.project) === d.projectId)
          .map((s: any) => ({
            sheirutId: String(s.id),
            quant: Number(s.attributes?.quant) || 1,
            total: Number(s.attributes?.total) || 0,
            settled: s.attributes?.moneyTransfered === true,
            clientIds: (s.attributes?.users_permissions_users?.data ?? []).map((u: any) => String(u.id))
          })),
        reduced: []
      };
    }
  }
  return null;
}

/** A part of a customer's deal did not come: the line, and what an at-cost deal costs, follow. */
async function dealLineLeft(deps: Deps, d: LoadedDelivery, left: number, reopened: Reopened | null, now: Date) {
  const line = dealLineOf(d);
  if (!line) return;
  await releaseDealLine(deps.run, line, {
    share: left / d.delivery.measure.full,
    byUnits: d.delivery.measure.kind === 'units',
    reopen: reopened !== null,
    specId: reopened?.newSpecId ?? null,
    now
  });
  if (line.reduced.length) await deps.onDealChanged?.(line, d);
}

interface Reopened {
  needId: string;
  /** A spec of its own, when only a part is missing from a customer's deal. */
  newSpecId: string | null;
}

/**
 * The need opens again for whoever can bring what is missing. All of it: the open resource
 * itself. A part: a need of its own, so what already arrived keeps its record.
 */
async function reopenNeed(deps: Deps, d: LoadedDelivery, left: number, now: Date): Promise<Reopened> {
  const { run } = deps;
  const whole = left >= d.delivery.measure.full - 1e-6;
  if (whole && d.need) {
    const declined = (d.need.attributes?.declinedsps?.data ?? []).map((s: any) => String(s.id));
    await ask(run, 'deliveryUpdateNeed', {
      id: d.need.id,
      data: { archived: false, declinedsps: [...new Set([...declined, d.spId])] }
    });
    return { needId: d.need.id, newSpecId: null };
  }

  const said = d.need?.attributes ?? d.spec?.attributes ?? {};
  const t = remainderTerms(d.terms, left);
  const kindOf = d.terms.kindOf ?? 'total';
  const base = {
    project: d.projectId,
    name: d.name,
    descrip: said.descrip ?? '',
    spnot: said.spnot ?? '',
    linkto: said.linkto ?? '',
    kindOf,
    price: t.price,
    easy: t.price,
    hm: countsUnits(kindOf) ? t.hm : 1,
    ...(t.start ? { sqadualed: new Date(t.start).toISOString() } : {}),
    ...(t.end ? { sqadualedf: new Date(t.end).toISOString() } : {}),
    publishedAt: now.toISOString()
  };
  let newSpecId: string | null = null;
  if (whole && d.spec) {
    // The member's own proposal: the rikma agreed to the need, and now nobody brings it.
    await ask(run, 'negoUpdatePmash', { id: d.spec.id, data: { isSelfProposal: false, selfProposalUser: null, maap: null } });
  } else if (dealLineOf(d)) {
    newSpecId = idOf((await ask(run, 'deliveryCreateSpec', { data: { ...base, archived: true } }))?.createPmash);
    if (!newSpecId) throw new Error('The need for the rest was not created');
  }
  const specId = whole ? d.spec?.id : newSpecId;
  const mashaabim = idOf(said.mashaabim);
  const created = await ask(run, 'deliveryOpenNeed', {
    data: {
      ...base,
      archived: false,
      declinedsps: [d.spId],
      ...(mashaabim ? { mashaabim } : {}),
      ...(specId ? { pmash: specId } : {})
    }
  });
  const needId = idOf(created?.createOpenMashaabim);
  if (!needId) throw new Error('The need was not opened again');
  return { needId, newSpecId };
}

/** Is this resource the giver's only tie to the rikma? (CLAUDE.md: membership follows the last commitment.) */
async function isLastTie(deps: Pick<Deps, 'run' | 'exec'>, d: LoadedDelivery): Promise<boolean> {
  if (!d.giverId || !d.memberIds.includes(d.giverId) || d.delivery.partial) return false;
  const others = await ask(deps.run, 'deliveryOthers', { pid: d.projectId, uid: d.giverId, id: d.maapId });
  if ((others?.maaps?.data ?? []).length > 0) return false;
  const target = {
    kind: 'resourceInProgress',
    id: '0',
    projectId: d.projectId,
    ownerId: d.giverId,
    memberIds: d.memberIds,
    hoursAlready: 0,
    finnishedMissionIds: []
  } as unknown as Parameters<typeof assessMembership>[1];
  return (await assessMembership(deps.exec, target, d.giverId)).isLastTie;
}

export async function withdrawGiver(
  deps: Deps,
  args: { maapId: string; projectId: string; me: string; preview?: boolean }
): Promise<{ loaded: LoadedDelivery; endsMembership: boolean; openMashaabimId: string | null }> {
  return withKeyLock(`maap:${args.maapId}`, async () => {
    const d = await loadMine(deps, args);
    if (args.me !== d.giverId) throw new ActionError('FORBIDDEN', 'Only whoever brings this resource can step back from it');
    if (!mayWithdraw(d.delivery, args.me, d.giverId)) {
      throw new ActionError('CONFLICT', 'A delivery is on the table: say what will not come in another version');
    }
    if (args.preview) return { loaded: d, endsMembership: await isLastTie(deps, d), openMashaabimId: null };

    const now = deps.now ?? new Date();
    const left = d.delivery.expected;
    // Reopened before the card closes: a failure leaves the card, never a need nobody sees.
    const reopened = await reopenNeed(deps, d, left, now);
    await ask(deps.run, 'mrUpdateCycleMaap', { id: d.maapId, data: { archived: true } });
    await stopClock(deps, d);
    const out = { rikmashId: null, nextMaapId: null, membershipEnded: false };
    await afterClose(deps, d, { file: 0, value: 0, left, then: 'reopen' }, reopened, now, out);
    return { loaded: d, endsMembership: out.membershipEnded, openMashaabimId: reopened.needId };
  });
}
