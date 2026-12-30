import type { ActionConfig } from '../types.js';
import { ActionError } from '../errors.js';

/** Per card kind: the read of its forum, and the write that links a new one. */
const FORUM_QIDS = {
  pendm: ['getPendmChatForum', 'linkForumToPendm'],
  pmash: ['getPmashChatForum', 'linkForumToPmash'],
  maap: ['getMaapChatForum', 'linkForumToMaap'],
  decision: ['getDecisionChatForum', 'linkForumToDecision']
} as const;

/**
 * Ensure a chat forum exists for a pendm (mission vote), a pmash (resource vote) or a
 * maap (a resource on its way: where and when it is brought)
 * and return its forumId. Mirrors ensureSheirutpendForum: the forum is created
 * with a direct project link so forumAccess resolves participants = project
 * members (the voters), and linked back to the pendm/pmash via its `forums`
 * relation so we never create a second forum for the same card.
 *
 * Once a forumId exists, the card sends through the generic `createChatMessage`
 * action (realtime socket + push/email/telegram), replacing the old per-card
 * `diun` discussion store.
 */
export const ensureVoteForumConfig: ActionConfig = {
  key: 'ensureVoteForum',
  description:
    'Ensure a chat forum exists for a pendm/pmash/maap/decision card and return its forumId',
  graphqlOperation: async (params, context, { strapi }) => {
    const { entityType, entityId, forumId } = params;
    const publishedAt = new Date().toISOString();

    if (!Object.hasOwn(FORUM_QIDS, entityType)) {
      throw new Error('entityType must be "pendm", "pmash", "maap" or "decision"');
    }
    if (!entityId) throw new Error('entityId is required');

    // Short-circuit when the caller already knows the forum.
    if (forumId) {
      return {
        success: true,
        forumId: String(forumId),
        created: false,
        entityType,
        entityId: String(entityId)
      };
    }

    const [getQid, linkQid] = FORUM_QIDS[entityType as keyof typeof FORUM_QIDS];

    const getRes = await strapi.execute(
      getQid,
      { id: String(entityId) },
      context.jwt,
      context.fetch
    );
    const entity = getRes?.data?.[entityType]?.data;
    if (!entity) throw new Error(`${entityType} not found`);

    // The cycles of a recurring resource share the talk of the resource itself.
    const engine = entity.attributes?.mashabetahalich?.data;
    const existingForumId =
      entity.attributes?.forums?.data?.[0]?.id ??
      engine?.attributes?.forums?.data?.[0]?.id ??
      entity.attributes?.forum?.data?.id;
    // The rule below checked membership in the rikma the client named. The card must be of
    // that rikma, or a member of one could open the talk of another.
    const ofRikmas: string[] = [
      entity.attributes?.project?.data,
      engine?.attributes?.project?.data,
      ...(entity.attributes?.projects?.data ?? [])
    ]
      .filter((p) => p?.id != null)
      .map((p) => String(p.id));
    if (params.projectId && ofRikmas.length > 0 && !ofRikmas.includes(String(params.projectId))) {
      throw new ActionError('FORBIDDEN', `${entityType} ${entityId} does not belong to project ${params.projectId}`);
    }
    // A Decision links to `projects` (m2m) + names itself `decisionName`;
    // pendm/pmash use a singular `project` + `name`.
    const projectId =
      params.projectId ||
      entity.attributes?.project?.data?.id ||
      entity.attributes?.projects?.data?.[0]?.id ||
      engine?.attributes?.project?.data?.id ||
      null;

    if (existingForumId) {
      return {
        success: true,
        forumId: String(existingForumId),
        created: false,
        entityType,
        entityId: String(entityId),
        projectId: projectId ? String(projectId) : null
      };
    }

    if (!projectId) throw new Error('Project ID could not be resolved');

    const subject =
      entity.attributes?.name || entity.attributes?.decisionName
        ? `${entity.attributes.name ?? entity.attributes.decisionName}`
        : entityType === 'pendm'
          ? 'Mission vote chat'
          : entityType === 'pmash' || entityType === 'maap'
            ? 'Resource vote chat'
            : 'Sale consent chat';

    const createRes = await strapi.execute(
      ...(engine
        ? (['mrCreateForumMashab', { pid: String(projectId), mashabId: String(engine.id), da: publishedAt }] as const)
        : (['66CreateForumForAsk', { publishedAt, subject, pid: String(projectId) }] as const)),
      context.jwt,
      context.fetch
    );
    if (createRes?.errors) {
      console.error('Failed to create vote forum:', createRes.errors);
      throw new Error('Failed to create forum');
    }

    const newForumId = createRes?.data?.createForum?.data?.id;
    if (!newForumId) throw new Error('Failed to create forum');

    const linkRes = engine ? null : await strapi.execute(
      linkQid,
      { id: String(entityId), forumId: newForumId },
      context.jwt,
      context.fetch
    );
    if (linkRes?.errors) {
      console.error(`Failed to link forum to ${entityType}:`, linkRes.errors);
      throw new Error(`Failed to link forum to ${entityType}`);
    }

    return {
      success: true,
      forumId: String(newForumId),
      created: true,
      entityType,
      entityId: String(entityId),
      projectId: String(projectId)
    };
  },
  paramSchema: {
    entityType: { type: 'string', required: true },
    entityId: { type: 'string', required: true },
    projectId: { type: 'string', required: false },
    forumId: { type: 'string', required: false }
  },
  authRules: [
    { type: 'jwt' },
    { type: 'projectMember', config: { projectIdParam: 'projectId' } }
  ],
  updateStrategy: {
    type: 'none',
    config: {}
  }
};
