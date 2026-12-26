/**
 * Create Personal Matanot — PLAN_USER_OFFERINGS §3.3 (M3).
 *
 * A user creates a fixed-price product without opening a rikma first. Three
 * hosting modes (the create-product flow's rikma choice):
 *  - default          → the home rikma (ensurePersonalRikmaFor), with
 *                       origin='personal' + owner_user so /gift shows the user.
 *  - projectId        → an existing rikma the caller is a member of
 *                       (same behaviour as creating from that rikma's moach).
 *  - newRikmaName     → a fresh named rikma is created first (crWeaveFull,
 *                       caller = sole member) and hosts the product.
 * A product published from a prepared draft (/me?action=createproduct) carries a
 * `draftKey`: the same draft published twice — a double click, a refresh, the link
 * opened again — answers with the product it already made ($lib/prefill/productDraft).
 * All modes ride the existing /gift → sheirutpend sale flow untouched;
 * single-member consensus matures immediately.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { screenLabel } from '../../vocab/moderation.js';
import { ActionError } from '../errors.js';
import { actionTranslator, moderationReasons } from '../actionErrors.js';
import { ensurePersonalRikmaFor, soleRikmaNamed } from './ensurePersonalRikma.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { httpsUrl, isDraftKey, locationMode } from '$lib/prefill/productDraft';

const KINDS = ['total', 'monthly', 'yearly', 'daily', 'unlimited'] as const;

/** Drafts being published right now, by member and draft: the second click waits for the first. */
const publishing = new Map<string, Promise<any>>();

const handler: ActionExecutionHandler = async (params, context, util) => {
  if (params.draftKey == null) return create(params, context, util);
  if (!isDraftKey(params.draftKey)) throw new ActionError('VALIDATION_FAILED', 'draftKey is malformed');
  const slot = `${context.userId}:${params.draftKey}`;
  const already = publishing.get(slot);
  if (already) return already;
  const run = Promise.resolve(publishDraft(params, context, util)).finally(() => publishing.delete(slot));
  publishing.set(slot, run);
  return run;
};

const publishDraft: ActionExecutionHandler = async (params, context, util) => {
  const res = await util.strapi.execute(
    'productByDraftKey',
    { uid: String(context.userId), key: params.draftKey },
    undefined,
    context.fetch
  );
  const made = res?.data?.matanots?.data?.[0];
  if (!made) return create(params, context, util);
  return {
    data: {
      matanotId: String(made.id),
      projectId: String(made.attributes?.projectcreates?.data?.[0]?.id ?? ''),
      origin: made.attributes?.origin ?? 'personal',
      alreadyPublished: true
    },
    updateStrategy: { type: 'none' as const }
  };
};

/** The cover at a public address → an upload id. Before anything is created, so a bad picture leaves nothing behind. */
async function storeCover(raw: unknown, t: ReturnType<typeof actionTranslator>): Promise<string> {
  const url = httpsUrl(raw);
  if (!url) throw new ActionError('VALIDATION_FAILED', t('server.error.coverUnreadable'));
  const { fetchPublicImage, storeCheckedImage } = await import('$lib/server/media/mediaStore');
  const { URL_MAX_BYTES } = await import('$lib/media/imagePolicy.js');
  try {
    const got = await fetchPublicImage(url);
    const stored = await storeCheckedImage({
      bytes: got.bytes,
      declaredMime: got.declared,
      fileName: got.fileName,
      maxBytes: URL_MAX_BYTES
    });
    return stored.uploadId;
  } catch (e) {
    console.warn('[createPersonalMatanot] cover refused:', (e as Error)?.message);
    throw new ActionError('VALIDATION_FAILED', t('server.error.coverUnreadable'));
  }
}

const create: ActionExecutionHandler = async (params, context, util) => {
  const { strapi } = util;
  // ActionError messages reach the screen verbatim — in the caller's language,
  // not in Hebrew (PLAN_EN_READINESS stage 4.1).
  const t = actionTranslator(context.lang);
  const ctx = {
    userId: context.userId as string,
    jwt: context.jwt as string,
    fetch: context.fetch as typeof fetch,
    lang: context.lang
  };

  const name = String(params.name ?? '').trim();
  if (!name) throw new ActionError('VALIDATION_FAILED', t('server.error.nameRequired'));
  const price = Number(params.price);
  if (!price || price <= 0) throw new ActionError('VALIDATION_FAILED', t('server.error.priceRequired'));
  const kindOf = KINDS.includes(params.kindOf) ? params.kindOf : 'total';

  // Inline moderation — same non-bypassable screen as the vocab pipeline.
  const verdict = screenLabel(name, { checkLength: false });
  if (verdict.flagged) {
    throw new ActionError('VALIDATION_FAILED', t('server.error.nameRejected', { reasons: moderationReasons(verdict.reasons, t) }));
  }

  const draftKey: string | null = params.draftKey ?? null;
  const picId = params.picId
    ? String(params.picId)
    : params.coverUrl
      ? await storeCover(params.coverUrl, t)
      : null;

  // ── Resolve the hosting rikma (see header) ────────────────────────────────
  let hostProjectId: string;
  let origin: 'personal' | 'project' = 'personal';
  const requestedProjectId = params.projectId ? String(params.projectId) : null;
  const newRikmaName = params.newRikmaName ? String(params.newRikmaName).trim() : null;

  if (requestedProjectId) {
    const pRes = await strapi.execute(
      '274getProjectMembers',
      { pid: requestedProjectId },
      ctx.jwt,
      ctx.fetch
    );
    const members = pRes?.data?.project?.data?.attributes?.user_1s?.data ?? [];
    const isMember = members.some((m: any) => String(m.id) === String(ctx.userId));
    if (!isMember) throw new ActionError('UNAUTHORIZED', t('server.error.rikmaMembersOnly'));
    hostProjectId = requestedProjectId;
    origin = 'project';
  } else if (newRikmaName) {
    const rikmaVerdict = screenLabel(newRikmaName, { checkLength: false });
    if (rikmaVerdict.flagged) {
      throw new ActionError('VALIDATION_FAILED', t('server.error.nameRejected', { reasons: moderationReasons(rikmaVerdict.reasons, t) }));
    }
    // A first try that made the rikma and then failed on the product left it empty.
    const earlier = draftKey
      ? await soleRikmaNamed(ctx, strapi, newRikmaName, { withoutProducts: true })
      : null;
    const wRes = earlier ? null : await strapi.execute(
      'crWeaveFull',
      {
        members: [String(ctx.userId)],
        projectName: newRikmaName,
        publicDescription: null,
        descripFor: null,
        linkToWebsite: null,
        vallues: [],
        restime: 'sth',
        timeToP: null,
        profilePic: null,
        isOt: false,
        publishedAt: new Date().toISOString()
      },
      ctx.jwt,
      ctx.fetch
    );
    const project = earlier ? { id: earlier.projectId } : wRes?.data?.createProject?.data;
    if (!project?.id) throw new ActionError('CREATE_FAILED', t('server.error.rikmaCreateFailed'), wRes?.errors);
    hostProjectId = String(project.id);
    origin = 'project';
  } else {
    const home = await ensurePersonalRikmaFor(ctx, strapi);
    hostProjectId = home.projectId;
  }

  const location = params.location
    ? {
        lat: params.location.lat ?? null,
        lng: params.location.lng ?? null,
        radius: params.location.radius ?? null,
        location_hint: params.location.location_hint ?? null,
        location_mode: locationMode(params.location.location_mode) ?? null
      }
    : null;

  const mRes = draftKey
    ? await strapi.execute(
        'createDraftProduct',
        {
          data: {
            projectcreates: [hostProjectId],
            owner_user: origin === 'personal' ? String(ctx.userId) : null,
            origin,
            externalKey: draftKey,
            name,
            desc: params.descrip ?? '',
            price,
            quant: params.quant != null ? Number(params.quant) : null,
            kindOf,
            fixPrice: true,
            pricingMode: 'fixed',
            status_of_voting: 'active',
            appruved: true,
            pic: picId,
            location,
            publishedAt: new Date().toISOString()
          }
        },
        ctx.jwt,
        ctx.fetch
      )
    : origin === 'personal'
      ? await strapi.execute(
          '253createPersonalMatanotFromSp',
          {
            projectcreates: hostProjectId,
            ownerUser: String(ctx.userId),
            name,
            desc: params.descrip ?? '',
            price,
            quant: params.quant != null ? Number(params.quant) : null,
            kindOf,
            pic: picId,
            location,
            publishedAt: new Date().toISOString()
          },
          ctx.jwt,
          ctx.fetch
        )
      : await strapi.execute(
          '136createMatanot',
          {
            projectcreates: hostProjectId,
            name,
            desc: params.descrip ?? '',
            price,
            quant: params.quant != null ? Number(params.quant) : null,
            kindOf,
            pic: picId,
            location,
            // fixed | estimated | quote — the MCP passes it; anything else stays fixed.
            pricingMode: ['fixed', 'estimated', 'quote'].includes(params.pricingMode) ? params.pricingMode : 'fixed',
            status_of_voting: 'active',
            publishedAt: new Date().toISOString()
          },
          ctx.jwt,
          ctx.fetch
        );
  const matanotId = mRes?.data?.createMatanot?.data?.id;
  if (!matanotId) throw new ActionError('CREATE_FAILED', t('server.error.productCreateFailed'), mRes?.errors);

  return {
    data: { matanotId: String(matanotId), projectId: hostProjectId, origin },
    updateStrategy: { type: 'none' as const }
  };
};

export const createPersonalMatanotConfig: ActionConfig = {
  key: 'createPersonalMatanot',
  description:
    'Create a personal fixed-price product (Matanot origin=personal, owner_user) hosted on the caller home rikma; the regular /gift sale flow applies unchanged.',
  graphqlOperation: handler,
  paramSchema: {
    name: { type: 'string', required: true },
    descrip: { type: 'string', required: false, description: 'Description (stored in desc)' },
    price: { type: 'number', required: true },
    quant: { type: 'number', required: false, description: 'Available quantity' },
    kindOf: { type: 'string', required: false, description: "total|monthly|yearly|daily|unlimited (default 'total')" },
    picId: { type: 'string', required: false, description: 'Uploaded image id' },
    coverUrl: { type: 'string', required: false, description: 'https address of a cover to download and store (used when there is no picId)' },
    draftKey: { type: 'string', required: false, description: 'Key of the prepared draft this comes from; the same draft makes one product' },
    location: { type: 'object', required: false, description: 'ComponentNewLocation shape' },
    pricingMode: { type: 'string', required: false, description: 'fixed|estimated|quote, rikma-hosted products only (default fixed)' },
    projectId: { type: 'string', required: false, description: 'Host on this existing rikma (caller must be a member)' },
    newRikmaName: { type: 'string', required: false, description: 'Create a fresh rikma with this name to host the product' }
  },
  authRules: [{ type: 'jwt', errorMessage: 'Must be logged in' }],
  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (_p, r) =>
      scopeList([scope('project', r?.data?.projectId), scope('product', r?.data?.matanotId)]),
  },
};
