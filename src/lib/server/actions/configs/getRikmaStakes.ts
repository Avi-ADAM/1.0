/**
 * Read: the partnerships tab of a rikma (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md K3).
 *
 * Both sides of every stake this rikma is part of — rikmas holding a share in it,
 * and rikmas it holds a share in — and, for each open proposal, the version on
 * the table, who signs it (grouped by the rikma they sign through) and who still
 * has to. Plus the caller's other rikmas, to pick a host from when proposing.
 */
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { gqlStr, run } from '$lib/server/archive/gql.js';
import { NAME_FIELDS, nameFieldsOf } from '$lib/translation/displayName';
import { stakeValue } from '$lib/stake/terms';
import { fetchStakeDecision, stakeParties, standingOf } from '$lib/server/stake/decision';
import { sidesAwaited } from '$lib/server/stake/mature';

/** A signer, with the name fields `$nameOf` reads (never render `username` alone). */
export type StakeSignerView = { userId: string; username: string; via: string | null; signed: boolean } & ReturnType<typeof nameFieldsOf>;

export type StakeView = {
  stakeId: string;
  status: 'proposed' | 'active' | 'ended';
  side: 'hosted' | 'held';
  host: { id: string; name: string };
  partner: { id: string; name: string };
  startedAt: string | null;
  endedAt: string | null;
  proposal: null | {
    decisionId: string;
    ordern: number;
    terms: ReturnType<typeof standingOf>['round'];
    value: number;
    proposedById: string | null;
    deadline: string | null;
    /** Rikmas with no yes of their own yet: until they have one, silence approves nothing. */
    waitsFor: string[];
    signers: StakeSignerView[];
    iSigned: boolean;
    iSign: boolean;
  };
};

const handler: ActionExecutionHandler = async (params, context) => {
  const exec = execFromContext(context);
  const projectId = String(params.projectId);
  const me = String(context.userId);

  const data = await run(
    exec,
    `{
      hosted: rikmaStakes(filters: { host: { id: { eq: ${gqlStr(projectId)} } } }, pagination: { limit: 200 }, sort: "id:desc") { data { ...S } }
      held: rikmaStakes(filters: { partner: { id: { eq: ${gqlStr(projectId)} } } }, pagination: { limit: 200 }, sort: "id:desc") { data { ...S } }
      mine: projects(filters: { user_1s: { id: { eq: ${gqlStr(me)} } } }, pagination: { limit: 200 }) { data { id attributes { projectName } } }
    }
    fragment S on RikmaStakeEntity { id attributes {
      status startedAt endedAt
      host { data { id attributes { projectName } } }
      partner { data { id attributes { projectName } } }
      decision { data { id attributes { archived timegrama { data { attributes { date done } } } } } }
    } }`,
    'getRikmaStakes'
  );

  const rows = [
    ...(data?.hosted?.data ?? []).map((r: any) => ({ r, side: 'hosted' as const })),
    ...(data?.held?.data ?? []).map((r: any) => ({ r, side: 'held' as const }))
  ];

  const stakes: StakeView[] = [];
  for (const { r, side } of rows) {
    const a = r.attributes ?? {};
    const view: StakeView = {
      stakeId: String(r.id),
      status: a.status ?? 'proposed',
      side,
      host: { id: String(a.host?.data?.id ?? ''), name: a.host?.data?.attributes?.projectName ?? '' },
      partner: { id: String(a.partner?.data?.id ?? ''), name: a.partner?.data?.attributes?.projectName ?? '' },
      startedAt: a.startedAt ?? null,
      endedAt: a.endedAt ?? null,
      proposal: null
    };

    const dec = a.decision?.data;
    if (view.status === 'proposed' && dec?.id && !dec.attributes?.archived) {
      const decision = await fetchStakeDecision(exec, String(dec.id));
      if (decision) {
        const parties = await stakeParties(exec, decision.hostId, decision.partnerId);
        const { round, signed } = standingOf(decision);
        const names = await usernames(exec, parties.signers.map((s) => s.userId));
        const tg = dec.attributes?.timegrama?.data?.attributes;
        view.proposal = {
          decisionId: decision.decisionId,
          ordern: round.ordern,
          terms: round,
          value: stakeValue(round),
          proposedById: round.proposedById ?? null,
          deadline: tg && !tg.done ? tg.date ?? null : null,
          waitsFor: sidesAwaited(parties, signed).map((s) => s.name),
          signers: parties.signers.map((s) => ({
            userId: s.userId,
            ...nameFieldsOf(names[s.userId]),
            username: names[s.userId]?.username ?? '',
            via: s.via,
            signed: signed.includes(s.userId)
          })),
          iSigned: signed.includes(me),
          iSign: parties.signers.some((s) => s.userId === me)
        };
      }
    }
    stakes.push(view);
  }

  const myRikmas = (data?.mine?.data ?? [])
    .filter((p: any) => String(p.id) !== projectId)
    .map((p: any) => ({ id: String(p.id), name: p.attributes?.projectName ?? '' }));

  return { data: { stakes, myRikmas }, updateStrategy: { type: 'none' as const } };
};

async function usernames(exec: ReturnType<typeof execFromContext>, ids: string[]): Promise<Record<string, Record<string, any>>> {
  if (!ids.length) return {};
  const data = await run(
    exec,
    `{ usersPermissionsUsers(filters: { id: { in: [${ids.map(gqlStr).join(', ')}] } }, pagination: { limit: 500 }) { data { id attributes { username ${NAME_FIELDS.join(' ')} } } } }`,
    'getRikmaStakes:names'
  );
  return Object.fromEntries((data?.usersPermissionsUsers?.data ?? []).map((u: any) => [String(u.id), u.attributes ?? {}]));
}

export const getRikmaStakesConfig: ActionConfig = {
  key: 'getRikmaStakes',
  description: "Read a rikma's partnerships with other rikmas: who holds a share in it, where it holds one, and every open proposal with its signers.",
  graphqlOperation: handler,
  paramSchema: { projectId: { type: 'string', required: true } },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be logged in' },
    { type: 'projectMember', config: { projectIdParam: 'projectId' }, errorMessage: 'Must be a member of the rikma' }
  ],
  access: ['user'],
  updateStrategy: { type: 'none' }
};
