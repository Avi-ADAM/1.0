// F3 — the browser halves of lazy signing for what the server matures alone:
// batch 1, profit splits (planLazySplitSigns); batch 2, finish/hours
// approvals (planLazyApprovalSigns). Both run once per page session per
// rikma from the Space session ($lib/client/spaceShadow.svelte).

import { planLazySplitSigns, type MaturedSplitRow } from '$lib/consent/specs/splitLazy';
import { planLazyApprovalSigns, type MaturedApprovalRow } from '$lib/consent/specs/approvalLazy';
import { createLazySigner } from './lazySign';

const splits = createLazySigner<MaturedSplitRow>((pid) => `/api/consent/splits/${pid}`, planLazySplitSigns);
const approvals = createLazySigner<MaturedApprovalRow>((pid) => `/api/consent/approvals/${pid}`, planLazyApprovalSigns);

export const signMaturedSplits = splits.sign;
export const signMaturedApprovals = approvals.sign;

/** Tests only. */
export function _resetMaturedSplits(): void {
  splits.reset();
  approvals.reset();
}
