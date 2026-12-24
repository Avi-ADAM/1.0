/**
 * Turn a product's bill of materials into live work in its rikma, for one deal.
 *
 * Moved out of `createSheirutFromPending` (behaviour unchanged there) so the
 * off-site deal (`startOffsiteDeal`, docs/inprogress/PLAN_OFFSITE_CLIENT.md)
 * starts the same work the same way:
 *
 * - a mission line that already holds a `mesimabetahalich` keeps it — the timer
 *   already running on it is now the deal's work, no second mission (and a
 *   reminder act, unless `remindExisting: false`);
 * - a line without one opens a mission in progress for whoever committed to it
 *   (`pendm.rishon`), or for `fallbackSellerId`, plus a reminder act;
 * - a line whose `pendm` is still an open vote is skipped — the rikma has not
 *   agreed to that work yet. A part of a wish is not one: no rikma votes on its spec,
 *   and its provider agreed to it (`wishProvider`), so its mission opens for them;
 * - `consumeExisting` lines are left to their own flow (M5.5);
 * - a resource line opens a maap only when somebody agreed to bring it and nothing
 *   else registers that (`agreedGiver`): the provider of a wish's part. A resource of
 *   the rikma's own product comes through its open resource, whose candidacy opens
 *   the maap with the `Sp` of whoever takes it. A maap with nobody behind it could
 *   never be approved (voteOnMaap).
 *
 * Every write is best-effort, as it always was: a failed line is logged and the
 * rest go on. Returns the in-progress mission of every mission line it reached.
 */

import { hasGiver } from '$lib/resources/giver';
import { countsUnits, standingPrice } from '$lib/resources/value';
import { ensureAcceptanceMaap } from '$lib/server/resources/acceptanceMaap';

type Exec = (qid: string, vars: Record<string, unknown>) => Promise<any>;

export interface ActivateBomInput {
  projectId: string;
  /** `matanot.data` as read with its recipe lines (the shape qid 72 reads). */
  matanot: { id?: string | number; attributes?: any } | null | undefined;
  /** Who works a line nobody committed to — the member opening the deal. */
  fallbackSellerId: string | null | undefined;
  /** false: no reminder act on a line that already had its mission (default: remind, as before). */
  remindExisting?: boolean;
}

/**
 * The provider who agreed to this part of a wish, or null when the line is not one.
 *
 * A part of a wish stands on a spec of no rikma (`requestWishMission` / `…Resource`,
 * `draftDirectOffer`), and its line gets a member only when both sides approved the
 * terms (`acceptWishOffer`, `acceptRatsonProposal`). Strapi writes `archived: false` on
 * that spec, which on a rikma's own proposal means "still being voted on". On a rikma's
 * own product `assignedMember` is only whom the proposer had in mind, so it is nobody's
 * yes. A spec opened to others is taken through its open mission or resource.
 */
function wishProvider(line: Record<string, any>, spec: Record<string, any> | null | undefined): string | null {
  if (!spec || spec.project?.data?.id || spec.open_mission?.data?.id || spec.open_mashaabim?.data?.id) return null;
  const provider = line.assignedMember?.data?.id;
  return provider ? String(provider) : null;
}

/**
 * Who agreed to bring this line's resource, when this deal is what registers it. One that
 * already has a candidacy or a maap (an earlier deal of this product) has its own way in.
 */
function agreedGiver(line: Record<string, any>): string | null {
  const spec = line.pmash?.data?.attributes;
  return hasGiver(spec) ? null : wishProvider(line, spec);
}

/**
 * The provider's part of the wish, waiting for the rikma to confirm it arrived. What
 * they agreed to is a price for each unit of an amount, so a kind that does not count
 * units is written per unit when the amount is not one: it would file one unit's price.
 */
async function openAgreedResource(exec: Exec, projectId: string, giverId: string, pmash: any, name: string): Promise<void> {
  const spec = pmash.attributes ?? {};
  const units = Number(spec.hm) || 1;
  const authored = spec.kindOf || 'total';
  const kindOf = units === 1 || countsUnits(authored) ? authored : 'perUnit';
  if (kindOf !== authored) {
    const res = await exec('negoUpdatePmash', { id: String(pmash.id), data: { kindOf } });
    if (res?.errors?.length) throw new Error(JSON.stringify(res.errors).slice(0, 300));
  }
  const created = await exec('218createSelfNomSp', {
    name,
    descrip: spec.descrip || '',
    price: standingPrice(spec),
    unit: units,
    kindOf,
    userId: giverId,
    publishedAt: new Date().toISOString()
  });
  const spId = created?.data?.createSp?.data?.id;
  if (!spId) throw new Error('the resource of its giver was not created');
  await ensureAcceptanceMaap(exec, { projectId, spId: String(spId), pmashId: String(pmash.id), name });
}

export async function activateBom(exec: Exec, input: ActivateBomInput): Promise<{ missionIds: string[] }> {
  const { projectId, matanot: product, fallbackSellerId } = input;
  const matanot = product?.attributes;
  if (!matanot) return { missionIds: [] };
  const now = new Date().toISOString();
  const recipeMissions: any[] = matanot.matanot_recipe_missions?.data ?? [];
  const recipeResources: any[] = matanot.matanot_recipe_resources?.data ?? [];
  const missionIds: string[] = [];

  for (const rm of recipeMissions) {
    const attrs = rm.attributes ?? {};
    const existingMesima = attrs.mesimabetahalich?.data;
    const pendm = attrs.pendm?.data;
    let mesimaId: string | null = existingMesima?.id ? String(existingMesima.id) : null;
    // Who committed to doing this mission (the wish's provider, or rishon on the
    // pendm), not the client who ordered the product.
    const provider = wishProvider(attrs, pendm?.attributes);
    const committedId = provider ?? pendm?.attributes?.rishon?.data?.id ?? fallbackSellerId;
    const sellerId = committedId ? String(committedId) : null;
    const lineName = pendm?.attributes?.name || attrs.notes || '';

    // The line's mission is still being voted on: the rikma has not agreed to
    // this work (nor to whom it goes), so a deal must not put it in progress
    // under the proposer's name — that is how a running timer and an open vote
    // for the same mission came to stand side by side. It opens when the vote
    // matures. `archived` null is legacy (decided) and proceeds as before.
    if (!mesimaId && !provider && pendm?.id && pendm?.attributes?.archived === false) {
      console.warn(`[activateBom] line ${rm.id ?? '?'}: its pendm ${pendm.id} is still open — no mission opened`);
      continue;
    }

    if (!mesimaId && attrs.mode !== 'consumeExisting') {
      try {
      const mesData: Record<string, unknown> = {
        project: projectId,
        name: lineName || `${matanot.name} - משימה`,
        descrip: pendm?.attributes?.descrip || '',
        hoursassinged: Number(attrs.hoursPerUnit) || 0,
        perhour: Number(attrs.ratePerHour) || 0,
        users_permissions_user: sellerId,
        publishedAt: now
      };
      const missionId = pendm?.attributes?.mission?.data?.id;
      if (missionId) mesData.mission = String(missionId);

      const mesRes = await exec('139createMesimabetahalich', { data: mesData });
      mesimaId = mesRes?.data?.createMesimabetahalich?.data?.id
        ? String(mesRes.data.createMesimabetahalich.data.id)
        : null;
      } catch (err) {
        console.warn('[activateBom] createMesimabetahalich failed:', err);
      }
    }

    if (mesimaId) missionIds.push(mesimaId);
    // A line already being worked on gets no reminder when the caller says so — the
    // member is already at it (the off-site deal on a running timer).
    if (mesimaId && !(existingMesima?.id && input.remindExisting === false)) {
      try {
        await exec('140createAct', {
          data: {
            project: projectId,
            shem: `יש לך מוצר ליצור - ${matanot.name}`,
            des: `נדרשת לבצע משימה "${lineName}" עבור ${matanot.name}`,
            isAssigned: true,
            my: sellerId,
            vali: sellerId,
            mesimabetahaliches: mesimaId,
            publishedAt: now
          }
        });
      } catch (err) {
        console.warn('[activateBom] createAct reminder failed:', err);
      }
    }
  }

  for (const rr of recipeResources) {
    const attrs = rr.attributes ?? {};
    if (attrs.mode === 'consumeExisting' || attrs.mashabetahalich?.data?.id) continue;
    const pmash = attrs.pmash?.data;
    if (!pmash?.id) continue;
    const giverId = agreedGiver(attrs);
    if (!giverId) continue;
    try {
      await openAgreedResource(exec, projectId, giverId, pmash, pmash.attributes?.name || `${matanot.name} - משאב`);
    } catch (err) {
      console.warn(`[activateBom] resource line ${rr.id ?? '?'}: no maap opened:`, err);
    }
  }

  return { missionIds };
}
