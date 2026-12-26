/**
 * Ensure Personal Rikma — PLAN_USER_OFFERINGS §3.1.
 *
 * Idempotently returns the caller's "home rikma" (the regular, one-member
 * project that hosts their personal offerings), creating it on first use.
 *
 * Design note: the created project carries NO special flag — it is a normal
 * rikma that happens to start with a single member. Every consent mechanism
 * already branches on member count (single member ⇒ instant consensus), and
 * the product direction is to invite partners into it, not to fence it off.
 * `user.personal_project` exists only so repeated publishes reuse the same
 * rikma instead of minting a new one each time.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { actionTranslator } from '../actionErrors.js';
import { homeRikmaName } from '$lib/offerings/homeRikmaName';

type MinimalContext = {
  userId: string | number;
  jwt: string;
  fetch: typeof fetch;
  /** Caller's language, for the one message this helper can throw. */
  lang?: string;
};

type StrapiExec = {
  execute: (
    qid: string,
    vars: Record<string, unknown>,
    jwt: string | undefined,
    f: typeof fetch
  ) => Promise<any>;
};

/**
 * A rikma the member alone is in, under exactly this name. It is how a creation
 * that stopped halfway is picked up again: the rikma was made, and what should
 * have followed (the link to the member, its first product) was not.
 * Read on the service token; a failed read only means "none found".
 */
export async function soleRikmaNamed(
  context: MinimalContext,
  strapi: StrapiExec,
  name: string,
  opts: { withoutProducts?: boolean } = {}
): Promise<{ projectId: string; projectName: string } | null> {
  const uid = String(context.userId);
  try {
    const res = await strapi.execute('rikmasOfMemberByName', { uid, name }, undefined, context.fetch);
    const hit = (res?.data?.projects?.data ?? []).find((p: any) => {
      const members = p?.attributes?.user_1s?.data ?? [];
      if (members.length !== 1 || String(members[0].id) !== uid) return false;
      return !opts.withoutProducts || !(p.attributes?.matanotofs?.data ?? []).length;
    });
    return hit ? { projectId: String(hit.id), projectName: hit.attributes?.projectName ?? name } : null;
  } catch (e) {
    console.warn('[ensurePersonalRikma] looking for an earlier rikma failed:', (e as Error)?.message);
    return null;
  }
}

/**
 * Point the member at their home rikma. The rikma already exists when this runs,
 * so a failure must not fail what the member asked for: it is tried again on the
 * service token, and after that the next call finds the rikma by its name.
 */
async function linkHomeRikma(context: MinimalContext, strapi: StrapiExec, pid: string) {
  const vars = { uid: String(context.userId), pid };
  for (const jwt of [context.jwt, undefined]) {
    try {
      const res = await strapi.execute('251setUserPersonalProject', vars, jwt, context.fetch);
      if (res?.data?.updateUsersPermissionsUser?.data?.id) return;
    } catch (e) {
      console.warn('[ensurePersonalRikma] linking the home rikma failed:', (e as Error)?.message);
    }
  }
}

/** Calls of one member at the same moment share one answer, so they make one rikma. */
const running = new Map<string, ReturnType<typeof ensureHome>>();

/**
 * Reusable helper so sibling actions (publishUserResourceAsProduct,
 * confirmMaagadQuorum…) can ensure the rikma without re-entering the registry.
 * Returns `{ projectId, projectName, created }`.
 */
export function ensurePersonalRikmaFor(
  context: MinimalContext,
  strapi: StrapiExec
): Promise<{ projectId: string; projectName: string; created: boolean }> {
  const uid = String(context.userId);
  const already = running.get(uid);
  if (already) return already;
  const run = ensureHome(context, strapi).finally(() => running.delete(uid));
  running.set(uid, run);
  return run;
}

async function ensureHome(
  context: MinimalContext,
  strapi: StrapiExec
): Promise<{ projectId: string; projectName: string; created: boolean }> {
  const t = actionTranslator(context.lang);
  const uid = String(context.userId);

  const uRes = await strapi.execute(
    '250getUserPersonalProject',
    { uid },
    context.jwt,
    context.fetch
  );
  const uAttrs = uRes?.data?.usersPermissionsUser?.data?.attributes ?? {};
  const existing = uAttrs.personal_project?.data;
  if (existing?.id) {
    return {
      projectId: String(existing.id),
      projectName: existing.attributes?.projectName ?? '',
      created: false
    };
  }

  const projectName = homeRikmaName(uAttrs.username);
  const now = new Date().toISOString();

  const earlier = await soleRikmaNamed(context, strapi, projectName);
  if (earlier) {
    await linkHomeRikma(context, strapi, earlier.projectId);
    return { ...earlier, created: false };
  }

  // Same creation path as the createWeave action (crWeaveFull): the caller is
  // the sole member; restime defaults to 72h ('sth') like matanotpend rounds.
  const pRes = await strapi.execute(
    'crWeaveFull',
    {
      members: [uid],
      projectName,
      publicDescription: null,
      descripFor: null,
      linkToWebsite: null,
      vallues: [],
      restime: 'sth',
      timeToP: null,
      profilePic: null,
      isOt: false,
      publishedAt: now
    },
    context.jwt,
    context.fetch
  );
  const project = pRes?.data?.createProject?.data;
  if (!project?.id) throw new Error(t('server.error.homeRikmaCreateFailed'));

  await linkHomeRikma(context, strapi, String(project.id));

  return {
    projectId: String(project.id),
    projectName: project.attributes?.projectName ?? projectName,
    created: true
  };
}

const handler: ActionExecutionHandler = async (_params, context, util) => {
  const { strapi } = util;
  const result = await ensurePersonalRikmaFor(
    {
      userId: context.userId as string,
      jwt: context.jwt as string,
      fetch: context.fetch as typeof fetch
    },
    strapi
  );

  return {
    data: result,
    updateStrategy: { type: 'none' as const }
  };
};

export const ensurePersonalRikmaConfig: ActionConfig = {
  key: 'ensurePersonalRikma',
  description:
    'Idempotently get-or-create the caller\'s home rikma (a regular one-member project) that hosts their personal offerings. Returns { projectId, projectName, created }.',
  graphqlOperation: handler,
  paramSchema: {},
  authRules: [{ type: 'jwt', errorMessage: 'Must be logged in' }],
  updateStrategy: { type: 'none' }
};
