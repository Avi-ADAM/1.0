/**
 * A rikma entering another rikma as a partner (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §2.2, K3).
 *
 *   proposeRikmaStake  — a member of the partner rikma puts a resource of that
 *                        rikma on the table. Nothing is recorded under the
 *                        rikma's name until the decision matures: one member
 *                        cannot commit what the whole rikma brings.
 *   signRikmaStake     — any signer (host ∪ partner, and whoever already holds a
 *                        stake in either) signs the standing round; the last
 *                        signature applies it.
 *   counterRikmaStake  — any signer puts a different version on the table (value,
 *                        period, scope). There is no "no": a counter opens a new
 *                        round for everyone and restarts the clock.
 *
 * The signers are not `projectMember` of the host, so these actions check them
 * against `stakeParties` instead of an authRule on the host.
 */
import { decisionAni, noticeSubject } from '$lib/notices/links';
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { ActionError } from '../errors.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { dateField, fields, gqlStr, run, strField } from '$lib/server/archive/gql.js';
import { wouldCreateCycle } from '$lib/stake/stakeGraph';
import { normalizeStakeTerms, stakeTermsProblem, type StakeRound, type StakeVot } from '$lib/stake/terms';
import {
  fetchStakeDecision,
  resetClock,
  roundFragment,
  stakeParties,
  standingOf,
  viaOf,
  votsFragment
} from '$lib/server/stake/decision';
import { applyStandingStake, StakeCycleError } from '$lib/server/stake/apply';
import { loadStakeEdges } from '$lib/server/stake/graph';
import { sidesAwaited } from '$lib/server/stake/mature';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';

const termsFrom = (p: Record<string, any>) =>
  normalizeStakeTerms({
    name: p.name,
    descrip: p.descrip,
    kindOf: p.kindOf,
    price: p.price,
    hm: p.hm,
    start: p.start,
    end: p.end
  });

function assertTerms(p: Record<string, any>) {
  const terms = termsFrom(p);
  const problem = stakeTermsProblem(terms);
  if (problem) throw new ActionError('VALIDATION_FAILED', `stake.errors.${problem}`);
  return terms;
}

function tell(
  notifier: any,
  context: any,
  recipients: string[],
  projectId: string,
  decisionId: string,
  title: { he: string; en: string },
  body: { he: string; en: string },
  intent: 'consent' | 'outcome'
) {
  if (!notifier || !recipients.length) return;
  notifier
    .notify(
      {
        recipients: { type: 'specificUsers', config: { userIdsParam: 'recipients' } },
        templates: { title, body },
        intent,
        subject: () => noticeSubject('decision', decisionId, projectId, decisionAni('rikmaStake')),
        subjectText: 'links',
        metadata: { type: 'voteUpdate', url: `/moach/${projectId}/votes/decision/${decisionId}`, priority: intent === 'consent' ? 'high' : 'normal' }
      },
      { recipients, projectId },
      { projectId, decisionId },
      context
    )
    .catch((e: unknown) => console.warn('[rikmaStake] notification failed:', e));
}

// ─── propose ────────────────────────────────────────────────────────────────

const proposeHandler: ActionExecutionHandler = async (params, context, { notifier }) => {
  const exec = execFromContext(context);
  const userId = String(context.userId);
  const hostId = String(params.hostProjectId);
  const partnerId = String(params.partnerProjectId);
  if (hostId === partnerId) throw new ActionError('VALIDATION_FAILED', 'stake.errors.self');
  const terms = assertTerms(params);

  // No cycles, and no second stake between the same two rikmas while one is open.
  const upward = await loadStakeEdges(exec, [hostId], 'hostsOf');
  if (wouldCreateCycle(upward, hostId, partnerId)) throw new ActionError('VALIDATION_FAILED', 'stake.errors.cycle');
  const existing = await run(
    exec,
    `{ rikmaStakes(filters: { host: { id: { eq: ${gqlStr(hostId)} } }, partner: { id: { eq: ${gqlStr(partnerId)} } }, status: { ne: "ended" } }) { data { id } } }`,
    'proposeRikmaStake:existing'
  );
  if (existing?.rikmaStakes?.data?.length) throw new ActionError('VALIDATION_FAILED', 'stake.errors.exists');

  const parties = await stakeParties(exec, hostId, partnerId);
  if (!parties.partner.memberIds.includes(userId)) {
    throw new ActionError('FORBIDDEN', 'Only a member of the partner rikma can put its resource on the table');
  }

  const nowISO = new Date().toISOString();
  const round: StakeRound = { ...terms, ordern: 1, why: params.why ?? null, proposedById: userId, zman: nowISO };
  const vot: StakeVot = { userId, order: 1, what: true, zman: nowISO, viaProject: viaOf(parties.signers, userId) };
  const decisionName = `${parties.partner.projectName} → ${parties.host.projectName}: ${terms.name}`;

  const created = await run(
    exec,
    `mutation { createDecision(data: { ${fields(
      'kind: rikmaStake',
      strField('decisionName', decisionName),
      strField('archWhy', params.why),
      `projects: [${gqlStr(hostId)}]`,
      dateField('publishedAt', nowISO),
      `negoarch: [${roundFragment(round, nowISO)}]`,
      `vots: [${votsFragment([vot])}]`
    )} }) { data { id } } }`,
    'proposeRikmaStake:decision'
  );
  const decisionId = created?.createDecision?.data?.id ? String(created.createDecision.data.id) : null;
  if (!decisionId) throw new Error('Failed to open the stake decision');

  let stakeId: string;
  try {
    const stake = await run(
      exec,
      `mutation { createRikmaStake(data: { ${fields(
        strField('host', hostId),
        strField('partner', partnerId),
        'status: proposed',
        strField('decision', decisionId),
        dateField('publishedAt', nowISO)
      )} }) { data { id } } }`,
      'proposeRikmaStake:stake'
    );
    stakeId = String(stake?.createRikmaStake?.data?.id ?? '');
    if (!stakeId) throw new Error('no id');
  } catch (e) {
    // A decision with no stake row cannot mature into anything — close it, never leave it dangling.
    await run(exec, `mutation { updateDecision(id: ${gqlStr(decisionId)}, data: { archived: true }) { data { id } } }`, 'proposeRikmaStake:rollback').catch(
      () => {}
    );
    throw e;
  }

  const clock = await resetClock(exec, decisionId, null, parties.deadlineMs);

  const others = parties.signers.map((s) => s.userId).filter((id) => id !== userId);
  tell(
    notifier,
    context,
    others,
    hostId,
    decisionId,
    { he: 'רקמה מבקשת להיכנס כשותפה', en: 'A rikma proposes to become a partner' },
    {
      he: `${parties.partner.projectName} מציעה להביא ל-${parties.host.projectName} את "${terms.name}" ולהחזיק בה חלק. אפשר לאשר, לפתוח שיחה או להציע נוסח אחר. צריך לפחות "כן" אחד מ-${parties.host.projectName}, ומשם שתיקה היא הסכמה.`,
      en: `${parties.partner.projectName} proposes to bring "${terms.name}" into ${parties.host.projectName} and hold a share in it. Approve, discuss, or propose a different version. It needs a yes from at least one member of ${parties.host.projectName}; from there, silence is consent.`
    },
    'consent'
  );

  return {
    data: { decisionId, stakeId, timegramaId: clock.timegramaId, deadline: clock.deadline, signers: parties.signers.length },
    updateStrategy: { type: 'fullRefresh' as const }
  };
};

export const proposeRikmaStakeConfig: ActionConfig = {
  key: 'proposeRikmaStake',
  description:
    "A member of a rikma proposes that their rikma brings a resource into another rikma and holds a share in it. Opens one rikmaStake Decision signed by both rikmas' members; nothing is recorded under the rikma's name until it matures.",
  graphqlOperation: proposeHandler,
  paramSchema: {
    hostProjectId: { type: 'string', required: true, description: 'The rikma the resource goes into (where the value accrues)' },
    partnerProjectId: { type: 'string', required: true, description: 'The rikma that brings it and holds the share' },
    name: { type: 'string', required: true, description: 'What the resource is' },
    descrip: { type: 'string', required: false },
    kindOf: { type: 'string', required: true, description: 'total | daily | monthly | yearly | perUnit' },
    price: { type: 'number', required: true, description: "Price in the host's currency" },
    hm: { type: 'number', required: false, description: 'Quantity, for perUnit' },
    start: { type: 'string', required: false, description: 'ISO start, for monthly/yearly' },
    end: { type: 'string', required: false, description: 'ISO end, for monthly/yearly' },
    why: { type: 'string', required: false }
  },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be logged in' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'partnerProjectId' },
      errorMessage: 'Only a member of the partner rikma can propose this'
    }
  ],
  access: ['user'],
  updateStrategy: { type: 'fullRefresh' },
  realtime: {
    scopes: (p, r) =>
      scopeList([scope('project', p.hostProjectId), scope('project', p.partnerProjectId), decisionScope('decision', r?.data?.decisionId)])
  }
};

// ─── sign ───────────────────────────────────────────────────────────────────

const signHandler: ActionExecutionHandler = async (params, context, { notifier }) => {
  const exec = execFromContext(context);
  const userId = String(context.userId);
  const decision = await fetchStakeDecision(exec, String(params.decisionId));
  if (!decision) throw new ActionError('NOT_FOUND', 'Stake decision not found');
  if (decision.archived) throw new ActionError('ALREADY_RESOLVED', 'This proposal is already closed');

  const parties = await stakeParties(exec, decision.hostId, decision.partnerId);
  const signerIds = parties.signers.map((s) => s.userId);
  if (!signerIds.includes(userId)) throw new ActionError('FORBIDDEN', 'You are not among the signers of this proposal');

  const { round, signed } = standingOf(decision);
  if (params.expectRound != null && Number(params.expectRound) !== round.ordern) {
    throw new ActionError('ROUND_MOVED', 'A new version was put on the table — read it before signing');
  }
  if (signed.includes(userId)) throw new ActionError('VALIDATION_FAILED', 'You already signed the version on the table');

  const vots: StakeVot[] = [
    ...decision.vots,
    { userId, order: round.ordern, what: true, zman: new Date().toISOString(), viaProject: viaOf(parties.signers, userId) }
  ];
  await run(
    exec,
    `mutation { updateDecision(id: ${gqlStr(decision.decisionId)}, data: { vots: [${votsFragment(vots)}] }) { data { id } } }`,
    'signRikmaStake'
  );

  const nowSigned = new Set([...signed, userId]);
  const awaiting = signerIds.filter((id) => !nowSigned.has(id));
  if (awaiting.length) {
    // The time ran out while a rikma had not said yes, and this yes completes the
    // two sides: from here the others' silence counts, so they get their time again.
    if (decision.timegramaDone && sidesAwaited(parties, [...nowSigned]).length === 0) {
      await resetClock(exec, decision.decisionId, null, parties.deadlineMs);
      tell(
        notifier,
        context,
        awaiting,
        decision.hostId,
        decision.decisionId,
        { he: 'השותפות בין הרקמות קיבלה "כן"', en: 'The partnership between the rikmas got a yes' },
        {
          he: `יש "כן" משתי הרקמות לכניסה של ${parties.partner.projectName} ל-${parties.host.projectName} עם "${round.name}". זמן התגובה התחיל מחדש, ומעכשיו שתיקה היא הסכמה.`,
          en: `Both rikmas have a yes for ${parties.partner.projectName} entering ${parties.host.projectName} with "${round.name}". The response time started again, and from now silence is consent.`
        },
        'consent'
      );
    }
    return { data: { decisionId: decision.decisionId, hostId: decision.hostId, partnerId: decision.partnerId, order: round.ordern, consensus: false, awaiting }, updateStrategy: { type: 'fullRefresh' as const } };
  }

  try {
    const applied = await applyStandingStake(exec, { ...decision, vots });
    tell(
      notifier,
      context,
      signerIds,
      decision.hostId,
      decision.decisionId,
      { he: 'השותפות בין הרקמות נכנסה לתוקף', en: 'The partnership between the rikmas is in effect' },
      {
        he: `${parties.partner.projectName} שותפה עכשיו ב-${parties.host.projectName} דרך "${round.name}".`,
        en: `${parties.partner.projectName} is now a partner in ${parties.host.projectName} through "${round.name}".`
      },
      'outcome'
    );
    return { data: { decisionId: decision.decisionId, hostId: decision.hostId, partnerId: decision.partnerId, order: round.ordern, consensus: true, awaiting: [], applied }, updateStrategy: { type: 'fullRefresh' as const } };
  } catch (e) {
    if (e instanceof StakeCycleError) throw new ActionError('VALIDATION_FAILED', 'stake.errors.cycle');
    throw e;
  }
};

export const signRikmaStakeConfig: ActionConfig = {
  key: 'signRikmaStake',
  description: 'Sign the version of a rikma-partnership proposal that is on the table. The last signature puts it in effect.',
  graphqlOperation: signHandler,
  paramSchema: {
    decisionId: { type: 'string', required: true },
    expectRound: { type: 'number', required: false, description: 'The round the signer was shown' }
  },
  authRules: [{ type: 'jwt', errorMessage: 'Must be logged in' }],
  access: ['user'],
  updateStrategy: { type: 'fullRefresh' },
  realtime: {
    scopes: (p, r) =>
      scopeList([decisionScope('decision', p.decisionId), scope('project', r?.data?.hostId), scope('project', r?.data?.partnerId)])
  }
};

// ─── counter ────────────────────────────────────────────────────────────────

const counterHandler: ActionExecutionHandler = async (params, context, { notifier }) => {
  const exec = execFromContext(context);
  const userId = String(context.userId);
  const decision = await fetchStakeDecision(exec, String(params.decisionId));
  if (!decision) throw new ActionError('NOT_FOUND', 'Stake decision not found');
  if (decision.archived) throw new ActionError('ALREADY_RESOLVED', 'This proposal is already closed');

  const parties = await stakeParties(exec, decision.hostId, decision.partnerId);
  if (!parties.signers.some((s) => s.userId === userId)) {
    throw new ActionError('FORBIDDEN', 'You are not among the signers of this proposal');
  }
  const terms = assertTerms(params);
  const { round: standing } = standingOf(decision);
  const nowISO = new Date().toISOString();
  const next: StakeRound = { ...terms, ordern: standing.ordern + 1, why: params.why ?? null, proposedById: userId, zman: nowISO };

  // Proposing the new version is signing it.
  const vots: StakeVot[] = [...decision.vots, { userId, order: next.ordern, what: true, zman: nowISO, viaProject: viaOf(parties.signers, userId) }];
  await run(
    exec,
    `mutation { updateDecision(id: ${gqlStr(decision.decisionId)}, data: {
      negoarch: [${[...decision.rounds, next].map((r) => roundFragment(r, nowISO)).join(', ')}],
      vots: [${votsFragment(vots)}]
    }) { data { id } } }`,
    'counterRikmaStake'
  );
  const clock = await resetClock(exec, decision.decisionId, decision.timegramaId, parties.deadlineMs);

  const via = viaOf(parties.signers, userId);
  const viaName = via === decision.partnerId ? parties.partner.projectName : via ? null : parties.host.projectName;
  tell(
    notifier,
    context,
    parties.signers.map((s) => s.userId).filter((id) => id !== userId),
    decision.hostId,
    decision.decisionId,
    { he: 'הוצע נוסח אחר לשותפות בין הרקמות', en: 'A different version of the rikma partnership was proposed' },
    {
      he: `${viaName ? `מ-${viaName}: ` : ''}"${terms.name}" — סבב חדש לכולם, והשעון התחיל מחדש.`,
      en: `${viaName ? `From ${viaName}: ` : ''}"${terms.name}" — a new round for everyone, and the clock restarted.`
    },
    'consent'
  );

  return { data: { decisionId: decision.decisionId, hostId: decision.hostId, partnerId: decision.partnerId, ordern: next.ordern, deadline: clock.deadline }, updateStrategy: { type: 'fullRefresh' as const } };
};

export const counterRikmaStakeConfig: ActionConfig = {
  key: 'counterRikmaStake',
  description: 'Put a different version of a rikma-partnership proposal on the table. Opens a new round for every signer and restarts the clock.',
  graphqlOperation: counterHandler,
  paramSchema: {
    decisionId: { type: 'string', required: true },
    name: { type: 'string', required: true },
    descrip: { type: 'string', required: false },
    kindOf: { type: 'string', required: true },
    price: { type: 'number', required: true },
    hm: { type: 'number', required: false },
    start: { type: 'string', required: false },
    end: { type: 'string', required: false },
    why: { type: 'string', required: false }
  },
  authRules: [{ type: 'jwt', errorMessage: 'Must be logged in' }],
  access: ['user'],
  updateStrategy: { type: 'fullRefresh' },
  realtime: {
    scopes: (p, r) =>
      scopeList([decisionScope('decision', p.decisionId), scope('project', r?.data?.hostId), scope('project', r?.data?.partnerId)])
  }
};
