/**
 * A money transfer's clock ran out (docs/inprogress/PLAN_MONEY_TRANSFER_CONSENT.md §3).
 *
 * What silence means depends only on which clock it was, and the state machine decides it:
 *   pay      — nothing on the table: the sender is marked late, nothing is approved;
 *   receipt  — "sent" was on the table: it is received;
 *   short    — the receiver's short report stands, and the gap reopens on the original deadline;
 *   delay / mediation — the version on the table is approved.
 *
 * A clock that is no longer the transfer's running one (an act moved it on first) is simply
 * closed. Runs as the service: there is nobody in the request.
 */

import { TransferError } from '$lib/money/transfer/state';
import { execFromAdmin } from '$lib/server/archive/exec';
import { readTransfer, receiverUrlOf, stateOf, transact } from '$lib/server/money/transfer';
import { shareReceived } from '$lib/server/stake/shareNotices';
import { transferNotices } from '$lib/server/money/transferNotices';
import { tellMatured } from '$lib/server/notifications/matured';
import { SendToAdmin } from '$lib/server/sendToAdmin.js';
import { strapiClient } from '$lib/server/actions/index.js';
import { env } from '$env/dynamic/private';

export async function HalukaClock(id: string | number, taid: string | number, fetch: typeof globalThis.fetch) {
  const exec = execFromAdmin(SendToAdmin, env.ADMINMONTHER as string);
  const runQid = (qid: string, vars: Record<string, unknown>) => strapiClient.execute(qid, vars);
  const closeClock = () =>
    SendToAdmin(`mutation { updateTimegrama(id: ${taid}, data: { done: true }) { data { id } } }`, env.ADMINMONTHER).catch(
      (e: unknown) => console.error('[timegrama/haluka] closing the clock failed:', e)
    );

  try {
    const h = await readTransfer(exec, String(id));
    if (!h) return closeClock();
    const now = Date.now();
    const s = stateOf(h, now);
    // Nothing running, or the running clock is not due yet (it was moved after this row was read).
    if (!s.clock) return closeClock();
    if (now < s.clock.until) return; // transact's syncClock already re-dated this row
    const event = { type: 'clock', kind: s.clock.kind } as const;

    const res = await transact({ exec, runQid }, String(id), event, now);
    await tellMatured(
      transferNotices({
        projectId: h.projectId,
        projectName: h.projectName,
        currency: h.currency,
        senderId: h.senderId,
        receiverId: h.receiverId,
        receiverUrl: receiverUrlOf(h),
        event,
        before: res.before,
        after: res.state,
        topUps: res.topUps
      }),
      fetch
    );
    if (res.stakeIncome && !res.stakeIncome.already) {
      await tellMatured(
        shareReceived({
          partnerId: res.stakeIncome.partnerId,
          hostName: h.projectName,
          amount: res.stakeIncome.amount,
          currency: res.stakeIncome.currency,
          holderId: h.receiverId
        }),
        fetch
      );
    }
    console.log('[timegrama/haluka] matured', { halukaId: id, clock: event.kind, status: res.state.status });
  } catch (e) {
    if (e instanceof TransferError) {
      // The state moved on and this clock no longer applies.
      await closeClock();
      return;
    }
    console.error('[timegrama/haluka] maturation failed:', e);
  }
}
