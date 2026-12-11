/**
 * Writes on the consensus site (consensus.1lev1.com) on behalf of a
 * registered member — the actions behind the MCP consensus tools
 * (src/mastra/tools/consensusTools.ts).
 *
 * The site itself writes through /api/send with the member's own JWT, where
 * `stampAuthor` (routes/api/send/authorIdentity.js) sets who wrote each row.
 * These actions may run on the service token, so they do the same here: the
 * author is always `context.userId`, never a param. Who may add to which
 * discussion is `discussionAccess` ($lib/consensus/discussion), the same rule
 * the read tool applies.
 *
 * None of them decides anything: an opinion or an issue is a contribution to
 * the discussion, and the agreement is reached on the site, by the people.
 */

import type { ActionConfig } from '../types.js';
import { ActionError } from '../errors.js';
import {
  shapeDiscussion,
  discussionAccess,
  refusalMessage,
  parseDiscussionRef,
  discussionUrl,
  normalizeIssueTitle,
  initialLocation,
  type Discussion
} from '$lib/consensus/discussion';

/* eslint-disable @typescript-eslint/no-explicit-any */

const MAX_ISSUES = 30;
const MAX_CLAUSES = 30;

const publishedAt = () => new Date().toISOString();

function str(v: unknown, max: number): string {
  return String(v ?? '').trim().slice(0, max);
}

function stance(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 50;
  return Math.min(100, Math.max(0, Math.round(n)));
}

function newShareToken(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}

/** Load a discussion by id or by its link's token and apply the access rule. */
export async function loadDiscussionFor(
  strapi: any,
  context: { userId: string; jwt: string; fetch?: typeof fetch },
  ref: string,
  mode: 'read' | 'write'
): Promise<{ discussion: Discussion; token: string | null }> {
  const { id, token } = parseDiscussionRef(ref);
  if (!id && !token) {
    throw new ActionError('VALIDATION_FAILED', 'Name the discussion by its id or its consensus.1lev1.com link.');
  }
  let node: any = null;
  if (token) {
    const res = await strapi.execute('mcpConsensusDiscussionByToken', { token }, context.jwt, context.fetch);
    node = res?.data?.negotiations?.data?.[0] ?? null;
    // A link whose id and token disagree names nothing.
    if (node && id && String(node.id) !== id) node = null;
  } else {
    const res = await strapi.execute('mcpConsensusDiscussion', { id }, context.jwt, context.fetch);
    node = res?.data?.negotiation?.data ?? null;
  }
  const discussion = shapeDiscussion(node, String(context.userId));
  const access = discussionAccess(discussion, String(context.userId), token, mode);
  if (!access.ok) {
    throw new ActionError(access.reason === 'closed' ? 'CONFLICT' : 'NOT_FOUND', refusalMessage(access.reason, id ?? 'in that link'));
  }
  return { discussion: discussion as Discussion, token };
}

async function createPosition(
  strapi: any,
  context: any,
  input: { negotiationId: string; heading: string; description: string; kind: string; order: number; location: number; selfPlacement?: number }
): Promise<string> {
  const me = String(context.userId);
  const res = await strapi.execute(
    '41CreatePosition',
    {
      negotiationId: input.negotiationId,
      heading: input.heading,
      description: input.description,
      kind: input.kind,
      order: input.order,
      location: input.location,
      pole: 'none',
      isAnchor: false,
      votes: 0,
      voters: [],
      relativePlacement: {},
      // The author, as stampAuthor sets it for a registered member.
      author: me,
      authorExternalId: me,
      authorType: 'registered',
      publishedAt: publishedAt()
    },
    context.jwt,
    context.fetch
  );
  const id = res?.data?.createPosition?.data?.id;
  if (!id) throw new ActionError('STRAPI_ERROR', 'The opinion was not saved.');
  if (typeof input.selfPlacement === 'number') {
    // Not in 41CreatePosition's variables; the site writes it with 42UpdatePosition too.
    await strapi
      .execute('42UpdatePosition', { id: String(id), selfPlacement: input.selfPlacement }, context.jwt, context.fetch)
      .catch(() => undefined);
  }
  return String(id);
}

async function createIssue(strapi: any, context: any, negotiationId: string, title: string, order: number): Promise<string> {
  const res = await strapi.execute(
    'CreateIssue',
    { negotiationId, title, order, origin: 'human', publishedAt: publishedAt() },
    context.jwt,
    context.fetch
  );
  const id = res?.data?.createIssue?.data?.id;
  if (!id) throw new ActionError('STRAPI_ERROR', `The issue "${title}" was not saved.`);
  return String(id);
}

async function createClause(
  strapi: any,
  context: any,
  input: { negotiationId: string; positionId: string; issueId: string | null; body: string; stanceValue: number }
): Promise<string | null> {
  const me = String(context.userId);
  const res = await strapi.execute(
    'CreateClause',
    {
      negotiationId: input.negotiationId,
      positionId: input.positionId,
      issueId: input.issueId,
      body: input.body,
      stanceValue: input.stanceValue,
      origin: 'human',
      authorExternalId: me,
      authorType: 'registered',
      publishedAt: publishedAt()
    },
    context.jwt,
    context.fetch
  );
  const id = res?.data?.createClause?.data?.id;
  return id ? String(id) : null;
}

function isClauseList(v: unknown): boolean {
  return (
    Array.isArray(v) &&
    v.length <= MAX_CLAUSES &&
    v.every((c) => c && typeof c === 'object' && typeof (c as any).body === 'string' && (c as any).body.trim())
  );
}

// No open screen of the main app shows a consensus discussion: the consensus
// site reads it fresh on every load, so there is nothing to publish.
const NO_REALTIME = { scopes: () => [] };

export const createConsensusDiscussionConfig: ActionConfig = {
  key: 'createConsensusDiscussion',
  description: 'Open a discussion on the consensus site with the caller’s own opinion and the issues to decide',
  graphqlOperation: async (params, context, { strapi }) => {
    const topic = str(params.topic, 200);
    const description = str(params.description, 4000);
    const visibility = params.visibility === 'unlisted' ? 'unlisted' : 'private';
    const heading = str(params.opinionHeading, 200);
    const opinionText = str(params.opinionDescription, 4000);
    const selfPlacement = params.selfPlacement == null ? undefined : stance(params.selfPlacement);

    const titles: string[] = [];
    const seen = new Set<string>();
    for (const t of (params.issues as unknown[] | undefined) ?? []) {
      const title = str(t, 200);
      const key = normalizeIssueTitle(title);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      titles.push(title);
    }

    const clausesIn = ((params.clauses as any[] | undefined) ?? []).map((c) => ({
      issue: str(c.issue, 200),
      body: str(c.body, 2000),
      stanceValue: stance(c.stanceValue)
    }));
    for (const c of clausesIn) {
      if (c.issue && !seen.has(normalizeIssueTitle(c.issue))) {
        throw new ActionError('VALIDATION_FAILED', `The clause names the issue "${c.issue}", which is not in the issues list.`);
      }
    }

    const shareToken = newShareToken();
    const created = await strapi.execute(
      '40CreateNegotiation',
      {
        topic,
        description,
        status: 'active',
        maxRounds: 3,
        currentRound: 1,
        visibility,
        shareToken,
        isLocal: false,
        createdBy: String(context.userId),
        publishedAt: publishedAt()
      },
      context.jwt,
      context.fetch
    );
    const negotiationId = created?.data?.createNegotiation?.data?.id;
    if (!negotiationId) throw new ActionError('STRAPI_ERROR', 'The discussion was not created.');
    const nid = String(negotiationId);

    const positionId = await createPosition(strapi, context, {
      negotiationId: nid,
      heading,
      description: opinionText,
      kind: 'opinion',
      order: 1,
      location: initialLocation(selfPlacement, clausesIn),
      selfPlacement
    });

    const issueIds = new Map<string, string>();
    const issues: { issueId: string; title: string }[] = [];
    for (let i = 0; i < titles.length; i++) {
      const issueId = await createIssue(strapi, context, nid, titles[i], i + 1);
      issueIds.set(normalizeIssueTitle(titles[i]), issueId);
      issues.push({ issueId, title: titles[i] });
    }

    let clausesSaved = 0;
    for (const c of clausesIn) {
      const id = await createClause(strapi, context, {
        negotiationId: nid,
        positionId,
        issueId: c.issue ? issueIds.get(normalizeIssueTitle(c.issue)) ?? null : null,
        body: c.body,
        stanceValue: c.stanceValue
      });
      if (id) clausesSaved++;
    }

    const shape = { discussionId: nid, visibility, shareToken } as const;
    return {
      success: true,
      discussionId: nid,
      opinionId: positionId,
      visibility,
      issues,
      clausesSaved,
      url: discussionUrl(shape, false),
      shareUrl: discussionUrl(shape, true)
    };
  },
  paramSchema: {
    topic: { type: 'string', required: true, validate: (v) => String(v).trim().length >= 3 },
    description: { type: 'string', required: false },
    visibility: { type: 'string', required: false, validate: (v) => v === 'private' || v === 'unlisted' },
    opinionHeading: { type: 'string', required: true, validate: (v) => String(v).trim().length >= 2 },
    opinionDescription: { type: 'string', required: false },
    selfPlacement: { type: 'number', required: false, validate: (v) => v >= 0 && v <= 100 },
    issues: {
      type: 'array',
      required: false,
      validate: (v) => v.length <= MAX_ISSUES && v.every((t: unknown) => typeof t === 'string'),
      description: `Up to ${MAX_ISSUES} issue titles`
    },
    clauses: { type: 'array', required: false, validate: isClauseList, description: 'Clauses of the caller’s opinion' }
  },
  authRules: [{ type: 'jwt' }],
  realtime: NO_REALTIME
};

export const addConsensusOpinionConfig: ActionConfig = {
  key: 'addConsensusOpinion',
  description: 'Add the caller’s own opinion (or proposed solution) to a consensus discussion',
  graphqlOperation: async (params, context, { strapi }) => {
    const { discussion } = await loadDiscussionFor(strapi, context, String(params.discussion), 'write');
    const nid = discussion.discussionId;
    const issueIds = new Set(discussion.issues.map((i) => i.issueId));

    const clausesIn = ((params.clauses as any[] | undefined) ?? []).map((c) => ({
      issueId: c.issueId != null && String(c.issueId).trim() ? String(c.issueId).trim() : null,
      body: str(c.body, 2000),
      stanceValue: stance(c.stanceValue)
    }));
    for (const c of clausesIn) {
      if (c.issueId && !issueIds.has(c.issueId)) {
        throw new ActionError('VALIDATION_FAILED', `Issue ${c.issueId} is not an issue of discussion ${nid}.`);
      }
    }

    const selfPlacement = params.selfPlacement == null ? undefined : stance(params.selfPlacement);
    const order = discussion.opinions.length + 1;
    const opinionId = await createPosition(strapi, context, {
      negotiationId: nid,
      heading: str(params.heading, 200),
      description: str(params.description, 4000),
      kind: params.kind === 'proposed_solution' ? 'proposed_solution' : 'opinion',
      order,
      location: initialLocation(selfPlacement, clausesIn),
      selfPlacement
    });

    let clausesSaved = 0;
    for (const c of clausesIn) {
      if (await createClause(strapi, context, { negotiationId: nid, positionId: opinionId, ...c })) clausesSaved++;
    }

    return {
      success: true,
      discussionId: nid,
      opinionId,
      clausesSaved,
      url: discussionUrl(discussion, false)
    };
  },
  paramSchema: {
    discussion: { type: 'string', required: true },
    heading: { type: 'string', required: true, validate: (v) => String(v).trim().length >= 2 },
    description: { type: 'string', required: false },
    kind: { type: 'string', required: false, validate: (v) => v === 'opinion' || v === 'proposed_solution' },
    selfPlacement: { type: 'number', required: false, validate: (v) => v >= 0 && v <= 100 },
    clauses: { type: 'array', required: false, validate: isClauseList }
  },
  authRules: [{ type: 'jwt' }],
  realtime: NO_REALTIME
};

export const addConsensusIssueConfig: ActionConfig = {
  key: 'addConsensusIssue',
  description: 'Add an issue to decide to a consensus discussion',
  graphqlOperation: async (params, context, { strapi }) => {
    const { discussion } = await loadDiscussionFor(strapi, context, String(params.discussion), 'write');
    const title = str(params.title, 200);
    const key = normalizeIssueTitle(title);
    const existing = discussion.issues.find((i) => normalizeIssueTitle(i.title) === key);
    if (existing) {
      return {
        success: true,
        alreadyExisted: true,
        discussionId: discussion.discussionId,
        issueId: existing.issueId,
        title: existing.title,
        url: discussionUrl(discussion, false)
      };
    }
    if (discussion.issues.length >= MAX_ISSUES) {
      throw new ActionError('VALIDATION_FAILED', `Discussion ${discussion.discussionId} already has ${MAX_ISSUES} issues.`);
    }
    const order = discussion.issues.reduce((m, i) => Math.max(m, i.order), 0) + 1;
    const issueId = await createIssue(strapi, context, discussion.discussionId, title, order);
    return {
      success: true,
      alreadyExisted: false,
      discussionId: discussion.discussionId,
      issueId,
      title,
      url: discussionUrl(discussion, false)
    };
  },
  paramSchema: {
    discussion: { type: 'string', required: true },
    title: { type: 'string', required: true, validate: (v) => normalizeIssueTitle(String(v)).length >= 2 }
  },
  authRules: [{ type: 'jwt' }],
  realtime: NO_REALTIME
};
/* eslint-enable @typescript-eslint/no-explicit-any */
