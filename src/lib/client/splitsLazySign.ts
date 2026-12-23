// F3 — the browser halves of lazy signing for what the server matures alone:
// batch 1, profit splits (planLazySplitSigns); batch 2, finish/hours
// approvals (planLazyApprovalSigns); and the member's own hour reports made
// outside the site (planReportedHoursSigns). Each runs once per page session per
// rikma from the Space session ($lib/client/spaceShadow.svelte).

import { planLazySplitSigns, type MaturedSplitRow } from '$lib/consent/specs/splitLazy';
import {
  planLazyApprovalSigns,
  planReportedHoursSigns,
  type MaturedApprovalRow,
  type ReportedHoursRow
} from '$lib/consent/specs/approvalLazy';
import { createLazySigner } from './lazySign';

const splits = createLazySigner<MaturedSplitRow>((pid) => `/api/consent/splits/${pid}`, planLazySplitSigns);
const approvals = createLazySigner<MaturedApprovalRow>((pid) => `/api/consent/approvals/${pid}`, planLazyApprovalSigns);
const reported = createLazySigner<ReportedHoursRow>(
  (pid) => `/api/consent/approvals/${pid}?reported=1`,
  planReportedHoursSigns
);

export const signMaturedSplits = splits.sign;
export const signMaturedApprovals = approvals.sign;
export const signReportedHours = reported.sign;

/** Tests only. */
export function _resetMaturedSplits(): void {
  splits.reset();
  approvals.reset();
  reported.reset();
}
