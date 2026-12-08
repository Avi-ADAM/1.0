/**
 * Shared Strapi steps when a resource-share Askm is fully approved
 * (finalizeAskmAcceptance solo/allVoted, or solo-member createMashaabimRequest).
 */

import { cycleWindowIso, normalizeCycleSize } from '$lib/recurring/recurringPlan.js';
import { backfillOwner, normalizeBackfill } from '$lib/recurring/backfill';
import { settleBackfill, votsFromRequest } from '$lib/server/recurring/settleBackfill';
import { bestEffort } from '$lib/server/resources/bookingStore.js';
import { openGrantBooking } from '$lib/server/resources/grantBooking.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { bindStipendFunder, readStipendRequest } from '$lib/server/stipend/bindFunder.js';
import { loadOfferDeal, fillOfferIntoDeal } from '$lib/server/deal/offerDeal.js';
import { ensureAcceptanceMaap, type AcceptanceMaapResult } from '$lib/server/resources/acceptanceMaap';

type StrapiExecutor = {
  execute: (
    queryId: string,
    variables: Record<string, unknown>,
    userJwt?: string,
    fetchFn?: typeof globalThis.fetch
  ) => Promise<unknown>;
};

type AcceptContext = {
  jwt?: string;
  fetch?: typeof globalThis.fetch;
  userId: string | number;
};

export type RunResourceAskmAcceptanceParams = {
  askmId: string;
  openMashaabimId: string;
  projectId: string;
  spId: string;
  missionName: string;
  /** User who offered the resource (SP owner / askm requester). */
  acceptedUserId: string;
  /** The rikma's members before this acceptance — pass the DB's list, it is written back whole. */
  existingMemberIds: string[];
  /**
   * The askm's vots to archive with. finalizeAskmAcceptance passes the DB's rows
   * with the approver's yes already merged at the standing round
   * (nego/candidacyVote.ts); rows keep their `order`.
   */
  existingVotes?: unknown[];
  /** When Askm was created with archived=true + vots already set. */
  skipAskmArchive?: boolean;
};

/**
 * Rows as the vots component takes them. `order` (and ide/zman/why) used to be
 * dropped here, so archiving rewrote every vote of a renegotiated askm onto
 * round 0 — the record of who signed which version was lost at the moment it
 * mattered most.
 */
function normalizeVotes(existingVotes: unknown[]) {
  return existingVotes.map((v: any) => {
    const row: Record<string, unknown> = {
      what: v.what ?? true,
      users_permissions_user:
        v.users_permissions_user?.data?.id ??
        v.users_permissions_user?.id ??
        v.users_permissions_user,
      order: Number(v.order ?? 0),
    };
    if (v.ide != null && !Number.isNaN(Number.parseInt(String(v.ide), 10))) {
      row.ide = Number.parseInt(String(v.ide), 10);
    }
    if (v.zman) row.zman = v.zman;
    if (v.why) row.why = v.why;
    return row;
  });
}

/**
 * When the approved resource is a recurring expense, spin up the mashabetahalich
 * engine on approval: create it active, assign the responsible user, configure it
 * from the resource's final (possibly negotiated) terms, and turn the freshly
 * created acceptance Maap into cycle #1.
 *
 * The terms come from whichever record the rikma actually used: a Pmash in a
 * multi-member rikma, or the OpenMashaabim itself in a solo one — a solo creator
 * can publish a recurring need to the community too, and it must get the same
 * engine when someone takes it on. No-op for non-recurring resources, including
 * ones negotiated from recurring → false (both lookups require recurring: true).
 */
export async function activateRecurringEngine(
  strapi: StrapiExecutor,
  context: AcceptContext,
  args: {
    projectId: string;
    resourceName: string;
    acceptedUserId: string;
    maapId?: string;
    /** Solo-rikma fallback source when no recurring Pmash matches. */
    openMashaabimId?: string;
    /**
     * The signatures that approved taking the resource on (the askm's vots).
     * Stamped on any past cycles; the request's own list is the fallback.
     */
    vots?: unknown[];
  }
): Promise<void> {
  const { projectId, resourceName, acceptedUserId, maapId, openMashaabimId, vots } = args;
  if (!resourceName) return;

  const res: any = await strapi.execute(
    'mrGetPmashRecurringTerms',
    { pid: projectId, name: resourceName },
    context.jwt,
    context.fetch
  );
  let pmash = res?.data?.pmashes?.data?.[0] ?? null;
  let termsFromPmash = Boolean(pmash);

  if (!pmash && openMashaabimId) {
    const omRes: any = await strapi.execute(
      'mrGetOpenMashaabimRecurringTerms',
      { id: String(openMashaabimId) },
      context.jwt,
      context.fetch
    );
    const om = omRes?.data?.openMashaabim?.data;
    // Read by id, so filter on recurring here rather than in the query.
    if (om?.attributes?.recurring === true) {
      pmash = om;
      termsFromPmash = false;
    }
  }

  if (!pmash) return; // not recurring (or negotiated off) → nothing to do

  const pm = pmash.attributes ?? {};
  const kindOf = pm.kindOf === 'yearly' ? 'yearly' : 'monthly';
  const unit: 'month' | 'year' = kindOf === 'yearly' ? 'year' : 'month';
  const negEasy = Number(pm.easy) || 0;
  const negPrice = Number(pm.price) || 0;
  const pricePerUnit = negEasy > 0 ? negEasy : negPrice;
  const cycleSize = normalizeCycleSize(pm.cycleSize);
  const mashaabimId = pm.mashaabim?.data?.id;
  const now = new Date();

  const createRes: any = await strapi.execute(
    'mrCreateMashabetahalich',
    {
      data: {
        name: resourceName,
        project: projectId,
        users_permissions_user: acceptedUserId,
        // Only a real Pmash may be linked — Mashabetahalich has no
        // open_mashaabim relation, so the solo path simply carries none.
        ...(termsFromPmash ? { pmash: pmash.id } : {}),
        ...(mashaabimId ? { mashaabim: mashaabimId } : {}),
        kindOf,
        unit,
        status_mashab: 'active',
        recurring: true,
        cycleSize,
        pricePerUnit,
        ...(pm.sqadualed ? { start: pm.sqadualed } : { start: now.toISOString() }),
        ...(pm.sqadualedf ? { end: pm.sqadualedf } : {}),
        finnished: false,
        publishedAt: now.toISOString(),
      },
    },
    context.jwt,
    context.fetch
  );
  const mashId = createRes?.data?.createMashabetahalich?.data?.id;
  if (!mashId || !maapId) return;

  // Past cycles the creator entered when proposing the resource
  // (src/lib/recurring/backfill.ts). The rikma signed them with the request, so
  // they settle now with the request's own signatures. Read against the agreed
  // start — a counter that moved it later drops the months before it. They are
  // a claim about what one named member paid, so they count only when that
  // member is the one taking the resource on: the proposer of a self-proposal,
  // or the member an OpenMashaabim was offered to.
  const claimedFor = termsFromPmash ? pm.selfProposalUser?.data?.id : backfillOwner(pm.backfill);
  const pastCycles =
    claimedFor && String(claimedFor) === String(acceptedUserId)
      ? normalizeBackfill(pm.backfill, { unit, anchor: pm.sqadualed, size: cycleSize, now })
      : [];
  let settledPast = 0;
  if (pastCycles.length > 0) {
    try {
      settledPast = await settleBackfill(
        strapi,
        { jwt: context.jwt, fetch: context.fetch },
        {
          projectId,
          mashId: String(mashId),
          mashAttrs: {
            name: resourceName,
            kindOf,
            pricePerUnit,
            users_permissions_user: { data: { id: String(acceptedUserId) } }
          },
          name: resourceName,
          cycles: pastCycles,
          vots: votsFromRequest(vots && vots.length > 0 ? vots : pm.users),
          confirmedBy: String(acceptedUserId),
          now
        }
      );
    } catch (e) {
      // The engine and the months already written stand; the live cycle still
      // has to open, or the resource has no card at all.
      console.error('activateRecurringEngine: settling past cycles failed', e);
    }
  }

  const startAnchor = pm.sqadualed ? new Date(pm.sqadualed) : now;
  const { cycleStart, cycleEnd } = cycleWindowIso(unit, startAnchor, cycleSize, now);
  // Turn the acceptance Maap into cycle #1. Leave quantityDelivered unset (null):
  // the responsible user must still report the actual spend for this first month
  // before the rest of the project can approve it. pricePerUnit (on the engine)
  // is the planned preview only.
  await strapi.execute(
    'mrUpdateCycleMaap',
    {
      id: maapId,
      data: {
        mashabetahalich: mashId,
        cycleIndex: settledPast + 1,
        cycleStart,
        cycleEnd,
        publishedAt: now.toISOString(),
      },
    },
    context.jwt,
    context.fetch
  );

  // Attach a Timegrama (deadline) to cycle #1 so it auto-approves once the
  // governance window elapses, and a counter-offer can reset the clock.
  try {
    const restimeRes: any = await strapi.execute(
      'mrGetProjectRestime',
      { pid: projectId },
      context.jwt,
      context.fetch
    );
    const restime: string =
      restimeRes?.data?.project?.data?.attributes?.restime ?? 'feh';
    const RESTIME_HOURS: Record<string, number> = { feh: 48, sth: 72, nsh: 96, sevend: 168 };
    const deadline = new Date(now.getTime() + (RESTIME_HOURS[restime] ?? 48) * 3600000);
    const tgRes: any = await strapi.execute(
      'mrCreateCycleTimegrama',
      { date: deadline.toISOString(), maapId },
      context.jwt,
      context.fetch
    );
    const tgId = tgRes?.data?.createTimegrama?.data?.id;
    if (tgId) {
      await strapi.execute(
        'mrLinkMaapTimegrama',
        { id: maapId, timegrama: tgId },
        context.jwt,
        context.fetch
      );
    }
  } catch (e) {
    console.error('activateRecurringEngine: failed to attach timegrama', e);
  }
}

export async function runResourceAskmAcceptance(
  strapi: StrapiExecutor,
  context: AcceptContext,
  params: RunResourceAskmAcceptanceParams
): Promise<AcceptanceMaapResult> {
  const {
    askmId,
    openMashaabimId,
    projectId,
    spId,
    missionName,
    acceptedUserId,
    existingMemberIds,
    existingVotes = [],
    skipAskmArchive = false,
  } = params;

  const now = new Date();
  const jwt = context.jwt;
  const fetchFn = context.fetch;
  const newnew = !existingMemberIds.map(String).includes(String(acceptedUserId));

  // If the candidate negotiated parallel terms, flow the latest proposed round
  // onto the (about-to-be-archived) open resource so the Maap + downstream
  // materialization use the agreed values rather than the rikma baseline.
  // Best-effort: a plain "agree" (no rounds) keeps the baseline terms.
  try {
    const roundsRes: any = await strapi.execute(
      'getAskmNegoRounds',
      { id: String(askmId) },
      jwt,
      fetchFn
    );
    const rounds = roundsRes?.data?.askm?.data?.attributes?.nego_mashes?.data ?? [];
    const latest = rounds[0]?.attributes; // sorted ordern:desc → [0] is the latest round
    if (latest) {
      const data: Record<string, any> = {};
      if (latest.name != null) data.name = latest.name;
      if (latest.descrip != null) data.descrip = latest.descrip;
      if (latest.spnot != null) data.spnot = latest.spnot;
      if (latest.easy != null) data.easy = latest.easy;
      if (latest.hm != null) data.hm = latest.hm;
      if (latest.price != null) data.price = latest.price;
      if (latest.kindOf != null) data.kindOf = latest.kindOf;
      if (latest.sqadualed != null) data.sqadualed = latest.sqadualed;
      if (latest.sqadualedf != null) data.sqadualedf = latest.sqadualedf;
      if (latest.linkto != null) data.linkto = latest.linkto;
      if (Object.keys(data).length > 0) {
        await strapi.execute(
          'applyRoundToOpenMashaabim',
          { id: String(openMashaabimId), data },
          jwt,
          fetchFn
        );
      }
    }
  } catch {
    /* negotiated terms are best-effort; baseline materialization still works */
  }

  // A gap of a customer's deal (QA C-19) — read after the agreed round was written onto
  // the open resource, so its hm/price are the terms everyone signed. The gate that let
  // this run already required the customer's yes; this read only feeds the deal.
  const run = (qid: string, vars: Record<string, unknown>) => strapi.execute(qid, vars, jwt, fetchFn);
  const offerDeal = await loadOfferDeal(run, 'resource', String(openMashaabimId)).catch((e: unknown) => {
    console.error('runResourceAskmAcceptance: could not read the deal of the resource', e);
    return null;
  });

  // One acceptance maap per resource and giver, however many callers race here
  // (the silence clock, the last member's yes, a second clock of the same askm).
  // The one that finds it already there stops: the first caller owns the rest.
  const { maapId, reused } = await ensureAcceptanceMaap(run, {
    projectId,
    spId,
    openMashaabimId,
    name: missionName,
    publishedAt: now.toISOString(),
  });
  if (reused) return { maapId, reused: true };

  if (offerDeal && maapId) {
    await fillOfferIntoDeal(run, offerDeal, {
      takerId: String(acceptedUserId),
      amount: offerDeal.offerAmount,
      unitPrice: offerDeal.offerUnitPrice,
    });
  }

  const archiveRes: any = await strapi.execute(
    '131archiveOpenMashaabim',
    { id: openMashaabimId },
    jwt,
    fetchFn
  );

  // Archive the other (losing) candidates' askms on this open resource so their
  // offers can no longer be voted on. Mirrors the mission-side sibling-archive.
  const siblingAskms: any[] =
    archiveRes?.data?.updateOpenMashaabim?.data?.attributes?.askms?.data ?? [];
  for (const sib of siblingAskms) {
    if (String(sib.id) === String(askmId)) continue;
    try {
      await strapi.execute('131bArchiveAskm', { id: String(sib.id) }, jwt, fetchFn);
    } catch (e) {
      console.error('runResourceAskmAcceptance: failed to archive sibling askm', sib.id, e);
    }
  }

  // A stipend funding request is not a resource the rikma buys — it is a
  // partner taking on the pledges (PLAN_STIPEND §12.2). Binding them to the
  // programme *replaces* the recurring-resource engine: leaving both would ask
  // the funder for a typed monthly amount on one card while the derived one
  // waits on another, and approving the typed one would credit them a Rikmash
  // for money the stipend ledger already credits.
  const exec = execFromContext(context);
  const stipendRequest = await readStipendRequest(exec, String(openMashaabimId)).catch(() => ({
    isStipendRequest: false,
    programId: null,
  }));
  if (stipendRequest.isStipendRequest) {
    await bindStipendFunder(exec, {
      openMashaabimId: String(openMashaabimId),
      funderId: String(acceptedUserId),
      programId: stipendRequest.programId,
    }).catch((e) => {
      // An unbound funder is a stipend still looking for one — a state the
      // system shows. Undoing the acceptance over it would be worse.
      console.error('runResourceAskmAcceptance: binding the stipend funder failed', e);
      return null;
    });
    // The acceptance Maap has done its job as the record of who took it. Left
    // open it asks the rikma to approve a delivery that has not happened and
    // turns into a Rikmash when they do.
    if (maapId) {
      await strapi
        .execute('mrUpdateCycleMaap', { id: maapId, data: { archived: true } }, jwt, fetchFn)
        .catch((e: unknown) =>
          console.error('runResourceAskmAcceptance: closing the stipend acceptance maap failed', e)
        );
    }
  } else {
    // Recurring expense? Activate the draft engine and make this Maap cycle #1.
    // The open resource was just archived, but the lookup reads it by id, so a
    // solo rikma's recurring OpenMashaabim still yields its terms.
    await activateRecurringEngine(strapi, context, {
      projectId,
      resourceName: missionName,
      acceptedUserId,
      maapId,
      openMashaabimId,
      vots: existingVotes,
    });
  }

  // Record the grant on the booking ledger. This is the *only* live record a
  // non-recurring grant gets — `activateRecurringEngine` above builds an engine
  // for monthly/yearly resources and nothing at all for a `rent`, which is why
  // today nothing can answer "taken until when" for a rental.
  await bestEffort('askmAcceptance', () =>
    openGrantBooking(execFromContext(context), {
      spId,
      projectId,
      openMashaabimId,
      maapId,
      ownerId: acceptedUserId,
      note: missionName,
      strapi,
      context,
    })
  );

  if (newnew) {
    await strapi.execute(
      '75createWelcomeTop',
      { userId: acceptedUserId, projectId, publishedAt: now.toISOString() },
      jwt,
      fetchFn
    );
    const newMemberIds = [...existingMemberIds.map(String), String(acceptedUserId)];
    await strapi.execute(
      '74addUserToProject',
      { projectId, userIds: newMemberIds },
      jwt,
      fetchFn
    );
  }

  if (!skipAskmArchive) {
    const existingVots = normalizeVotes(existingVotes);
    // The approver's yes, unless it is already in the list (finalizeAskmAcceptance
    // merges it at the standing round before calling) — a second row would count twice.
    const me = String(context.userId);
    const standing = existingVots.reduce((mx, v) => Math.max(mx, Number(v.order ?? 0)), 0);
    const hasMine = existingVots.some(
      (v) => String(v.users_permissions_user) === me && Number(v.order ?? 0) === standing && v.what === true
    );
    const allVots = hasMine
      ? existingVots
      : [...existingVots, { what: true, users_permissions_user: me, order: standing }];
    await strapi.execute(
      '132archiveAskmWithVotes',
      { id: askmId, vots: allVots },
      jwt,
      fetchFn
    );
  }

  return { maapId, reused: false };
}

export async function resolveOpenMashaabimName(
  strapi: StrapiExecutor,
  context: AcceptContext,
  openMashaabimId: string,
  providedName?: string
): Promise<string> {
  const trimmed = providedName?.trim();
  if (trimmed) return trimmed;

  const res: any = await strapi.execute(
    '50GetOpenMashaabimById',
    { id: openMashaabimId },
    context.jwt,
    context.fetch
  );
  return res?.data?.openMashaabim?.data?.attributes?.name ?? 'משאב';
}
