/**
 * Create Weave — the "יצירת רקמה" flow from baci.svelte, moved server-side.
 *
 * Reusable project-creation action so the JWT never reaches the client:
 *   1. Mint any vallues the user typed that don't exist yet (collect their ids).
 *   2. Create the project (weave) with the creator as the sole member.
 *
 * The cover-image upload stays a separate step (the client posts the file to
 * the /api/upload proxy, which injects the cookie JWT, and passes the returned
 * imageId here). Site-activity logging (/api/ste) stays on the client — it's a
 * same-origin internal endpoint with no token involved.
 */

import { warmVocab } from '$lib/server/translation/vocabImport.js';
import { normalizeCode } from '$lib/money/currencies.js';
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { actionTranslator, moderationReasons } from '../actionErrors.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { normalizeSplitRule } from '$lib/haluka/splitRule';
import { applySplitRule, runAs } from '$lib/server/haluka/splitSchedule';

const handler: ActionExecutionHandler = async (params, context, util) => {
  const { strapi } = util;
  const t = actionTranslator(context.lang);
  const {
    projectName,
    publicDescription,
    descripFor,
    linkToWebsite,
    restime,
    timeToP,
    imageId,
    isOt,
    currency,
    splitRule,
    vallueIds = [],
    newVallueNames = []
  } = params as {
    projectName: string;
    publicDescription?: string | null;
    descripFor?: string | null;
    linkToWebsite?: string | null;
    restime?: string | null;
    timeToP?: string | null;
    imageId?: string | number | null;
    isOt?: boolean;
    currency?: string | null;
    splitRule?: unknown;
    vallueIds?: (string | number)[];
    newVallueNames?: string[];
  };

  if (!projectName || !String(projectName).trim()) {
    throw new Error(t('server.error.rikmaNameRequired'));
  }

  const now = new Date().toISOString();

  // 1) Create any new vallues the user typed, collect every resolved id.
  const resolvedVallueIds: string[] = vallueIds.map(String);
  const addedVallues: string[] = [];
  for (const name of newVallueNames) {
    const trimmed = String(name).trim();
    if (!trimmed) continue;
    try {
      const vRes = await strapi.execute(
        'crVallue',
        { valueName: trimmed, publishedAt: now },
        context.jwt,
        context.fetch
      );
      const id = vRes?.data?.createVallue?.data?.id;
      if (id) {
        resolvedVallueIds.push(String(id));
        addedVallues.push(trimmed);
      }
    } catch (e) {
      console.warn('[createWeave] createVallue failed (skipped):', trimmed, e);
    }
  }
  if (addedVallues.length) void warmVocab(addedVallues, context.fetch as typeof fetch);

  // 2) Create the project (weave) with the creator as the sole member.
  const pRes = await strapi.execute(
    'crWeaveFull',
    {
      members: [String(context.userId)],
      projectName: String(projectName).trim(),
      publicDescription: publicDescription ?? null,
      descripFor: descripFor ?? null,
      linkToWebsite: linkToWebsite ?? null,
      vallues: resolvedVallueIds,
      restime: restime || null,
      timeToP: timeToP || null,
      profilePic: imageId ? String(imageId) : null,
      // The currency this rikma keeps its books in (PLAN_MULTI_CURRENCY D-C8):
      // the founder's own, unless they picked another. Null stays legacy ILS.
      currencyCode: normalizeCode(currency),
      isOt: isOt ?? false,
      publishedAt: now
    },
    context.jwt,
    context.fetch
  );

  const project = pRes?.data?.createProject?.data;
  if (!project?.id) throw new Error(t('server.error.rikmaCreateFailed'));

  // When the rikma splits its profits, chosen at birth (PLAN_SPLIT_SCHEDULE). The
  // founder is the only member, so there is nobody to ask: the rule is written and
  // its first run opened. A failure (1.0b not deployed) leaves the rikma on the
  // legacy rule — a member proposes — and never fails the creation itself.
  const rule = splitRule == null ? null : normalizeSplitRule(splitRule);
  if (rule && rule.freq !== 'onPropose') {
    try {
      await applySplitRule(runAs(strapi, context.fetch), String(project.id), rule, new Date());
    } catch (e) {
      console.warn('[createWeave] split rule not set (left on proposal):', (e as Error)?.message);
    }
  }

  return {
    data: {
      projectId: String(project.id),
      projectName: project.attributes?.projectName ?? String(projectName).trim()
    },
    updateStrategy: { type: 'none' as const }
  };
};

export const createWeaveConfig: ActionConfig = {
  key: 'createWeave',
  description:
    'Create a new weave (project / "רקמה") with the creator as sole member. Mints any new vallues first, then creates the project with all form fields. Reusable project-creation flow; keeps the JWT server-side.',
  graphqlOperation: handler,
  paramSchema: {
    projectName: { type: 'string', required: true },
    publicDescription: { type: 'string', required: false },
    descripFor: { type: 'string', required: false },
    linkToWebsite: { type: 'string', required: false },
    restime: { type: 'string', required: false },
    timeToP: { type: 'string', required: false },
    imageId: { type: 'string', required: false },
    isOt: { type: 'boolean', required: false },
    currency: { type: 'string', required: false, description: 'ISO-4217 code the rikma keeps its books in (PLAN_MULTI_CURRENCY)' },
    splitRule: { type: 'object', required: false, description: 'When the rikma splits its profits (PLAN_SPLIT_SCHEDULE): { freq: onPropose|daily|weekly|monthly|yearly, weekday?, day?, month? }' },
    vallueIds: { type: 'array', required: false },
    newVallueNames: { type: 'array', required: false }
  },
  authRules: [{ type: 'jwt', errorMessage: 'Must be logged in to create a weave' }],
  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (_p, r, ctx) =>
      scopeList([scope('project', r?.data?.projectId), scope('user', ctx.userId)]),
  },
};
