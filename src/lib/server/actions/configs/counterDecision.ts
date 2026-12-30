/**
 * Action: counterDecision — the move that exists instead of a "no" on a rikma
 * settings Decision (docs/inprogress/PLAN_NEGOTIATION_EVERYWHERE.md N2).
 *
 * A member who does not want the rikma's name, description, links, restime,
 * code license, values or logo changed the way it was proposed does not veto
 * it. They put another version on the table — or "keep it as it is today",
 * which is a version too:
 *
 *  - the version on the table is rewritten in the Decision's `new*` fields, so
 *    every applier (the vote, the TIMEGRAMA, project.amend) reads it unchanged;
 *  - the version it replaced is kept in `negodes` ($lib/decision/terms);
 *  - the counter opens the next round with its author's yes
 *    ($lib/decision/rounds), so earlier yeses — to the old version — no longer
 *    count, and the rikma's restime starts over.
 *
 * Reads and writes run as the service after the membership check below.
 */

import { needsPartnerSigners } from '$lib/stake/decisionScope';
import { noticeSubject } from '$lib/notices/links';
import type { ActionConfig, ActionExecutionHandler } from '../types';
import { ActionError } from '../errors.js';
import { calcDeadlineMs } from './actionUtils.js';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';
import { runAs } from '$lib/server/haluka/splitSchedule';
import { questionView, readQuestionRow, rikmaOf } from '$lib/server/decision/question';
import { nextOrder, standingOrder, standingVotes, voterOf } from '$lib/decision/rounds';
import {
  encodeRound,
  isCounterable,
  keepTerms,
  negodesInput,
  normalizeTerms,
  sameTerms,
  termsFromDecision,
  termsToDecisionVars,
  type CounterableKind
} from '$lib/decision/terms';

const voteRow = (v: any) => ({
  what: v?.what ?? true,
  why: v?.why ?? null,
  order: v?.order ?? 0,
  ide: v?.ide ?? (voterOf(v) ? parseInt(voterOf(v), 10) : null),
  zman: v?.zman ?? null,
  users_permissions_user: voterOf(v) || null
});

const handler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const projectId = String(params.projectId);
  const decisionId = String(params.decisionId);
  const userId = String(context.userId);
  const why = typeof params.why === 'string' ? params.why.trim().slice(0, 250) : '';
  const run = runAs(strapi, context.fetch);
  const now = new Date();

  const d = (await run('decisionRoundRead', { id: decisionId }))?.data?.decision?.data?.attributes;
  if (!d) throw new ActionError('NOT_FOUND', 'Proposal not found');
  if (d.archived) throw new ActionError('CONFLICT', 'This proposal is already closed');
  if (!isCounterable(d.kind)) {
    throw new ActionError('VALIDATION_FAILED', `A ${d.kind} proposal is countered on its own screen`);
  }
  const kind: CounterableKind = d.kind;
  // The tools are read apart: the shared query predates the field.
  if (kind === 'plugin') {
    d.pluginChange = (await run('pluginDecisionRead', { id: decisionId }))?.data?.decision?.data?.attributes?.pluginChange;
  }
  if (kind === 'question') d.question = (await readQuestionRow(run, decisionId))?.question;
  const project = (d.projects?.data ?? []).find((p: any) => String(p.id) === projectId);
  if (!project) throw new ActionError('NOT_FOUND', 'The proposal is not of this rikma');
  const pa = project.attributes ?? {};
  // The auth rule admits a partner rikma's member; only a value kind is theirs to
  // counter (PLAN_RIKMA_AS_PARTNER §2.1) — the rikma's name and links are not.
  if (context.stakeSignerOf && !needsPartnerSigners(kind)) {
    throw new ActionError('FORBIDDEN', 'Only a member of the rikma may counter this proposal');
  }

  const terms = params.keep === true ? keepTerms(kind, pa, d) : normalizeTerms(kind, params.terms, d);
  if (!terms) throw new ActionError('VALIDATION_FAILED', 'Not a valid version for this proposal');

  const standing = termsFromDecision(kind, d);
  if (sameTerms(terms, standing)) {
    // The same version is already on the table — answering it is a yes, not a round.
    return { success: true, data: { decisionId, unchanged: true }, updateStrategy: { type: 'none' as const } };
  }

  const vots: any[] = d.vots ?? [];
  const leaving = standingOrder(vots);
  // Whoever first stood behind the leaving version: the proposer (round 0) or
  // the author of the counter that opened it.
  const firstYes = standingVotes(vots)
    .filter((v) => v.what === true)
    .sort((a, b) => String(a.zman ?? '').localeCompare(String(b.zman ?? '')))[0];
  const history = [
    ...negodesInput(d.negodes),
    encodeRound(kind, {
      order: leaving,
      by: firstYes ? voterOf(firstYes) : null,
      at: firstYes?.zman ?? null,
      terms: standing
    })
  ];

  const round = nextOrder(vots);
  const nextVots = [
    ...vots.map(voteRow),
    {
      what: true,
      why: why || null,
      order: round,
      ide: parseInt(userId, 10),
      zman: now.toISOString(),
      users_permissions_user: userId
    }
  ];

  const write = kind === 'plugin' ? 'pluginDecisionCounter' : kind === 'question' ? 'questionCounter' : 'decisionRoundCounter';
  await run(write, {
    id: decisionId,
    ...termsToDecisionVars(kind, terms, d),
    vots: nextVots,
    negodes: history
  });

  // A counter resets the clock: the rikma is being asked something it has not
  // answered yet.
  const deadline = new Date(now.getTime() + calcDeadlineMs(String(pa.restime ?? 'feh')));
  const tg = d.timegrama?.data;
  if (tg?.id) {
    await run('35updateTimeGrama', { id: String(tg.id), date: deadline.toISOString(), done: false });
  } else {
    await run('32createTimeGrama', { whatami: 'decision', decision: decisionId, date: deadline.toISOString() });
  }

  if (kind === 'question' && d.question?.source?.kind === 'site') {
    // Not awaited: whether the site answers is nothing to the member who countered.
    // Loaded here: the webhooks' module reaches the action registry, which holds this file.
    void Promise.all([readQuestionRow(run, decisionId), rikmaOf(run, projectId), import('$lib/server/webhooks/questionEvents')])
      .then(([row, rikma, { tellSite }]) => row && rikma && tellSite('decision.countered', projectId, questionView(row, rikma.memberIds, projectId), run, context.fetch))
      .catch((e) => console.warn('[counterDecision] the site was not told:', e?.message));
  }

  return {
    success: true,
    data: {
      decisionId,
      kind,
      round,
      terms,
      keep: params.keep === true,
      deadline: deadline.toISOString()
    },
    updateStrategy: { type: 'fullRefresh' as const }
  };
};

export const counterDecisionConfig: ActionConfig = {
  key: 'counterDecision',
  description:
    "Answer an open rikma-settings proposal (name, descriptions, links, restime, code license, how the name is translated, values, logo, address, look, playbook, tools) or a member's, a tool's or a site's question with another version, or with keep:true for 'keep it as it is today'. Opens the next round signed by the caller and restarts the rikma clock. Never a veto.",
  graphqlOperation: handler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    decisionId: { type: 'string', required: true },
    terms: { type: 'object', required: false, description: '{ text } | { restime } | { license, openYears } | { nameKind: auto | brand | descriptive } | { ids } | { picId } | { changes } | { answer: { go, values } }' },
    keep: { type: 'boolean', required: false, description: 'Counter with what the rikma has today' },
    why: { type: 'string', required: false, description: 'Why this version (shown to the rikma)' }
  },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be authenticated' },
    { type: 'projectMember', config: { projectIdParam: 'projectId', orStakeSigner: true }, errorMessage: 'Must be a member of the rikma' }
  ],
  notification: {
    when: (_p, r) => !!r?.data?.round,
    recipients: { type: 'projectMembers', config: { projectIdParam: 'projectId', excludeSender: true } },
    templates: {
      title: { he: 'הצעה נגדית בהחלטה של הרקמה', en: 'A counter-proposal on a rikma decision', ar: 'اقتراح مضاد على قرار الريكما' },
      body: {
        he: 'חבר ברקמה הציע גרסה אחרת. אפשר לאשר אותה, להציע גרסה נוספת או לדבר על זה. בלי תגובה היא תאושר בתום זמן התגובה של הרקמה.',
        en: 'A member put another version on the table. Approve it, propose another, or talk it over. Without an answer it is approved when the rikma’s response time ends.',
        ar: 'اقترح عضو في الريكما نسخة أخرى. يمكنك الموافقة عليها أو اقتراح نسخة أخرى أو مناقشتها. بدون رد ستُعتمد عند انتهاء وقت الرد في الريكما.'
      }
    },
    intent: 'consent',
    subject: (p) => noticeSubject('decision', p.decisionId, p.projectId, 'hachla'),
    metadata: { type: 'voteUpdate', url: '/moach/{{projectId}}/votes/decision/{{decisionId}}' }
  },
  updateStrategy: { type: 'fullRefresh' },
  realtime: {
    scopes: (p) => scopeList([scope('project', p.projectId), decisionScope('decision', p.decisionId)])
  }
};
