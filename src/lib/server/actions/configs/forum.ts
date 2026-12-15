import type { ActionConfig } from '../types.js';
import {
  collectForumEntitiesFromUserSources,
  normalizeForum,
  takeAuthorizedForum,
  userCanAccessForum,
  userCanAccessForumAsync
} from '../forumAccess.js';
import { readEarlierMessages, readMissionTimeline } from '$lib/server/timeline/readMission';

/**
 * The conversations of the person who asked a rikma a question while signed
 * in (PLAN_LEADS L4): they are not a member, so the rikma's forums never
 * reach them through `104getUserForumSources`. Read with the admin token —
 * lead qids are serviceAdmin-only — and only for this user's own leads.
 * Before `Lead.forum` is deployed this read fails, and the list is as before.
 */
async function leadForumsOf(strapi: any, uid: string, context: any): Promise<any[]> {
  try {
    const { adminToken } = await import('../../adminToken.js');
    const res = await strapi.execute('leadForumsOfCustomer', { uid: String(uid) }, adminToken(), context.fetch);
    return ((res?.data?.leads?.data ?? []) as any[]).map((l) => l?.attributes?.forum?.data).filter((f) => f?.id);
  } catch {
    return [];
  }
}

export const getUserForumsConfig: ActionConfig = {
  key: 'getUserForums',
  description: 'Get the forums available to the current user, of every rikma or of one',
  graphqlOperation: async (params, context, { strapi }) => {
    const projectId = params.projectId ? String(params.projectId) : null;
    const [result, asCustomer] = await Promise.all([
      projectId
        ? strapi.execute(
            '104getUserProjectForumSources',
            { uid: context.userId, pid: projectId },
            context.jwt,
            context.fetch
          )
        : strapi.execute('104getUserForumSources', { uid: context.userId }, context.jwt, context.fetch),
      leadForumsOf(strapi, context.userId, context)
    ]);

    const byId = new Map<string, any>();
    for (const forum of collectForumEntitiesFromUserSources(result?.data)) {
      if (forum?.id) byId.set(String(forum.id), forum);
    }
    // Their own leads' conversations are theirs by construction (the read is
    // filtered by customer_user = this user).
    const theirs = new Set<string>();
    for (const forum of asCustomer) {
      byId.set(String(forum.id), forum);
      theirs.add(String(forum.id));
    }

    const forums = Array.from(byId.values())
      .filter((forum) => theirs.has(String(forum.id)) || userCanAccessForum(forum, context.userId))
      .map((forum) => normalizeForum(forum, context.userId))
      .filter((forum: any) => !!forum && (!projectId || String(forum.projectId ?? '') === projectId))
      .sort((a: any, b: any) => {
        const at = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
        const bt = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
        return bt - at;
      });

    return { forums };
  },
  paramSchema: {
    projectId: { type: 'string', required: false }
  },
  authRules: [{ type: 'jwt' }],
  updateStrategy: {
    type: 'partialUpdate',
    config: {
      dataKeys: ['app:forums']
    }
  }
};

export const getForumThreadConfig: ActionConfig = {
  key: 'getForumThread',
  description: 'Get a single forum thread for an authorized participant',
  graphqlOperation: async (params, context, { strapi }) => {
    // A thread whose page shows its subject's timeline gets its messages from
    // there, a page at a time: reading up to 500 of them here would be waste.
    if (params.preferTimeline === true) {
      const summary = takeAuthorizedForum(context, String(params.forumId));
      const view = summary ? normalizeForum(summary, String(context.userId)) : null;
      if (view?.timeline && view.projectId) return { forum: { ...view, messages: [] } };
    }

    const result = await strapi.execute(
      '103getForumThreadById',
      { forumId: String(params.forumId) },
      context.jwt,
      context.fetch
    );
    const forum = result?.data?.forum?.data;

    if (!forum || !(await userCanAccessForumAsync(strapi, forum, context.userId, context))) {
      throw new Error('Forum not found or not authorized');
    }

    return { forum: normalizeForum(forum, context.userId) };
  },
  paramSchema: {
    forumId: { type: 'string', required: true },
    preferTimeline: {
      type: 'boolean',
      required: false,
      description: 'Leave the messages out when the thread has a timeline (getSubjectTimeline) to read them from'
    }
  },
  authRules: [
    { type: 'jwt' },
    { type: 'forumParticipant', config: { forumIdParam: 'forumId' } }
  ],
  updateStrategy: {
    type: 'partialUpdate',
    config: {
      dataKeys: ['app:forums']
    }
  }
};

/**
 * A subject's story: what happened to it, and what was said about it
 * (docs/inprogress/PLAN_RIKMA_TIMELINE_CHAT.md). Reads only. The membership rule
 * is here; that the subject is this rikma's, and that each conversation is open
 * to the reader, is checked in `$lib/server/timeline/readMission`.
 */
export const getSubjectTimelineConfig: ActionConfig = {
  key: 'getSubjectTimeline',
  description: "Get a mission's timeline: cards and the newest messages, or an earlier page of messages",
  graphqlOperation: async (params, context, { strapi }) => {
    const { adminToken } = await import('../../adminToken.js');
    const exec = (qid: string, variables: Record<string, unknown>) =>
      strapi.execute(qid, variables, adminToken(), context.fetch);
    const who = { projectId: String(params.projectId), readerId: String(context.userId) };
    if (params.before) {
      return readEarlierMessages(exec, { ...who, forumIds: params.forumIds ?? [], before: String(params.before) });
    }
    return readMissionTimeline(exec, { ...who, id: String(params.id) });
  },
  paramSchema: {
    projectId: { type: 'string', required: true, description: 'The rikma the subject belongs to' },
    kind: { type: 'string', required: true, validate: (v) => v === 'mission', description: "'mission'" },
    id: { type: 'string', required: true, description: 'bm-<id> | om-<id> | pendm-<id>' },
    before: { type: 'string', required: false, description: "The last page's `nextBefore`" },
    forumIds: { type: 'array', required: false, description: 'With `before`: the conversations of the first page' }
  },
  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId' },
      errorMessage: 'Only members of the rikma can read its timeline'
    }
  ],
  updateStrategy: { type: 'none' }
};

export const forumReadActions = [getUserForumsConfig, getForumThreadConfig, getSubjectTimelineConfig];
