/**
 * What happens when a split transfer is finally received — by the receiver's click, by the
 * transfer's silence clock, or by a mediated version (docs/inprogress/PLAN_MONEY_TRANSFER_CONSENT.md).
 *
 * Moved out of `confirmHaluka` so every path settles the same way:
 *  1. spCheck — are all the other transfers of the same split received?
 *  2. if so, each giver/receiver's hervachti moves by its line of the split;
 *  3. this Haluka is marked received (and sent: money that arrived was sent);
 *  4. the deal parts the split carries follow (`settlePartsFromSplit`).
 *
 * A partner rikma's share (`recive_project`, PLAN_RIKMA_AS_PARTNER §1.3) is received on its own:
 * it is another rikma's income, not a member's earnings, so it neither moves anybody's hervachti
 * nor holds back the split's own distribution while the partner looks for someone to hold it.
 *
 * Idempotent: a Haluka already received is left alone. Before this, a double click on
 * "received" on the last transfer of a split ran step 2 twice.
 */

import { settlePartsFromSplit } from '$lib/server/deal/partsReceived.js';

export type RunQid = (qid: string, vars: Record<string, unknown>) => Promise<any>;

export interface FinishReceiptResult {
  already: boolean;
  /** Every transfer of the split is now received — the split's earnings were distributed. */
  consensus: boolean;
  receiverId: string | null;
  dealParts: { sheirutId: string; paid: boolean; becamePaid: boolean }[];
}

/** A transfer to a partner rikma. A site-share leg names a receiving rikma too, and is not one. */
const isStakeLeg = (a: any): boolean => a?.recive_project?.data?.id != null && a?.isSiteShare !== true;

export async function finishReceipt(runQid: RunQid, halukaId: string): Promise<FinishReceiptResult> {
  const getRes = await runQid('155getHalukaForReceive', { id: halukaId });
  const halukaData = getRes?.data?.haluka?.data;
  if (!halukaData) throw new Error('Haluka not found');
  const a = halukaData.attributes ?? {};
  const receiverId = a.userrecive?.data?.id != null ? String(a.userrecive.data.id) : null;
  if (a.confirmed) return { already: true, consensus: false, receiverId, dealParts: [] };

  // A partner rikma's share carries no part of the split's own distribution or deals.
  const tosplit = isStakeLeg(a) ? null : a.tosplit?.data;
  let allSP = !isStakeLeg(a);
  if (tosplit) {
    const siblings: any[] = tosplit.attributes?.halukas?.data ?? [];
    for (const sibling of siblings) {
      if (isStakeLeg(sibling.attributes)) continue;
      if (String(sibling.id) !== String(halukaId) && !sibling.attributes?.confirmed) {
        allSP = false;
        break;
      }
    }
  }

  if (allSP && tosplit) {
    const entries: any[] = tosplit.attributes?.hervachti ?? [];
    for (const entry of entries) {
      if (entry.noten === true || entry.mekabel === true) {
        const userNode = entry.users_permissions_user?.data;
        if (!userNode) continue;
        const current = Number(userNode.attributes?.hervachti ?? 0);
        await runQid('158updateUserHervachti', {
          id: String(userNode.id),
          hervachti: current + Number(entry.amount ?? 0)
        });
      }
    }
  }

  const updateRes = await runQid('71.6confirmHaluka', { id: halukaId, confirmed: true, senderconf: true });
  if (updateRes?.errors) throw new Error(`Failed to confirm: ${JSON.stringify(updateRes.errors)}`);

  let dealParts: FinishReceiptResult['dealParts'] = [];
  if (tosplit?.id && receiverId) {
    try {
      const settled = await settlePartsFromSplit(runQid, String(tosplit.id), receiverId);
      dealParts = settled.map((d) => ({
        sheirutId: d.sheirutId,
        paid: d.state.allConfirmed,
        becamePaid: d.becamePaid
      }));
    } catch (err) {
      console.error('[finishReceipt] the transfer is received but the deal parts it carries did not follow:', err);
    }
  }
  return { already: false, consensus: allSP, receiverId, dealParts };
}
