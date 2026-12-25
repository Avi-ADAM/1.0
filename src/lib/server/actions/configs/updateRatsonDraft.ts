/**
 * Update / publish a wish draft — the concierge customer track.
 *
 * A draft is an ordinary Ratson with `status_ratson: 'draft'` (created by
 * `createRatson`). It is private — `109listOpenRatsons` never lists it and
 * /wish/[id] refuses it — and it is where a wish written before registration
 * lands once the account exists, so the customer can come back to it from
 * /concierge or the profile instead of finding it only in one browser.
 *
 * This action rewrites the draft's content and, with `publish: true`, turns it
 * into an open wish in the same write — the same Ratson id, so nothing that
 * already points at it (the profile badge, a shared link) goes stale. The
 * caller fires `matchRatson` afterwards, exactly as after `createRatson`.
 *
 * Owner-only, and only while the Ratson is still a draft: a published wish is
 * edited on /concierge/[id], never rewritten from the composer.
 *
 * The composer sends a row as a name and an importance, and nothing else. Hours, a
 * quantity or a note that came from elsewhere (the assistant, an offer) stay with the
 * row of that name. The rows of a wish developed in a plan are the plan's
 * (docs/inprogress/PLAN_LIVING_WISH.md §3.2): this action does not touch them.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { writeWishRestime } from '$lib/server/wish/clock.js';
import { requirePayers, signaturesFollow } from '$lib/server/wish/payers.js';
import { writeWishTrack } from '$lib/server/wish/pricingTrack';
import { writeGuestView } from '$lib/server/wish/guestView.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { keepMark, planMark } from '$lib/wishPlan/link.js';

const VALID_ACCESS = new Set(['personal', 'free_threshold', 'pay_to_access']);

const DETAILS = {
  extracted_missions: ['hoursEst', 'notes'],
  extracted_resources: ['quantityEst', 'kindOf', 'notes']
} as const;

/** What was sent, over what the saved row of the same name already says. */
function cleanComponents(list: unknown, saved: any[] | null | undefined, group: keyof typeof DETAILS): Record<string, unknown>[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((m) => {
      const name = String(m?.name || '').trim();
      const was = (saved ?? []).find((r) => String(r?.name ?? '').trim() === name);
      const details = DETAILS[group].map((k) => [k, m && k in m ? m[k] : was?.[k]] as const).filter(([, v]) => v != null && v !== '');
      return { name, importance: m?.importance === 'must' ? 'must' : 'nice', ...Object.fromEntries(details) };
    })
    .filter((m) => m.name);
}

const handler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const p = params as Record<string, any>;
  const ratsonId = p.ratsonId ? String(p.ratsonId) : '';
  if (!ratsonId) throw new Error('ratsonId is required');

  const ratRes = await strapi.execute(
    '105queryRatsonWithProposals',
    { id: ratsonId },
    context.jwt,
    context.fetch
  );
  const node = ratRes?.data?.ratson?.data;
  if (!node) throw new Error(`Ratson ${ratsonId} not found`);

  const owners = node.attributes?.users_permissions_users?.data ?? [];
  const isOwner = owners.some((o: any) => String(o.id) === String(context.userId));
  if (!isOwner) throw new Error('Only the wish owner may edit its draft');
  if (node.attributes?.status_ratson !== 'draft') {
    throw new Error('This wish is already published');
  }

  const publish = p.publish === true;
  const vars: Record<string, unknown> = { id: ratsonId };

  // Only the fields the composer actually sent — an omitted one keeps its value.
  if (typeof p.name === 'string') {
    const name = p.name.trim();
    if (publish && !name) throw new Error('Ratson name is required');
    if (name) {
      vars.name = name;
      vars.desc = typeof p.desc === 'string' ? p.desc : name;
    }
  }
  if (typeof p.longDes === 'string') vars.longDes = p.longDes;
  for (const key of ['startDate', 'finnishDate'] as const) {
    if (key in p) vars[key] = p[key] || null;
  }
  for (const key of ['allowJoin', 'bounti', 'isOnline'] as const) {
    if (typeof p[key] === 'boolean') vars[key] = p[key];
  }
  if (typeof p.totalbounti === 'number') vars.totalbounti = p.totalbounti;
  if (VALID_ACCESS.has(p.access_mode)) vars.access_mode = p.access_mode;
  for (const key of ['lat', 'lng', 'radius'] as const) {
    if (key in p) vars[key] = typeof p[key] === 'number' ? p[key] : null;
  }
  if ('location_hint' in p) vars.location_hint = p.location_hint || null;
  const saved = node.attributes ?? {};
  if (p.ai_meta && typeof p.ai_meta === 'object') vars.ai_meta = keepMark(p.ai_meta, saved.ai_meta);
  if (!planMark(saved.ai_meta)) {
    for (const group of ['extracted_missions', 'extracted_resources'] as const) {
      if (group in p) vars[group] = cleanComponents(p[group], saved[group], group);
    }
  }
  // Several people may pay for a wish that has a plan. What was written is saved either way,
  // so that they have something to sign; it is published once they all did.
  const together = !!planMark(saved.ai_meta);
  if (publish && !together) vars.status_ratson = 'open';

  await strapi.execute('100updateRatson', vars, context.jwt, context.fetch);

  if (together) {
    const after = { ...saved, ...vars };
    await signaturesFollow(strapi, context, ratsonId, saved, after);
    if (publish) {
      await requirePayers(strapi, context, ratsonId, after);
      await strapi.execute('100updateRatson', { id: ratsonId, status_ratson: 'open' }, context.jwt, context.fetch);
    }
  }

  // The advanced setting — how long the other side has to answer proposals. Best-effort: the
  // wish runs at 48 h without it, and the owner can set it again from the wish page.
  if (typeof p.restime === 'string' && p.restime) {
    try {
      await writeWishRestime(strapi, context, ratsonId, p.restime);
    } catch (err) {
      console.warn('[updateRatsonDraft] could not set the wish pace (non-fatal):', err);
    }
  }

  // How the money works (PLAN_DEAL_PRICING_TRACKS P2); `null` is "not sure", omitted keeps it.
  if ('pricingTrack' in p) {
    try {
      await writeWishTrack(strapi, context, ratsonId, p.pricingTrack ?? null);
    } catch (err) {
      console.warn('[updateRatsonDraft] could not set the pricing track (non-fatal):', err);
    }
  }

  // Published under the wording that says anyone may open it (createRatson does the same).
  // Only on publishing: nobody but the owner reads a draft, whatever it says.
  if (publish && p.guestView === true && (vars.access_mode ?? node.attributes?.access_mode) === 'free_threshold') {
    try {
      await writeGuestView(strapi, context, ratsonId, true);
    } catch (err) {
      console.warn('[updateRatsonDraft] could not open the wish to guests (non-fatal):', err);
    }
  }

  return {
    success: true,
    ratsonId,
    status: publish ? 'open' : 'draft'
  };
};

export const updateRatsonDraftConfig: ActionConfig = {
  key: 'updateRatsonDraft',
  description:
    "Owner saves a wish draft's content, or publishes it (status draft → open).",
  graphqlOperation: handler,
  paramSchema: {
    ratsonId: { type: 'string', required: true },
    publish: { type: 'boolean', required: false },
    name: { type: 'string', required: false },
    desc: { type: 'string', required: false },
    longDes: { type: 'string', required: false },
    startDate: { type: 'string', required: false },
    finnishDate: { type: 'string', required: false },
    allowJoin: { type: 'boolean', required: false },
    bounti: { type: 'boolean', required: false },
    totalbounti: { type: 'number', required: false },
    pricingTrack: { type: 'string', required: false, description: 'atCost | fixed | null ("not sure"); omit to keep' },
    access_mode: { type: 'string', required: false },
    guestView: { type: 'boolean', required: false, description: 'On publish: the owner agreed that people without an account may open the page' },
    isOnline: { type: 'boolean', required: false },
    lat: { type: 'number', required: false },
    lng: { type: 'number', required: false },
    radius: { type: 'number', required: false },
    location_hint: { type: 'string', required: false },
    ai_meta: { type: 'object', required: false },
    restime: { type: 'string', required: false, description: 'How long the other side has to answer proposals: feh (48 h, default) | sth | nsh | sevend' },
    extracted_missions: { type: 'array', required: false },
    extracted_resources: { type: 'array', required: false }
  },
  authRules: [{ type: 'jwt', errorMessage: 'Must be logged in to edit a wish' }],

  realtime: {
    scopes: (p) =>
      scopeList([scope('wish', p.ratsonId)]),
  },
};
