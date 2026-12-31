/**
 * Create Complex Matanot Action
 *
 * Creates a Matanot product with pricingMode='estimated' (or 'fixed' if mode=simple)
 * plus its bill-of-materials: recipeMissions + recipeResources, all wrapped in a
 * Process anchor so the product gets a main forum and per-item mapping forums.
 *
 * MVP scope:
 *  - creates the matanot row with the new fields
 *  - creates a Process anchor (createProcess) and links matanot.process
 *  - persists each recipeMission / recipeResource row
 *  - returns { matanot, processId, mainForumId, recipeMissionIds, recipeResourceIds }
 *
 * Out of scope for MVP (handled later milestones):
 *  - matanotpend (internal vote) — single-member projects skip it; multi-member
 *    just creates the product in status='voting' and uses the existing addVote on
 *    the main forum until the dedicated entity ships.
 *  - real Mesimabetahalich / Pmash creation per recipe row (M5/M6).
 *
 * A recipe line either proposes something new (a Pendm / Pmash, voted on with
 * the product) or links to what the rikma already has: `mesimabetahalichId` /
 * `mashabetahalichId` (in progress), or `openMissionId` / `openMashaabimId`
 * (open). The caller may create those through createMission / createResource
 * first — the rikma import does, in a one-member rikma. A new mission line in a
 * one-member rikma that arrives without one (the product composer) is opened
 * here through createMission, so the founder never gets a vote only they could
 * answer; a multi-member rikma's new lines are always proposals.
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { ENTRY_CURRENCY_PARAM, entryFields, normalizeEntry } from '$lib/server/money/normalizeEntry.js';
import { storedBase } from '$lib/missions/riskRate';
import { roundTo } from '$lib/money/currencies.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { storedCostShape } from '$lib/pooling/priceCurve';
import { resourceKindOf as mapResourceKindOf } from '$lib/shop/bomEditor';

// Lazy: the action registry imports this config, so a static import would cycle.
const runAction = async (key: string, params: Record<string, unknown>, context: any) => {
  const { actionService } = await import('$lib/server/actions/index.js');
  return actionService.executeAction(key, params, context);
};

type RecipeMissionInput = {
  pendmId?: string | null;
  missionId?: string | null; // legacy UI alias for pendmId
  mesimabetahalichId?: string | null;
  /** An open mission of this rikma the line stands for (already created). */
  openMissionId?: string | null;
  name?: string;
  hoursPerUnit?: number;
  unitsPerProduct?: number;
  ratePerHour?: number;
  /** What of `ratePerHour` is not for the risk ($lib/missions/riskRate). */
  baseRate?: number | null;
  mode?: 'createNew' | 'consumeExisting';
  assignedMemberId?: string | null;
  onlyPartOf?: boolean;
  notes?: string;
  /** Recurring (monthly) mission — `iskvua` on the proposal. */
  iskvua?: boolean;
  /** PLAN_POOL_PRODUCT §3.1 — perUnit (null) / shared / stepped. */
  costShape?: string | null;
  stepCapacity?: number | null;
};

type RecipeResourceInput = {
  pmashId?: string | null;
  mashabetahalichId?: string | null;
  /** An open resource of this rikma the line stands for (already created). */
  openMashaabimId?: string | null;
  name?: string;
  quantityPerUnit?: number;
  /** The whole value of a unit; with a risk premium, `basePrice` is what it is without it. */
  pricePerUnit?: number;
  basePrice?: number | null;
  kindOf?: string;
  mode?: 'createNew' | 'consumeExisting' | 'reuseSp';
  assignedMemberId?: string | null;
  onlyPartOf?: boolean;
  notes?: string;
  /** A monthly / yearly expense that runs on — `recurring` on the proposal. */
  recurring?: boolean;
  cycleSize?: number;
  /** PLAN_POOL_PRODUCT §3.1 — perUnit (null) / shared / stepped. */
  costShape?: string | null;
  stepCapacity?: number | null;
};

const RECURRABLE_KINDOF = new Set(['monthly', 'yearly']);

const idOf = (v: unknown): string | null => {
  const s = v == null ? '' : String(v).trim();
  return /^\d+$/.test(s) ? s : null;
};

function buildLocationInput(
  isOnline?: boolean,
  lat?: number | null,
  lng?: number | null,
  radius?: number | null,
  location_hint?: string | null
): Record<string, unknown> | null {
  if (lat == null && lng == null && !location_hint && isOnline === undefined) return null;
  const loc: Record<string, unknown> = {};
  if (lat != null) loc.lat = lat;
  if (lng != null) loc.lng = lng;
  if (radius != null) loc.radius = Math.round(radius);
  if (location_hint) loc.location_hint = location_hint;
  if (isOnline === true) loc.location_mode = 'online';
  return Object.keys(loc).length > 0 ? loc : null;
}

const handler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const {
    projectId,
    name,
    desc = '',
    pricingMode = 'estimated',
    marginPct = 0,
    estimatedPrice = 0,
    currency = 'ILS',
    fixedPrice = 0,
    kindOf = 'total',
    quant = 1,
    unlimitedM = false,
    dates = null,
    datef = null,
    oneForeProject = false,
    picId = null,
    isOnline = undefined,
    lat = null,
    lng = null,
    radius = null,
    location_hint = null,
    recipeMissions = [],
    recipeResources = [],
    discoveryKeywords = null,
    categoryIds = []
  } = params as {
    projectId: string;
    name: string;
    desc?: string;
    pricingMode?: 'fixed' | 'estimated' | 'quote';
    marginPct?: number;
    estimatedPrice?: number;
    currency?: string;
    fixedPrice?: number;
    kindOf?: 'total' | 'monthly' | 'yearly' | 'unlimited';
    quant?: number;
    unlimitedM?: boolean;
    dates?: string | null;
    datef?: string | null;
    oneForeProject?: boolean;
    picId?: string | null;
    isOnline?: boolean;
    lat?: number | null;
    lng?: number | null;
    radius?: number | null;
    location_hint?: string | null;
    recipeMissions?: RecipeMissionInput[];
    recipeResources?: RecipeResourceInput[];
    discoveryKeywords?: string | null;
    categoryIds?: string[];
  };

  const now = new Date().toISOString();
  // A product priced by quote with no bill of materials (a grocery basket) is a
  // simple product whose price is set per request — not a complex one: no
  // BOM vote, and its listed price (a delivery fee / "from") stays as typed.
  const quoteSimple =
    pricingMode === 'quote' && !recipeMissions?.length && !recipeResources?.length;
  const isComplex = pricingMode !== 'fixed' && !quoteSimple;
  const locationInput = buildLocationInput(isOnline, lat, lng, radius, location_hint);

  // Determine member count once (used to decide whether to open a matanotpend
  // flow — deferred for MVP).
  const projectData = await strapi.execute(
    '3projectJSONQue',
    { pid: projectId },
    context.jwt,
    context.fetch
  );
  const memberCount =
    projectData?.data?.project?.data?.attributes?.user_1s?.data?.length ?? 1;
  const multiMember = memberCount > 1;

  // Recipe lines that link to an open mission / resource: read each one before
  // anything is written. It must be this rikma's — the link writes its
  // proposal relation, which is one-to-one, so a foreign id would rewire
  // another rikma's mission.
  const openMissions = new Map<string, any>();
  const openMashaabims = new Map<string, any>();
  if (isComplex) {
    const belongs = (attrs: any) => String(attrs?.project?.data?.id ?? '') === String(projectId);
    for (const m of recipeMissions) {
      const id = idOf(m.openMissionId);
      if (!id || openMissions.has(id)) continue;
      const res = await strapi.execute('384getRecipeOpenMission', { id }, context.jwt, context.fetch);
      const attrs = res?.data?.openMission?.data?.attributes;
      if (!attrs || !belongs(attrs)) throw new Error(`Open mission ${id} is not part of this rikma`);
      openMissions.set(id, attrs);
    }
    for (const r of recipeResources) {
      const id = idOf(r.openMashaabimId);
      if (!id || openMashaabims.has(id)) continue;
      const res = await strapi.execute('385getRecipeOpenMashaabim', { id }, context.jwt, context.fetch);
      const attrs = res?.data?.openMashaabim?.data?.attributes;
      if (!attrs || !belongs(attrs)) throw new Error(`Open resource ${id} is not part of this rikma`);
      openMashaabims.set(id, attrs);
    }
  }

  // ── 1. Create process anchor (always, even simple products benefit from
  //       having a main forum once they ship) ────────────────────────────────
  let processId: string | null = null;
  let mainForumId: string | null = null;

  try {
    const processRes = await strapi.execute(
      '91createPartof',
      { default: false },
      context.jwt,
      context.fetch
    );
    processId = processRes?.data?.createPartof?.data?.id ?? null;

    if (processId) {
      const forumRes = await strapi.execute(
        '2forumCrBasic',
        { pid: projectId, da: now },
        context.jwt,
        context.fetch
      );
      mainForumId = forumRes?.data?.createForum?.data?.id ?? null;

      if (mainForumId) {
        await strapi.execute(
          '92updateForumSubject',
          {
            id: mainForumId,
            subject: `PROCESS::${processId}::${String(name).trim()}`,
            spec: 'general',
            done: false
          },
          context.jwt,
          context.fetch
        );
      }
    }
  } catch (err) {
    console.warn('[createComplexMatanot] process creation failed, continuing without:', err);
    processId = null;
    mainForumId = null;
  }

  // ── 2. Create matanot row ───────────────────────────────────────────────
  // Every figure on the form — the price and each recipe rate — was typed in
  // `currency`; the rikma counts in its own (PLAN_MULTI_CURRENCY C5). One
  // rate for the product and its whole bill of materials.
  const entry = await normalizeEntry({
    amounts: {
      price: isComplex ? Number(estimatedPrice) || 0 : Number(fixedPrice) || 0,
      estimatedPrice: Number(estimatedPrice) || 0
    },
    entryCurrency: currency,
    projectId,
    jwt: context.jwt as string,
    fetchFn: context.fetch as typeof fetch
  });
  const toRikma = (n: unknown) =>
    entry.entryRate ? roundTo((Number(n) || 0) * entry.entryRate, entry.currency) : Number(n) || 0;
  const matanotPrice = entry.values.price ?? 0;
  const statusOfVoting = isComplex ? (multiMember ? 'voting' : 'active') : 'active';

  const createMatanotVars: Record<string, unknown> = {
    projectcreates: projectId,
    name: String(name).trim(),
    desc: String(desc || ''),
    price: matanotPrice,
    quant: unlimitedM || kindOf === 'unlimited' ? -1 : Number(quant) || 1,
    kindOf,
    oneForeProject,
    pricingMode,
    marginPct: Number(marginPct) || 0,
    estimatedPrice: entry.values.estimatedPrice ?? 0,
    status_of_voting: statusOfVoting,
    publishedAt: now,
    ...entryFields(entry)
  };
  if (picId) createMatanotVars.pic = picId;
  if (dates) createMatanotVars.startDate = new Date(dates).toISOString();
  if (datef) createMatanotVars.finnishDate = new Date(datef).toISOString();
  if (processId) createMatanotVars.process = processId;
  if (locationInput) createMatanotVars.location = locationInput;

  const matanotRes = await strapi.execute(
    '136createMatanot',
    createMatanotVars,
    context.jwt,
    context.fetch
  );
  const matanot = matanotRes?.data?.createMatanot?.data;
  if (!matanot?.id) {
    throw new Error('Failed to create matanot');
  }
  const matanotId = String(matanot.id);

  // Synonyms / need-terms the concierge's text search also looks at (qid 203),
  // sent by a rikma import. A separate, best-effort write: the product is what
  // the member asked for, and a form that never sets keywords never touches
  // the field at all.
  const keywords = typeof discoveryKeywords === 'string' ? discoveryKeywords.trim().slice(0, 1000) : '';
  if (keywords) {
    try {
      // Service token: the qid is serviceAdmin-only, and the membership rule
      // of this action already ran.
      await strapi.execute(
        '371setMatanotDiscoveryKeywords',
        { id: matanotId, discoveryKeywords: keywords },
        undefined,
        context.fetch
      );
    } catch (err) {
      console.warn('[createComplexMatanot] discovery keywords not saved:', err);
    }
  }

  // Its broad domains (existing Category rows, resolved by the import) — what
  // matchRatson compares with a wish's own categories. Same best-effort write.
  const categories = Array.isArray(categoryIds)
    ? [...new Set(categoryIds.map(String).filter((id) => /^\d+$/.test(id)))].slice(0, 5)
    : [];
  if (categories.length) {
    try {
      await strapi.execute('375setMatanotCategories', { id: matanotId, categories }, undefined, context.fetch);
    } catch (err) {
      console.warn('[createComplexMatanot] categories not saved:', err);
    }
  }

  // ── 3. Persist recipe rows (complex only) ───────────────────────────────
  const recipeMissionIds: string[] = [];
  const recipeResourceIds: string[] = [];

  // How a line behaves in a group (PLAN_POOL_PRODUCT §3.1). perUnit writes
  // nothing — null is legacy perUnit — so a plain product saves as it always
  // did. Service token: the qids are serviceAdmin-only and the membership
  // rule of this action already ran.
  const saveCostShape = async (
    qid: '441setRecipeMissionCostShape' | '442setRecipeResourceCostShape',
    id: string,
    line: { costShape?: string | null; stepCapacity?: number | null }
  ) => {
    const shape = storedCostShape(line);
    if (!shape) return;
    try {
      await strapi.execute(qid, { id, ...shape }, undefined, context.fetch);
    } catch (err) {
      console.warn('[createComplexMatanot] cost shape not saved:', err);
    }
  };

  if (isComplex) {
    for (const m of recipeMissions) {
      const openMissionId = idOf(m.openMissionId);
      const missionMode =
        m.mode === 'consumeExisting' || openMissionId ? 'consumeExisting' : 'createNew';
      let pendmId: string | null = m.pendmId ?? m.missionId ?? null;

      // An open mission already in the rikma → link the proposal it came from.
      // One opened without a vote (a one-member rikma) has none, so its record
      // is written in the shape voteOnPendm leaves on consensus: archived and
      // pointing at the open mission. Nothing is put to a vote.
      if (!pendmId && openMissionId && !m.mesimabetahalichId) {
        const om = openMissions.get(openMissionId);
        pendmId = om?.pendm?.data?.id ? String(om.pendm.data.id) : null;
        if (!pendmId) {
          try {
            const anchorRes = await strapi.execute(
              '137createPendmForRecipe',
              {
                name: om?.name || m.name || `${String(name).trim()} - mission`,
                project: projectId,
                perhour: Number(om?.perhour) || 0,
                noofhours: Number(om?.noofhours) || 0,
                descrip: om?.descrip || m.notes || '',
                iskvua: om?.iskvua === true,
                archived: true,
                open_mission: openMissionId,
                publishedAt: now
              },
              context.jwt,
              context.fetch
            );
            pendmId = anchorRes?.data?.createPendm?.data?.id
              ? String(anchorRes.data.createPendm.data.id)
              : null;
          } catch (err) {
            console.warn('[createComplexMatanot] open-mission link failed:', err);
          }
        }
      }

      // A one-member rikma has nobody to vote with: the product is active at once
      // (statusOfVoting above), so its new mission is too — opened through
      // createMission exactly as the standalone form would (in progress for the
      // founder when they took it, open otherwise). The line keeps a decided
      // Pendm as its name record, in the shape voteOnPendm leaves on consensus.
      // A failure falls through to the vote path below, which loses nothing.
      let soloMesimaId: string | null = null;
      if (!multiMember && !pendmId && !openMissionId && missionMode === 'createNew' && !m.mesimabetahalichId) {
        const missionName = m.name || `${String(name).trim()} - mission`;
        const hours = (Number(m.hoursPerUnit) || 0) * (Number(m.unitsPerProduct) || 1);
        try {
          const created = await runAction('createMission', {
            projectId,
            missionName,
            descrip: m.notes || '',
            nhours: hours,
            valph: Number(m.ratePerHour) || 0,
            entryCurrency: currency,
            iskvua: m.iskvua === true,
            ...(m.assignedMemberId ? { assignedUserId: String(m.assignedMemberId) } : {}),
            ...(processId ? { processId } : {})
          }, context);
          const out = created?.data?.data ?? created?.data ?? {};
          const createdId = out.createdEntityId ? String(out.createdEntityId) : null;
          if (created?.success !== false && createdId) {
            if (out.createdEntityType === 'mesimabetahalich') soloMesimaId = createdId;
            const anchorRes = await strapi.execute(
              '137createPendmForRecipe',
              {
                name: missionName,
                project: projectId,
                perhour: toRikma(m.ratePerHour),
                noofhours: hours,
                descrip: m.notes || '',
                iskvua: m.iskvua === true,
                ...(m.assignedMemberId ? { rishon: m.assignedMemberId } : {}),
                archived: true,
                ...(out.createdEntityType === 'openMission' ? { open_mission: createdId } : {}),
                publishedAt: now
              },
              context.jwt,
              context.fetch
            );
            pendmId = anchorRes?.data?.createPendm?.data?.id
              ? String(anchorRes.data.createPendm.data.id)
              : null;
          }
        } catch (err) {
          console.warn('[createComplexMatanot] one-member mission not opened, falling back to a vote:', err);
        }
      }

      // New mission → spawn a global Pendm so the recipe has something to link to.
      if (!pendmId && !soloMesimaId && !openMissionId && missionMode === 'createNew' && !m.mesimabetahalichId) {
        try {
          const pendmVars: Record<string, unknown> = {
              name: m.name || `${String(name).trim()} - mission`,
              project: projectId,
              perhour: toRikma(m.ratePerHour),
              noofhours:
                (Number(m.hoursPerUnit) || 0) * (Number(m.unitsPerProduct) || 1),
              descrip: m.notes || '',
              publishedAt: now
            };
            if (m.assignedMemberId) pendmVars.rishon = m.assignedMemberId;
            if (m.iskvua === true) pendmVars.iskvua = true;
            const base = storedBase(m.ratePerHour, m.baseRate);
            if (base != null) pendmVars.baseRate = toRikma(base);
          const pendmRes = await strapi.execute(
            '137createPendmForRecipe',
            pendmVars,
            context.jwt,
            context.fetch
          );
          pendmId = pendmRes?.data?.createPendm?.data?.id
            ? String(pendmRes.data.createPendm.data.id)
            : null;
        } catch (err) {
          console.warn('[createComplexMatanot] createPendm failed:', err);
        }
      }

      const vars: Record<string, unknown> = {
        matanot: matanotId,
        hoursPerUnit: Number(m.hoursPerUnit) || 0,
        unitsPerProduct: Number(m.unitsPerProduct) || 1,
        ratePerHour: toRikma(m.ratePerHour),
        mode: missionMode,
        notes: m.notes || '',
        publishedAt: now
      };
      if (pendmId) vars.pendm = pendmId;
      const lineMesimaId = m.mesimabetahalichId || soloMesimaId;
      if (lineMesimaId) vars.mesimabetahalich = lineMesimaId;
      if (m.assignedMemberId) vars.assignedMember = m.assignedMemberId;
      if (processId) vars.partof = processId;

      try {
        const r = await strapi.execute(
          '125createMatanotRecipeMission',
          vars,
          context.jwt,
          context.fetch
        );
        const id = r?.data?.createMatanotRecipeMission?.data?.id;
        if (id) {
          recipeMissionIds.push(String(id));
          await saveCostShape('441setRecipeMissionCostShape', String(id), m);
        }
      } catch (err) {
        console.warn('[createComplexMatanot] recipeMission failed:', err);
      }
    }

    for (const r of recipeResources) {
      const openMashaabimId = idOf(r.openMashaabimId);
      const om = openMashaabimId ? openMashaabims.get(openMashaabimId) : null;
      const resourceMode =
        r.mode === 'consumeExisting' || openMashaabimId ? 'consumeExisting' : 'createNew';
      // A linked open resource keeps its own terms (a monthly rent stays monthly).
      const enumKindOf = mapResourceKindOf(om?.kindOf ?? r.kindOf);
      let pmashId: string | null = r.pmashId ?? null;

      // An open resource already in the rikma → link its proposal, or write one
      // in the shape voteOnPmash leaves on consensus (see the missions above).
      if (!pmashId && openMashaabimId && !r.mashabetahalichId) {
        pmashId = om?.pmash?.data?.id ? String(om.pmash.data.id) : null;
        if (!pmashId) {
          try {
            const anchorRes = await strapi.execute(
              '138createPmashForRecipe',
              {
                name: om?.name || r.name || `${String(name).trim()} - resource`,
                project: projectId,
                price: Number(om?.price) || 0,
                easy: Number(om?.easy) || Number(om?.price) || 0,
                hm: Number(om?.hm) || 1,
                kindOf: enumKindOf || 'total',
                descrip: om?.descrip || r.notes || '',
                ...(om?.recurring === true ? { recurring: true, cycleSize: Number(om?.cycleSize) || 1 } : {}),
                archived: true,
                open_mashaabim: openMashaabimId,
                publishedAt: now
              },
              context.jwt,
              context.fetch
            );
            pmashId = anchorRes?.data?.createPmash?.data?.id
              ? String(anchorRes.data.createPmash.data.id)
              : null;
          } catch (err) {
            console.warn('[createComplexMatanot] open-resource link failed:', err);
          }
        }
      }

      // One member: open it through createResource, as the missions above —
      // open, or brought by the founder (a recurring one runs at once as a
      // mashabetahalich). The line links it through a decided Pmash pointing at
      // the open resource, the shape voteOnPmash leaves. A failure (e.g. a
      // one-off monthly with no dates) falls back to the vote path below.
      let soloMashaId: string | null = null;
      if (!multiMember && !pmashId && !openMashaabimId && resourceMode === 'createNew' && !r.mashabetahalichId) {
        const resourceName = r.name || `${String(name).trim()} - resource`;
        const recurs = r.recurring === true && !!enumKindOf && RECURRABLE_KINDOF.has(enumKindOf);
        try {
          const created = await runAction('createResource', {
            projectId,
            name: resourceName,
            description: r.notes || '',
            price: Number(r.basePrice ?? r.pricePerUnit) || 0,
            easy: Number(r.pricePerUnit) || 0,
            hm: Number(r.quantityPerUnit) || 1,
            kindOf: enumKindOf || 'total',
            entryCurrency: currency,
            ...(recurs ? { recurring: true, cycleSize: Math.max(1, Math.floor(Number(r.cycleSize) || 1)) } : {}),
            ...(r.assignedMemberId ? { assignedUserId: String(r.assignedMemberId) } : {})
          }, context);
          const out = created?.data?.data ?? created?.data ?? {};
          const openId = out.id ? String(out.id) : null;
          if (created?.success !== false && openId && out.createdKind === 'OpenMashaabim') {
            if (out.mashabetahalichId) soloMashaId = String(out.mashabetahalichId);
            const anchorRes = await strapi.execute(
              '138createPmashForRecipe',
              {
                name: resourceName,
                project: projectId,
                price: toRikma(r.basePrice ?? r.pricePerUnit),
                easy: toRikma(r.pricePerUnit),
                hm: Number(r.quantityPerUnit) || 1,
                kindOf: enumKindOf || 'total',
                descrip: r.notes || '',
                ...(recurs ? { recurring: true, cycleSize: Math.max(1, Math.floor(Number(r.cycleSize) || 1)) } : {}),
                archived: true,
                open_mashaabim: openId,
                publishedAt: now
              },
              context.jwt,
              context.fetch
            );
            pmashId = anchorRes?.data?.createPmash?.data?.id
              ? String(anchorRes.data.createPmash.data.id)
              : null;
          }
        } catch (err) {
          console.warn('[createComplexMatanot] one-member resource not opened, falling back to a vote:', err);
        }
      }

      // New resource → spawn a Pmash template so the recipe has a link target.
      if (!pmashId && !soloMashaId && !openMashaabimId && resourceMode === 'createNew' && !r.mashabetahalichId) {
        try {
          const pmashVars: Record<string, unknown> = {
              name: r.name || `${String(name).trim()} - resource`,
              project: projectId,
              price: toRikma(r.basePrice ?? r.pricePerUnit),
              easy: toRikma(r.pricePerUnit),
              hm: Number(r.quantityPerUnit) || 1,
              kindOf: enumKindOf || 'total',
              descrip: r.notes || '',
              publishedAt: now
            };
            if (r.assignedMemberId) {
              pmashVars.isSelfProposal = true;
              pmashVars.selfProposalUser = r.assignedMemberId;
            }
            // A monthly / yearly expense that runs on stays recurring, so its
            // approval builds the engine (resolveRecurringPlan).
            if (r.recurring === true && enumKindOf && RECURRABLE_KINDOF.has(enumKindOf)) {
              pmashVars.recurring = true;
              pmashVars.cycleSize = Math.max(1, Math.floor(Number(r.cycleSize) || 1));
            }
          const pmashRes = await strapi.execute(
            '138createPmashForRecipe',
            pmashVars,
            context.jwt,
            context.fetch
          );
          pmashId = pmashRes?.data?.createPmash?.data?.id
            ? String(pmashRes.data.createPmash.data.id)
            : null;
        } catch (err) {
          console.warn('[createComplexMatanot] createPmash failed:', err);
        }
      }

      const vars: Record<string, unknown> = {
        matanot: matanotId,
        quantityPerUnit: Number(r.quantityPerUnit) || 0,
        pricePerUnit: toRikma(r.pricePerUnit),
        mode: resourceMode,
        notes: r.notes || '',
        publishedAt: now
      };
      if (enumKindOf) vars.kindOf = enumKindOf;
      if (pmashId) vars.pmash = pmashId;
      const lineMashaId = r.mashabetahalichId || soloMashaId;
      if (lineMashaId) vars.mashabetahalich = lineMashaId;
      if (r.assignedMemberId) vars.assignedMember = r.assignedMemberId;

      try {
        const resp = await strapi.execute(
          '128createMatanotRecipeResource',
          vars,
          context.jwt,
          context.fetch
        );
        const id = resp?.data?.createMatanotRecipeResource?.data?.id;
        if (id) {
          recipeResourceIds.push(String(id));
          await saveCostShape('442setRecipeResourceCostShape', String(id), r);
        }
      } catch (err) {
        console.warn('[createComplexMatanot] recipeResource failed:', err);
      }
    }
  }

  return {
    success: true,
    matanot,
    matanotId,
    processId,
    mainForumId,
    recipeMissionIds,
    recipeResourceIds,
    statusOfVoting,
    multiMember
  };
};

export const createComplexMatanotConfig: ActionConfig = {
  key: 'createComplexMatanot',
  description:
    'Create a Matanot product (simple or complex BOM) wrapped in a process anchor with a main forum',
  graphqlOperation: handler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    name: { type: 'string', required: true },
    desc: { type: 'string', required: false },
    pricingMode: { type: 'string', required: false },
    marginPct: { type: 'number', required: false },
    estimatedPrice: { type: 'number', required: false },
    currency: { ...ENTRY_CURRENCY_PARAM, description: 'ISO-4217 code every price on the form was typed in; converted to the rikma currency (PLAN_MULTI_CURRENCY)' },
    fixedPrice: { type: 'number', required: false },
    kindOf: { type: 'string', required: false },
    quant: { type: 'number', required: false },
    unlimitedM: { type: 'boolean', required: false },
    dates: { type: 'string', required: false },
    datef: { type: 'string', required: false },
    oneForeProject: { type: 'boolean', required: false },
    picId: { type: 'string', required: false },
    isOnline: { type: 'boolean', required: false },
    lat: { type: 'number', required: false },
    lng: { type: 'number', required: false },
    radius: { type: 'number', required: false },
    location_hint: { type: 'string', required: false },
    recipeMissions: { type: 'array', required: false },
    recipeResources: { type: 'array', required: false },
    discoveryKeywords: { type: 'string', required: false, description: 'Comma-separated synonyms / need-terms for concierge discovery (rikma import)' },
    categoryIds: { type: 'array', required: false, description: "Category ids (default locale) - the product's broad domains (rikma import)" }
  },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be logged in to create a product' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId' },
      errorMessage: 'Only project members can create products'
    }
  ],
  notification: {
    recipients: {
      type: 'projectMembers',
      config: {
        projectIdParam: 'projectId',
        excludeSender: true
      }
    },
    templates: {
      title: {
        he: 'מוצר חדש להצבעה',
        en: 'New product for vote',
        ar: 'منتج جديد للتصويت'
      },
      body: {
        he: 'נוצר מוצר חדש בשם "{{name}}"',
        en: 'A new product "{{name}}" was created',
        ar: 'تم إنشاء منتج جديد "{{name}}"'
      }
    },
    // Every other member is asked to vote on the new product.
    intent: 'consent',
    metadata: {
      priority: 'normal',
      url: '/gift/{{matanotId}}'
    }
  },

  realtime: {
    scopes: (p, r) =>
      scopeList([scope('project', p.projectId), scope('product', r?.matanotId), scope('process', r?.processId)]),
  },
};
