/**
 * Reading a stipend Decision back and applying the version on the table
 * (docs/done/PLAN_STIPEND.md §5, §6).
 *
 * Written once and called from two places — the explicit vote and the restime
 * clock — because "approved by everyone" and "nobody objected in time" must
 * produce byte-identical outcomes. That is the whole promise of silence-as-
 * consent; two implementations would eventually break it.
 */

import {
  dateField,
  enumField,
  fields,
  gqlStr,
  numField,
  run,
  strField,
  type Exec
} from '$lib/server/archive/gql.js';
import { normalizeTerms } from '$lib/stipend/computeStipendEquity.js';
import { quorumIds } from '$lib/server/stake/quorum';
import type { StipendTerms } from '$lib/stipend/types.js';
import { closeStipendDecision, type StipendDecisionKind, type Vot } from './decision.js';

// `advance` stays in the Strapi enum (dropping a deployed enum value is a
// migration, and rows may already carry it) but is no longer writable from
// here — see src/lib/stipend/ADVANCE_MODE.md.
const MODES = ['equity', 'gift'] as const;
const SCOPES = ['allMissions', 'selectedMissions', 'singleMission'] as const;
const RECOURSES = ['nonRecourse', 'personal'] as const;

function num(v: unknown): number | null {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export interface StipendDecisionRound extends StipendTerms {
  ordern: number;
  why: string | null;
  proposedById: string | null;
  zman: string | null;
}

export interface StipendDecision {
  id: string;
  kind: StipendDecisionKind;
  archived: boolean;
  decisionName: string;
  why: string | null;
  projectId: string | null;
  projectRestime: string | null;
  memberIds: string[];
  /**
   * A program dilutes partner rikmas too, so their members sign it
   * (PLAN_RIKMA_AS_PARTNER §2.1). Absent = the members (a pledge, fixtures).
   */
  quorumIds?: string[];
  funderId: string | null;
  recipientId: string | null;
  programId: string | null;
  pledgeId: string | null;
  rounds: StipendDecisionRound[];
  vots: Vot[];
  timegramaId: string | null;
  timegramaDate: string | null;
}

/** The round on the table = the highest `ordern`, not the newest row. */
export function standingRound(decision: StipendDecision): StipendDecisionRound {
  const rounds = [...decision.rounds].sort((a, b) => a.ordern - b.ordern);
  return rounds[rounds.length - 1];
}

export function standingOrder(decision: StipendDecision): number {
  return decision.rounds.reduce((max, r) => Math.max(max, r.ordern), 1);
}

/**
 * Who must sign this kind of proposal — derived, never stored.
 *
 * The funder is always in the list, whatever the kind: a stipend program is
 * rikma-wide, but the one member who ends up writing the cheque is not just
 * another voter in it.
 */
export function signerIds(decision: StipendDecision): string[] {
  const base =
    decision.kind === 'stipendPledge'
      ? ([decision.funderId, decision.recipientId].filter(Boolean).map(String) as string[])
      : (decision.quorumIds ?? decision.memberIds);
  return Array.from(
    new Set(decision.funderId ? [...base, String(decision.funderId)] : base)
  );
}

/**
 * Has the member who would actually pay signed the version on the table?
 *
 * Silence-as-consent is the rikma's rule for *proposals about the rikma*: not
 * answering a question about the logo, or about someone else's mission, is
 * fairly read as "fine by me". A stipend asks one named person to pay money
 * out of their own pocket every month, and there is no honest reading of their
 * silence as a commitment to do that. So this is the one place where the clock
 * cannot finish the job (PLAN_STIPEND §5) — everyone else may stay silent, the
 * funder has to sign.
 */
export function funderHasSigned(decision: StipendDecision): boolean {
  if (!decision.funderId) return true; // nobody named yet — nothing to withhold
  return signedIdsOn(decision, standingOrder(decision)).includes(String(decision.funderId));
}

export function signedIdsOn(decision: StipendDecision, order: number): string[] {
  return Array.from(
    new Set(
      decision.vots
        .filter((v) => Number(v.order) === order && v.what !== false)
        .map((v) => String(v.userId))
    )
  );
}

export async function fetchStipendDecision(
  exec: Exec,
  decisionId: string
): Promise<StipendDecision | null> {
  const data = await run(
    exec,
    `{ decision(id: ${gqlStr(decisionId)}) { data { id attributes {
      kind archived decisionName archWhy
      vots { what order zman users_permissions_user { data { id } } }
      negostip {
        ordern why zman mode costShare equityMultiplier stipendRate monthlyCap
        totalCap noticeCycles revenueTrigger recourse scope start end cycleSize
        proposedBy { data { id } }
      }
      stipFunder { data { id } }
      stipRecipient { data { id } }
      stipendProgram { data { id } }
      stipendPledge { data { id } }
      timegrama { data { id attributes { date done } } }
      projects { data { id attributes { restime user_1s { data { id } } } } }
    } } } }`,
    'fetchStipendDecision'
  );

  const d = data?.decision?.data;
  if (!d) return null;
  const a = d.attributes ?? {};
  if (a.kind !== 'stipendProgram' && a.kind !== 'stipendPledge') return null;

  const project = a.projects?.data?.[0];
  const memberIds: string[] = (project?.attributes?.user_1s?.data ?? []).map((u: any) => String(u.id));
  const quorum = await quorumIds(exec, project?.id ?? null, memberIds, a.kind);
  const rounds: StipendDecisionRound[] = (a.negostip ?? []).map((r: any) => {
    const t = normalizeTerms({
      mode: r.mode,
      costShare: num(r.costShare) ?? undefined,
      equityMultiplier: num(r.equityMultiplier) ?? undefined,
      stipendRate: num(r.stipendRate) ?? undefined,
      monthlyCap: num(r.monthlyCap),
      totalCap: num(r.totalCap),
      noticeCycles: num(r.noticeCycles),
      revenueTrigger: num(r.revenueTrigger),
      recourse: r.recourse ?? undefined,
      scope: r.scope ?? undefined,
      start: r.start ?? null,
      end: r.end ?? null,
      cycleSize: num(r.cycleSize)
    });
    return {
      ...t,
      ordern: num(r.ordern) ?? 1,
      why: r.why ?? null,
      proposedById: r.proposedBy?.data?.id ? String(r.proposedBy.data.id) : null,
      zman: r.zman ?? null
    };
  });

  return {
    id: String(d.id),
    kind: a.kind,
    archived: a.archived === true,
    decisionName: String(a.decisionName ?? ''),
    why: a.archWhy ?? null,
    projectId: project?.id ? String(project.id) : null,
    projectRestime: project?.attributes?.restime ?? null,
    memberIds,
    quorumIds: quorum,
    funderId: a.stipFunder?.data?.id ? String(a.stipFunder.data.id) : null,
    recipientId: a.stipRecipient?.data?.id ? String(a.stipRecipient.data.id) : null,
    programId: a.stipendProgram?.data?.id ? String(a.stipendProgram.data.id) : null,
    pledgeId: a.stipendPledge?.data?.id ? String(a.stipendPledge.data.id) : null,
    rounds: rounds.length > 0 ? rounds : [{ ...normalizeTerms({}), ordern: 1, why: null, proposedById: null, zman: null }],
    vots: (a.vots ?? []).map((v: any) => ({
      userId: String(v.users_permissions_user?.data?.id ?? ''),
      order: num(v.order) ?? 1,
      what: v.what !== false,
      zman: v.zman ?? undefined
    })),
    timegramaId: a.timegrama?.data?.id ? String(a.timegrama.data.id) : null,
    timegramaDate: a.timegrama?.data?.attributes?.date ?? null
  };
}

/**
 * The terms both collections carry — the envelope itself.
 *
 * `stipend-program` holds only the policy (PLAN_STIPEND §13): mode, the two
 * knobs, the rate and the budget. Anything about *how one commitment ends* —
 * `noticeCycles`, `recourse`, `cycleSize` — lives on the pledge, because that
 * is what actually runs on a cycle and what actually gets stopped.
 */
function envelopeFields(terms: StipendTerms): Array<string | null> {
  return [
    enumField('mode', terms.mode, MODES),
    numField('costShare', terms.costShare),
    numField('equityMultiplier', terms.equityMultiplier),
    numField('stipendRate', terms.stipendRate),
    numField('monthlyCap', terms.monthlyCap),
    numField('totalCap', terms.totalCap),
    numField('revenueTrigger', terms.revenueTrigger),
    enumField('scope', terms.scope, SCOPES),
    dateField('start', terms.start),
    dateField('end', terms.end)
  ];
}

/**
 * The pledge's own fields: the envelope plus the ending.
 *
 * Sending these to `createStipendProgram` is not a no-op — Strapi rejects the
 * whole mutation with "Field \"noticeCycles\" is not defined by type
 * \"StipendProgramInput\"", so a programme that every member had already
 * approved died at maturation and could never become active.
 */
function termFields(terms: StipendTerms): Array<string | null> {
  return [
    ...envelopeFields(terms),
    numField('noticeCycles', terms.noticeCycles),
    enumField('recourse', terms.recourse, RECOURSES),
    numField('cycleSize', terms.cycleSize)
  ];
}

export interface AppliedStipend {
  kind: StipendDecisionKind;
  programId: string | null;
  pledgeId: string | null;
  mashabetahalichId: string | null;
  terms: StipendTerms;
}

/**
 * Apply the standing version: the pledge / program row comes into existence
 * (or is updated in place, when the proposal amended an existing one) and the
 * decision closes.
 *
 * The pledge also gets its engine — a recurring `mashabetahalich` at the
 * stipend rate. That is deliberate reuse: cycles, dormancy, "stop at the end
 * of the cycle" and the whole archival negotiation already work on it, so the
 * stipend inherits an ending it never had to invent.
 */
export async function applyStandingStipend(
  exec: Exec,
  decision: StipendDecision,
  opts: { missionIds?: string[]; matbeaId?: string | null; fundedBy?: string | null } = {}
): Promise<AppliedStipend> {
  // The one gate both callers share, so neither can skip it: no stipend takes
  // effect until the funder has signed the version on the table. The explicit
  // vote reaches this line only when every signer signed (the funder among
  // them); the restime clock has to check, and stop.
  if (!funderHasSigned(decision)) {
    throw new Error(
      'This stipend cannot be approved until the funder signs it — paying is not something silence agrees to'
    );
  }
  const round = standingRound(decision);
  const terms: StipendTerms = normalizeTerms(round);
  const nowISO = new Date().toISOString();

  if (decision.kind === 'stipendProgram') {
    const programId = await upsertProgram(exec, decision, terms, nowISO, opts.matbeaId ?? null);

    // A program proposed *for* a named person — or for one named open mission —
    // carries the concrete pledge on the same decision, and the rikma just voted
    // on both: the dilution and what it buys. Activating the envelope without
    // the commitment inside it would leave an approved budget and no stipend.
    let pledgeId: string | null = null;
    let mashabetahalichId: string | null = null;
    if (decision.pledgeId || (decision.recipientId && decision.funderId)) {
      const applied = await upsertPledge(
        exec,
        { ...decision, programId },
        terms,
        nowISO,
        opts
      );
      pledgeId = applied.pledgeId;
      mashabetahalichId = applied.mashabetahalichId;
    }

    await closeStipendDecision(exec, decision.id, decision.timegramaId);
    return { kind: decision.kind, programId, pledgeId, mashabetahalichId, terms };
  }

  const { pledgeId, mashabetahalichId } = await upsertPledge(exec, decision, terms, nowISO, opts);
  await closeStipendDecision(exec, decision.id, decision.timegramaId);
  return { kind: decision.kind, programId: decision.programId, pledgeId, mashabetahalichId, terms };
}

async function upsertProgram(
  exec: Exec,
  decision: StipendDecision,
  terms: StipendTerms,
  nowISO: string,
  matbeaId: string | null
): Promise<string | null> {
  const common = fields(
    ...envelopeFields(terms),
    strField('name', decision.decisionName),
    strField('descrip', decision.why),
    'status: active',
    decision.funderId ? strField('funder', decision.funderId) : 'seekingFunder: true',
    matbeaId ? strField('matbea', matbeaId) : null
  );

  if (decision.programId) {
    await run(
      exec,
      `mutation { updateStipendProgram(id: ${gqlStr(decision.programId)}, data: { ${common} }) { data { id } } }`,
      'updateProgram'
    );
    return decision.programId;
  }

  const created = await run(
    exec,
    `mutation { createStipendProgram(data: { ${fields(
      common,
      decision.projectId ? strField('project', decision.projectId) : null,
      strField('proposedBy', decision.rounds[0]?.proposedById),
      dateField('publishedAt', nowISO)
    )} }) { data { id } } }`,
    'createProgram'
  );
  const programId = created?.createStipendProgram?.data?.id
    ? String(created.createStipendProgram.data.id)
    : null;
  if (programId) {
    await run(
      exec,
      `mutation { updateDecision(id: ${gqlStr(decision.id)}, data: { stipendProgram: ${gqlStr(programId)} }) { data { id } } }`,
      'linkProgramToDecision'
    ).catch((e) => console.warn('[stipend] linking program to decision failed (non-fatal):', e));
  }
  return programId;
}

async function upsertPledge(
  exec: Exec,
  decision: StipendDecision,
  terms: StipendTerms,
  nowISO: string,
  opts: { missionIds?: string[]; matbeaId?: string | null }
): Promise<{ pledgeId: string | null; mashabetahalichId: string | null }> {
  const missionIds = opts.missionIds ?? [];
  // A stipend on an **open** mission has nobody to pay yet. The rikma has
  // approved the terms, so the pledge is real — but it stays `proposed` until
  // someone takes the mission and becomes its recipient (fromMission.ts).
  // An `active` pledge with no recipient would enter the monthly settlement
  // against nobody.
  const hasTaker = !!decision.recipientId;
  const common = fields(
    ...termFields(terms),
    hasTaker ? 'status: active' : 'status: proposed',
    strField('descrip', decision.why),
    decision.funderId ? strField('funder', decision.funderId) : null,
    decision.recipientId ? strField('recipient', decision.recipientId) : null,
    decision.programId ? strField('stipend_program', decision.programId) : null,
    opts.matbeaId ? strField('matbea', opts.matbeaId) : null,
    missionIds.length > 0
      ? `mesimabetahaliches: [${missionIds.map((m) => gqlStr(m)).join(', ')}]`
      : null
  );

  let pledgeId = decision.pledgeId;
  if (pledgeId) {
    await run(
      exec,
      `mutation { updateStipendPledge(id: ${gqlStr(pledgeId)}, data: { ${common} }) { data { id } } }`,
      'updatePledge'
    );
  } else {
    const created = await run(
      exec,
      `mutation { createStipendPledge(data: { ${fields(
        common,
        decision.projectId ? strField('project', decision.projectId) : null,
        strField('proposedBy', decision.rounds[0]?.proposedById),
        dateField('start', terms.start ?? nowISO),
        dateField('publishedAt', nowISO)
      )} }) { data { id } } }`,
      'createPledge'
    );
    pledgeId = created?.createStipendPledge?.data?.id
      ? String(created.createStipendPledge.data.id)
      : null;
    if (pledgeId) {
      await run(
        exec,
        `mutation { updateDecision(id: ${gqlStr(decision.id)}, data: { stipendPledge: ${gqlStr(pledgeId)} }) { data { id } } }`,
        'linkPledgeToDecision'
      ).catch((e) => console.warn('[stipend] linking pledge to decision failed (non-fatal):', e));
    }
  }
  if (!pledgeId) return { pledgeId: null, mashabetahalichId: null };
  // No taker, no cycles to run yet — the engine is created when the mission is
  // taken, together with the recipient.
  if (!hasTaker) return { pledgeId, mashabetahalichId: null };

  // The engine. Ending the stipend is `proposeObjectArchive` on this row, with
  // `endOfCycle` scheduling `archiveEffectiveFrom` — no bespoke stop flow.
  const mashabetahalichId = await ensurePledgeEngine(exec, {
    pledgeId,
    projectId: decision.projectId,
    funderId: decision.funderId,
    name: decision.decisionName,
    why: decision.why,
    terms,
    nowISO
  });
  return { pledgeId, mashabetahalichId };
}

/**
 * The pledge's life-cycle carrier, created or refreshed.
 *
 * Exported because the funder is not always known when the pledge matures: a
 * rikma that recruited its funder through `publishStipendFundingRequest` only
 * learns who they are when the request is taken, and the binding that happens
 * then (./bindFunder.ts) has to be able to build the same engine the decision
 * path builds — same `isStipend` marking, same fields — rather than letting the
 * ordinary recurring-resource path build a different one beside it.
 */
export async function ensurePledgeEngine(
  exec: Exec,
  args: {
    pledgeId: string;
    projectId: string | null;
    funderId: string | null;
    name: string;
    why?: string | null;
    terms: StipendTerms;
    nowISO?: string;
  }
): Promise<string | null> {
  const { pledgeId, terms } = args;
  const nowISO = args.nowISO ?? new Date().toISOString();
  const existing = await run(
    exec,
    `{ stipendPledge(id: ${gqlStr(pledgeId)}) { data { attributes { mashabetahalich { data { id } } } } } }`,
    'readEngine'
  ).catch(() => null);
  const current = existing?.stipendPledge?.data?.attributes?.mashabetahalich?.data?.id;

  const engineFields = fields(
    strField('name', args.name),
    strField('descrip', args.why ?? null),
    'recurring: true',
    'unit: hour',
    'kindOf: monthly',
    'status_mashab: active',
    'lifecycle: active',
    // Marks it as a life-cycle carrier rather than a resource the rikma bought:
    // the monthly sweep and the equity preview both skip it, because the money's
    // effect on the books is the stipend-payment row and nothing else.
    'isStipend: true',
    numField('pricePerUnit', terms.stipendRate),
    numField('cycleSize', terms.cycleSize),
    dateField('start', terms.start ?? nowISO),
    dateField('end', terms.end)
  );

  if (current) {
    await run(
      exec,
      `mutation { updateMashabetahalich(id: ${gqlStr(String(current))}, data: { ${engineFields} }) { data { id } } }`,
      'updateEngine'
    ).catch((e) => console.warn('[stipend] updating the pledge engine failed (non-fatal):', e));
    return String(current);
  }

  try {
    const created = await run(
      exec,
      `mutation { createMashabetahalich(data: { ${fields(
        engineFields,
        args.projectId ? strField('project', args.projectId) : null,
        args.funderId ? strField('users_permissions_user', args.funderId) : null,
        dateField('publishedAt', nowISO)
      )} }) { data { id } } }`,
      'createEngine'
    );
    const engineId = created?.createMashabetahalich?.data?.id
      ? String(created.createMashabetahalich.data.id)
      : null;
    if (engineId) {
      await run(
        exec,
        `mutation { updateStipendPledge(id: ${gqlStr(pledgeId)}, data: { mashabetahalich: ${gqlStr(engineId)} }) { data { id } } }`,
        'linkEngine'
      );
    }
    return engineId;
  } catch (e) {
    // A pledge without its engine still pays out; it just loses the automatic
    // cycle/dormancy machinery. Better than losing the agreement.
    console.warn('[stipend] creating the pledge engine failed (non-fatal):', e);
    return null;
  }
}
