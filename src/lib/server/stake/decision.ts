/**
 * The `rikmaStake` Decision (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §2.2).
 *
 * One decision, two publics: everyone who signs the host's value decisions and
 * everyone who signs the partner's. Rounds ride `negoarch` (`mode: keep`), votes
 * ride `vots` with `order` = round and `via_project` naming the partner rikma a
 * signer comes through (display only). The clock is the longer of the two
 * rikmas' restime — the partner members' first contact with the host.
 */
import { calcDeadlineMs } from '$lib/server/actions/configs/actionUtils.js';
import { dateField, enumField, fields, gqlStr, numField, run, strField, type Exec } from '$lib/server/archive/gql.js';
import { stakeEntryRestimeMs, stakeEntrySigners, type Signer } from '$lib/stake/signers';
import {
  STAKE_KINDS,
  normalizeStakeTerms,
  signedOn,
  standingRound,
  type StakeRound,
  type StakeTerms,
  type StakeVot
} from '$lib/stake/terms';
import { loadProjects, loadStakeEdges, membersOfMap, type ProjectBrief } from './graph';

export type StakeDecision = {
  decisionId: string;
  archived: boolean;
  decisionName: string;
  stakeId: string | null;
  stakeStatus: string | null;
  hostId: string;
  partnerId: string;
  rounds: StakeRound[];
  vots: StakeVot[];
  timegramaId: string | null;
  timegramaDone: boolean;
};

export function roundFragment(round: StakeRound, zman: string): string {
  const t = normalizeStakeTerms(round);
  return `{ ${fields(
    numField('ordern', round.ordern),
    'mode: keep',
    strField('why', round.why),
    strField('proposedBy', round.proposedById),
    dateField('zman', round.zman ?? zman),
    strField('name', t.name),
    strField('descrip', t.descrip),
    numField('hm', t.hm),
    numField('price', t.price),
    enumField('kindOf', t.kindOf, STAKE_KINDS),
    dateField('sqadualed', t.start),
    dateField('sqadualedf', t.end)
  )} }`;
}

export function votsFragment(vots: readonly StakeVot[]): string {
  return vots
    .map(
      (v) =>
        `{ ${fields(
          `what: ${v.what !== false}`,
          strField('users_permissions_user', v.userId),
          numField('order', v.order),
          numField('ide', parseInt(String(v.userId), 10)),
          dateField('zman', v.zman ?? new Date().toISOString()),
          strField('via_project', v.viaProject)
        )} }`
    )
    .join(', ');
}

export async function fetchStakeDecision(exec: Exec, decisionId: string): Promise<StakeDecision | null> {
  const data = await run(
    exec,
    `{ decision(id: ${gqlStr(decisionId)}) { data { id attributes {
      kind archived decisionName
      vots { what order zman users_permissions_user { data { id } } via_project { data { id } } }
      negoarch { ordern why zman name descrip hm price kindOf sqadualed sqadualedf proposedBy { data { id } } }
      timegrama { data { id attributes { done } } }
      rikma_stake { data { id attributes { status host { data { id } } partner { data { id } } } } }
    } } } }`,
    'fetchStakeDecision'
  );
  const d = data?.decision?.data;
  if (!d) return null;
  const a = d.attributes ?? {};
  if (a.kind !== 'rikmaStake') return null;
  const stake = a.rikma_stake?.data;
  const hostId = stake?.attributes?.host?.data?.id;
  const partnerId = stake?.attributes?.partner?.data?.id;
  if (hostId == null || partnerId == null) return null;

  return {
    decisionId: String(d.id),
    archived: a.archived === true,
    decisionName: a.decisionName ?? '',
    stakeId: stake?.id ? String(stake.id) : null,
    stakeStatus: stake?.attributes?.status ?? null,
    hostId: String(hostId),
    partnerId: String(partnerId),
    rounds: (a.negoarch ?? []).map(
      (r: any): StakeRound => ({
        ...normalizeStakeTerms({
          name: r.name,
          descrip: r.descrip,
          kindOf: r.kindOf,
          price: r.price,
          hm: r.hm,
          start: r.sqadualed,
          end: r.sqadualedf
        }),
        ordern: Number(r.ordern) || 1,
        why: r.why ?? null,
        proposedById: r.proposedBy?.data?.id ? String(r.proposedBy.data.id) : null,
        zman: r.zman ?? null
      })
    ),
    vots: (a.vots ?? [])
      .map((v: any) => ({
        userId: String(v.users_permissions_user?.data?.id ?? ''),
        order: Number(v.order) || 1,
        what: v.what !== false,
        zman: v.zman ?? null,
        viaProject: v.via_project?.data?.id ? String(v.via_project.data.id) : null
      }))
      .filter((v: StakeVot) => v.userId),
    timegramaId: a.timegrama?.data?.id ? String(a.timegrama.data.id) : null,
    timegramaDone: a.timegrama?.data?.attributes?.done === true
  };
}

export type StakeParties = {
  host: ProjectBrief;
  partner: ProjectBrief;
  signers: Signer[];
  deadlineMs: number;
};

/** Who signs this entry, read live (a member who joins mid-round signs at once), and the clock. */
export async function stakeParties(exec: Exec, hostId: string, partnerId: string): Promise<StakeParties> {
  const edges = await loadStakeEdges(exec, [hostId, partnerId], 'partnersOf', { activeOnly: true });
  const ids = new Set<string>([hostId, partnerId]);
  for (const e of edges) ids.add(String(e.partner));
  const projects = await loadProjects(exec, Array.from(ids));
  const host = projects[hostId];
  const partner = projects[partnerId];
  if (!host || !partner) throw new Error('One of the two rikmas could not be read');

  const signers = stakeEntrySigners({
    host: hostId,
    partner: partnerId,
    hostMembers: host.memberIds,
    partnerMembers: partner.memberIds,
    edges,
    membersOf: membersOfMap(projects)
  });
  const deadlineMs = stakeEntryRestimeMs(calcDeadlineMs(host.restime ?? 'feh'), calcDeadlineMs(partner.restime ?? 'feh'));
  return { host, partner, signers, deadlineMs };
}

export function viaOf(signers: readonly Signer[], userId: string): string | null {
  return signers.find((s) => s.userId === String(userId))?.via ?? null;
}

export function standingOf(decision: StakeDecision): { round: StakeRound; signed: string[] } {
  const round = standingRound(decision.rounds);
  if (!round) throw new Error('This proposal has no terms on the table');
  return { round, signed: signedOn(decision.vots, round.ordern) };
}

/** Restart the silence clock (a new round resets restime). Losing it costs only the auto-maturation. */
export async function resetClock(
  exec: Exec,
  decisionId: string,
  oldTimegramaId: string | null,
  deadlineMs: number
): Promise<{ timegramaId: string | null; deadline: string }> {
  if (oldTimegramaId) {
    await run(
      exec,
      `mutation { updateTimegrama(id: ${gqlStr(oldTimegramaId)}, data: { done: true }) { data { id } } }`,
      'stake:closeClock'
    ).catch((e) => console.warn('[stake] closing the old clock failed (non-fatal):', e));
  }
  const deadline = new Date(Date.now() + deadlineMs);
  try {
    const tg = await run(
      exec,
      `mutation { createTimegrama(data: { ${fields(
        dateField('date', deadline),
        strField('whatami', 'decision'),
        strField('decision', decisionId),
        'done: false'
      )} }) { data { id } } }`,
      'stake:timegrama'
    );
    return { timegramaId: tg?.createTimegrama?.data?.id ? String(tg.createTimegrama.data.id) : null, deadline: deadline.toISOString() };
  } catch (e) {
    console.warn('[stake] timegrama creation failed — the proposal will not mature on silence:', e);
    return { timegramaId: null, deadline: deadline.toISOString() };
  }
}

export type { StakeTerms };
