/**
 * An approved change to the hourly value closes a timer that has hours on it,
 * and those hours go to a vote of their own (flushRateChange.ts). Agreeing to
 * the new value is not agreeing to the hours, so whoever votes on them is asked
 * — by email and push, while the clock runs — like for any saved timer.
 *
 * Called from every path that can apply such a change: a member's signature
 * (voteOnDecision), a customer's (signDealEdit) and silence (timegrama).
 */
import type { Exec } from '../archive/gql.js';
import type { FlushResult } from './flushRateChange.js';
import { approvalVoterIds } from '../finiapruval/voters.js';
import { hoursOpenedByRateChange } from '../notifications/maturedNotices.js';
import { tellMatured, type MaturedNotifier } from '../notifications/matured.js';

/** Never throws: the change is already applied. */
export async function tellRateFlush(
  exec: Exec,
  flush: FlushResult | null | undefined,
  fetch: typeof globalThis.fetch | undefined,
  notifier?: MaturedNotifier
): Promise<void> {
  // No approval id: nothing accrued, or a rikma of one that credited it outright.
  if (!flush?.finiapruvalId || !flush.projectId) return;
  const voters = await approvalVoterIds(exec, flush.projectId, flush.memberIds ?? []);
  await tellMatured(
    hoursOpenedByRateChange({
      projectId: flush.projectId,
      finiapruvalId: flush.finiapruvalId,
      name: flush.missionName ?? '',
      hours: flush.hours ?? 0,
      restime: flush.restime,
      // The member whose hours these are has already signed them.
      voterIds: voters.filter((id) => id !== flush.ownerId)
    }),
    fetch,
    notifier
  );
}
