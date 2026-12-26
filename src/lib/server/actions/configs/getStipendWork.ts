/**
 * Action: getStipendWork (docs/done/PLAN_STIPEND.md §8).
 *
 * Everything about stipends that is waiting for *me*, in one read:
 *
 *   payables      — cycles I owe as a funder ("42h × ₪50 = ₪2,100 — pay")
 *   confirmations — money sent to me that I have not confirmed arrived
 *   transfers     — cycles settled but not yet transferred, for both sides
 *   pledges       — my running stipends, either side, for context on the cards
 *   putAwayIn     — my rikmas that put the stipend tool away: their mission
 *                   cards offer no new one, everything above stays as it is
 *
 * The due amount is computed here, from approved hours, using the same pure
 * function the settlement uses — the card can never show a number the
 * settlement would not produce.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { gqlStr, run } from '$lib/server/archive/gql.js';
import { computeStipendCycle, cycleWindow, settlementFrom } from '$lib/stipend/computeStipendCycle.js';
import { computeStipendEquity } from '$lib/stipend/computeStipendEquity.js';
import {
  fetchApprovedHours,
  fetchMeteredHours,
  fetchProgram,
  fetchRecipientContribution,
  toPledge
} from '$lib/server/stipend/read.js';
import { readOverCapBalance } from '$lib/server/stipend/overCap.js';
import { rikmasWithout } from '$lib/server/plugins/installs';
import { runAs } from '$lib/server/haluka/splitSchedule';

/**
 * A cycle that was settled before the money moved (`transferred: false`).
 * Both sides get the same row, because arranging a transfer is a conversation
 * and neither of them can have it alone: the funder needs somewhere to say
 * "sent it", the recipient somewhere to say where to send it.
 */
const TRANSFER_FIELDS = `
  amount hours stipendRate mode costShare equityMultiplier
  equityCredit equityDebit cycleStart cycleEnd status createdAt
  project { data { id attributes { projectName profilePic { data { attributes { url } } } } } }
  funder { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
  recipient { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
  stipend_pledge { data { id attributes {
    mesimabetahaliches { data { id attributes { name } } }
  } } }
  haluka { data { id attributes { senderconf confirmed forum { data { id } } } } }`;

const handler: ActionExecutionHandler = async (_params, context, { strapi }) => {
  const exec = execFromContext(context);
  const userId = String(context.userId);
  // Beside the reads below, never instead of them: it does not throw.
  const putAwayIn = rikmasWithout(runAs(strapi, context.fetch), userId, 'stipend');

  const data = await run(
    exec,
    `{
      funded: stipendPledges(filters: { funder: { id: { eq: ${gqlStr(userId)} } }, status: { in: ["proposed","active"] } }, pagination: { limit: 50 }) {
        data { id attributes {
          mode costShare equityMultiplier stipendRate monthlyCap totalCap paidTotal
          noticeCycles revenueTrigger recourse scope status descrip start end cycleSize lastSettledAt
          project { data { id attributes { projectName } } }
          stipend_program { data { id } }
          funder { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          recipient { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          mashabetahalich { data { id } }
          mesimabetahaliches { data { id attributes { name } } }
          open_missions { data { id attributes { name } } }
          matbea { data { id } }
          decision { data { id } }
        } }
      }
      received: stipendPledges(filters: { recipient: { id: { eq: ${gqlStr(userId)} } }, status: { in: ["proposed","active"] } }, pagination: { limit: 50 }) {
        data { id attributes {
          mode costShare equityMultiplier stipendRate monthlyCap totalCap paidTotal
          noticeCycles revenueTrigger recourse scope status descrip start end cycleSize lastSettledAt
          project { data { id attributes { projectName } } }
          stipend_program { data { id } }
          funder { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          recipient { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          mashabetahalich { data { id } }
          mesimabetahaliches { data { id attributes { name } } }
          open_missions { data { id attributes { name } } }
          matbea { data { id } }
          decision { data { id } }
        } }
      }
      awaiting: stipendPayments(filters: { recipient: { id: { eq: ${gqlStr(userId)} } }, status: { eq: "sent" } }, pagination: { limit: 50 }, sort: "createdAt:desc") {
        data { id attributes {
          amount hours stipendRate mode costShare equityMultiplier
          equityCredit equityDebit cycleStart cycleEnd status
          project { data { id attributes { projectName profilePic { data { attributes { url } } } } } }
          funder { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          stipend_pledge { data { id attributes {
            mesimabetahaliches { data { id attributes { name } } }
          } } }
          haluka { data { id } }
        } }
      }
      owedOut: stipendPayments(filters: { funder: { id: { eq: ${gqlStr(userId)} } }, status: { eq: "pending" } }, pagination: { limit: 50 }, sort: "createdAt:desc") {
        data { id attributes { ${TRANSFER_FIELDS} } }
      }
      owedIn: stipendPayments(filters: { recipient: { id: { eq: ${gqlStr(userId)} } }, status: { eq: "pending" } }, pagination: { limit: 50 }, sort: "createdAt:desc") {
        data { id attributes { ${TRANSFER_FIELDS} } }
      }
    }`,
    'getStipendWork'
  );

  const fundedPledges = (data?.funded?.data ?? []).map(toPledge).filter(Boolean);
  const receivedPledges = (data?.received?.data ?? []).map(toPledge).filter(Boolean);

  // Program budgets are shared across pledges, so read each one once.
  const programIds = Array.from(
    new Set(fundedPledges.map((p: any) => p.programId).filter(Boolean) as string[])
  );
  const programs = new Map<string, Awaited<ReturnType<typeof fetchProgram>>>();
  for (const id of programIds) {
    programs.set(id, await fetchProgram(exec, id).catch(() => null));
  }

  const payables: Array<Record<string, unknown>> = [];
  for (const pledge of fundedPledges as any[]) {
    if (pledge.status !== 'active' || !pledge.projectId || !pledge.recipientId) continue;
    const window = cycleWindow(new Date(), pledge.terms.cycleSize ?? 1);
    const from = settlementFrom(
      { lastSettledAt: pledge.lastSettledAt, start: pledge.terms.start },
      window.cycleStart
    );

    const approved = await fetchApprovedHours(exec, pledge.projectId, pledge.recipientId, from).catch(
      () => []
    );
    const program = pledge.programId ? programs.get(pledge.programId) ?? null : null;
    // Identical inputs to the settlement's — the card must never offer a number
    // the settlement would refuse to produce.
    const [metered, ledger] = await Promise.all([
      fetchMeteredHours(exec, pledge.projectId, pledge.recipientId, from).catch(() => 0),
      fetchRecipientContribution(exec, pledge.projectId, pledge.recipientId).catch(() => null)
    ]);
    const cycle = computeStipendCycle({
      terms: pledge.terms,
      approved,
      cycleStart: from,
      cycleEnd: window.cycleEnd,
      paidTotal: pledge.paidTotal,
      programRemaining: program?.remainingCap ?? null,
      missionIds: pledge.terms.scope === 'allMissions' ? null : pledge.missionIds,
      hoursAlreadyMetered: metered,
      equityHeadroom: ledger ? Math.max(0, ledger.contribution - ledger.equityDebited) : null
    });
    // Hours the monthly ceiling held back in earlier settlements: not lost,
    // open for both sides to decide on (resolveStipendOverCap).
    const overCapBalance = await readOverCapBalance(exec, pledge, {
      programRemaining: program?.remainingCap ?? null,
      equityHeadroom: ledger ? Math.max(0, ledger.contribution - ledger.equityDebited) : null
    }).catch(() => null);
    // Nothing approved this cycle and nothing left open — no card.
    if (cycle.amount <= 0 && !(overCapBalance && overCapBalance.amount > 0)) continue;

    const lines = computeStipendEquity(cycle.amount, pledge.terms);
    payables.push({
      pledgeId: pledge.id,
      projectId: pledge.projectId,
      funderId: pledge.funderId,
      recipientId: pledge.recipientId,
      recipientName: pledge.recipientName,
      hours: cycle.hours,
      amount: cycle.amount,
      gross: cycle.gross,
      cappedBy: cycle.cappedBy,
      capMonths: cycle.capMonths,
      // This window: what the ceiling holds back if only the ceiling is paid.
      overCap: cycle.overCap,
      overCapHours: Math.round((cycle.hours - cycle.paidHours) * 100) / 100,
      // Earlier windows: held back and still undecided.
      overCapBalance: overCapBalance && overCapBalance.amount > 0
        ? { hours: overCapBalance.hours, amount: overCapBalance.amount }
        : null,
      monthlyCap: pledge.terms.monthlyCap ?? null,
      exhausts: cycle.exhausts,
      stipendRate: pledge.terms.stipendRate,
      mode: pledge.terms.mode,
      cycleStart: from,
      cycleEnd: window.cycleEnd,
      // What the money is *for*, and what it does to the books. Both were
      // missing from the card, so the funder was asked to pay an amount with
      // no mission attached to it (docs/inprogress/FIXES.md §12, §13).
      missionNames: (pledge.missions ?? []).map((m: any) => m.name).filter(Boolean),
      // The missions with their ids, so the card can *link* to the work rather
      // than only name it: a funder asked to pay for "פיתוח האתר" could not get
      // from the card to the mission whose hours produced the number.
      missions: pledge.missions ?? [],
      equityCredit: lines.equityCredit,
      equityDebit: lines.equityDebit,
      // The terms, for a card that offers another sum than `amount` ($lib/stipend/figures).
      costShare: pledge.terms.costShare,
      equityMultiplier: pledge.terms.equityMultiplier,
      budgetLeft: cycle.remainingAfter ?? program?.remainingCap ?? null
    });
  }

  /**
   * The recipient's side of the same question: **what have I earned that
   * nobody has paid me yet.** The funder had this number all along (it is the
   * pay card); the person actually waiting for the money had no screen showing
   * it anywhere (docs/inprogress/FIXES.md §10). Same window, same pure function — so the
   * two sides can never read different numbers off the same hours.
   */
  const accruals: Array<Record<string, unknown>> = [];
  for (const pledge of receivedPledges as any[]) {
    if (pledge.status !== 'active' || !pledge.projectId || !pledge.recipientId) continue;
    const window = cycleWindow(new Date(), pledge.terms.cycleSize ?? 1);
    const from = settlementFrom(
      { lastSettledAt: pledge.lastSettledAt, start: pledge.terms.start },
      window.cycleStart
    );
    const [approved, metered, ledger] = await Promise.all([
      fetchApprovedHours(exec, pledge.projectId, pledge.recipientId, from).catch(() => []),
      fetchMeteredHours(exec, pledge.projectId, pledge.recipientId, from).catch(() => 0),
      fetchRecipientContribution(exec, pledge.projectId, pledge.recipientId).catch(() => null)
    ]);
    const program = pledge.programId
      ? programs.get(pledge.programId) ?? (await fetchProgram(exec, pledge.programId).catch(() => null))
      : null;
    const cycle = computeStipendCycle({
      terms: pledge.terms,
      approved,
      cycleStart: from,
      cycleEnd: window.cycleEnd,
      paidTotal: pledge.paidTotal,
      programRemaining: program?.remainingCap ?? null,
      missionIds: pledge.terms.scope === 'allMissions' ? null : pledge.missionIds,
      hoursAlreadyMetered: metered,
      equityHeadroom: ledger ? Math.max(0, ledger.contribution - ledger.equityDebited) : null
    });
    const overCapBalance = await readOverCapBalance(exec, pledge, {
      programRemaining: program?.remainingCap ?? null,
      equityHeadroom: ledger ? Math.max(0, ledger.contribution - ledger.equityDebited) : null
    }).catch(() => null);
    if (cycle.amount <= 0 && !(overCapBalance && overCapBalance.amount > 0)) continue;

    const lines = computeStipendEquity(cycle.amount, pledge.terms);
    accruals.push({
      pledgeId: pledge.id,
      projectId: pledge.projectId,
      projectName: pledge.projectName ?? '',
      funderId: pledge.funderId,
      funderName: pledge.funderName,
      recipientId: pledge.recipientId,
      hours: cycle.hours,
      amount: cycle.amount,
      gross: cycle.gross,
      cappedBy: cycle.cappedBy,
      capMonths: cycle.capMonths,
      // This window: what the ceiling holds back if only the ceiling is paid.
      overCap: cycle.overCap,
      overCapHours: Math.round((cycle.hours - cycle.paidHours) * 100) / 100,
      // Earlier windows: held back and still undecided.
      overCapBalance: overCapBalance && overCapBalance.amount > 0
        ? { hours: overCapBalance.hours, amount: overCapBalance.amount }
        : null,
      monthlyCap: pledge.terms.monthlyCap ?? null,
      stipendRate: pledge.terms.stipendRate,
      mode: pledge.terms.mode,
      cycleStart: from,
      cycleEnd: window.cycleEnd,
      missionNames: (pledge.missions ?? []).map((m: any) => m.name).filter(Boolean),
      missions: pledge.missions ?? [],
      costShare: pledge.terms.costShare,
      equityMultiplier: pledge.terms.equityMultiplier,
      equityCredit: lines.equityCredit,
      equityDebit: lines.equityDebit
    });
  }

  const confirmations = (data?.awaiting?.data ?? []).map((row: any) => {
    const a = row.attributes ?? {};
    return {
      paymentId: String(row.id),
      pledgeId: a.stipend_pledge?.data?.id ? String(a.stipend_pledge.data.id) : null,
      projectId: a.project?.data?.id ? String(a.project.data.id) : null,
      projectName: a.project?.data?.attributes?.projectName ?? '',
      funderId: a.funder?.data?.id ? String(a.funder.data.id) : null,
      funderName: a.funder?.data?.attributes?.username ?? '',
      funderPic: a.funder?.data?.attributes?.profilePic?.data?.attributes?.url ?? null,
      recipientId: userId,
      amount: Number(a.amount) || 0,
      hours: Number(a.hours) || 0,
      stipendRate: Number(a.stipendRate) || 0,
      mode: a.mode ?? 'equity',
      cycleStart: a.cycleStart ?? null,
      cycleEnd: a.cycleEnd ?? null,
      halukaId: a.haluka?.data?.id ? String(a.haluka.data.id) : null,
      // The mission the hours were worked on, and the exact equity the
      // confirmation moves. Confirming is the one act in this whole feature
      // that changes a percentage, and the card used to say so without saying
      // by how much (docs/inprogress/FIXES.md §12, §13).
      missionNames: (a.stipend_pledge?.data?.attributes?.mesimabetahaliches?.data ?? [])
        .map((m: any) => String(m.attributes?.name ?? ''))
        .filter(Boolean),
      missions: (a.stipend_pledge?.data?.attributes?.mesimabetahaliches?.data ?? []).map(
        (m: any) => ({ id: String(m.id), name: String(m.attributes?.name ?? '') })
      ),
      costShare: Number(a.costShare ?? 1),
      equityMultiplier: Number(a.equityMultiplier ?? 1),
      equityDebit: Number(a.equityDebit) || 0,
      equityCredit: Number(a.equityCredit) || 0
    };
  });

  /**
   * Cycles settled but not yet transferred — the same row for both sides, with
   * `side` saying which button this viewer gets ("I sent it" vs "it arrived").
   * The pair is deduped by id so a funder who is also somehow the recipient
   * never gets the card twice.
   */
  const seenTransfers = new Set<string>();
  const transfers: Array<Record<string, unknown>> = [];
  for (const row of [...(data?.owedOut?.data ?? []), ...(data?.owedIn?.data ?? [])] as any[]) {
    const id = String(row.id);
    if (seenTransfers.has(id)) continue;
    seenTransfers.add(id);
    const a = row.attributes ?? {};
    const funderId = a.funder?.data?.id ? String(a.funder.data.id) : null;
    const missions = (a.stipend_pledge?.data?.attributes?.mesimabetahaliches?.data ?? []).map(
      (m: any) => ({ id: String(m.id), name: String(m.attributes?.name ?? '') })
    );
    transfers.push({
      paymentId: id,
      pledgeId: a.stipend_pledge?.data?.id ? String(a.stipend_pledge.data.id) : null,
      projectId: a.project?.data?.id ? String(a.project.data.id) : null,
      projectName: a.project?.data?.attributes?.projectName ?? '',
      side: funderId === userId ? 'funder' : 'recipient',
      funderId,
      funderName: a.funder?.data?.attributes?.username ?? '',
      funderPic: a.funder?.data?.attributes?.profilePic?.data?.attributes?.url ?? null,
      recipientId: a.recipient?.data?.id ? String(a.recipient.data.id) : null,
      recipientName: a.recipient?.data?.attributes?.username ?? '',
      recipientPic: a.recipient?.data?.attributes?.profilePic?.data?.attributes?.url ?? null,
      amount: Number(a.amount) || 0,
      hours: Number(a.hours) || 0,
      stipendRate: Number(a.stipendRate) || 0,
      mode: a.mode ?? 'equity',
      cycleStart: a.cycleStart ?? null,
      cycleEnd: a.cycleEnd ?? null,
      halukaId: a.haluka?.data?.id ? String(a.haluka.data.id) : null,
      forumId: a.haluka?.data?.attributes?.forum?.data?.id
        ? String(a.haluka.data.attributes.forum.data.id)
        : null,
      senderconf: a.haluka?.data?.attributes?.senderconf === true,
      confirmed: a.haluka?.data?.attributes?.confirmed === true,
      missionNames: missions.map((m: any) => m.name).filter(Boolean),
      missions,
      costShare: Number(a.costShare ?? 1),
      equityMultiplier: Number(a.equityMultiplier ?? 1),
      equityCredit: Number(a.equityCredit) || 0,
      equityDebit: Number(a.equityDebit) || 0
    });
  }

  return {
    data: {
      payables,
      confirmations,
      accruals,
      transfers,
      funded: fundedPledges,
      received: receivedPledges,
      putAwayIn: await putAwayIn
    },
    updateStrategy: { type: 'none' as const }
  };
};

export const getStipendWorkConfig: ActionConfig = {
  key: 'getStipendWork',
  description:
    'Read-only. The current member’s stipend to-dos: cycles they owe as a funder (amount derived from approved hours), payments awaiting their confirmation as a recipient, transfers settled but not yet made, and their running pledges on both sides.',
  graphqlOperation: handler,
  paramSchema: {},
  authRules: [{ type: 'jwt', errorMessage: 'Must be logged in to read your stipends' }],
  updateStrategy: { type: 'none' }
};
