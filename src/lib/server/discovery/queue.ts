/**
 * Invitations that wait for the recipient's week (docs/inprogress/PLAN_DISCOVERY_NETWORK.md
 * stage 4b).
 *
 * A member may receive at most `OUTREACH_CAPS.recipientPerWeek` invitations a
 * week. An invitation past that is not refused — the sender did nothing wrong —
 * it is stored as `queued`: invisible to the recipient, no email. This run sends
 * the oldest ones as their week frees up.
 *
 * Every condition the sender's click checked is checked again at delivery,
 * because days have passed: the recipient may have switched discovery off, the
 * sender may have left the rikma, the recipient may have joined it, and the
 * missions may have been taken. What is still open is sent; when nothing is,
 * the invitation expires. So does one that waited `QUEUE_DAYS`.
 *
 * Delivering sends nothing the sender did not sign: the same items (or fewer),
 * the same note, to the same person.
 */
import { OUTREACH_CAPS } from '../../opportunities/people';
import type { Exec } from '../opportunities/ingest';
import { loadTargets, outreachReady, recipientGate, type InviteEngine, type Recipient } from './people';

const DAY_MS = 24 * 60 * 60 * 1000;
/** A queued invitation older than this is no longer what the sender meant. */
export const QUEUE_DAYS = 21;
/** Rows read per run. The oldest go first; the rest wait for the next run. */
export const QUEUE_BATCH = 100;

export interface QueueReport {
  ready: boolean;
  delivered: number;
  waiting: number;
  expired: number;
}

/** The engine, in the recipient's own language when we know it. */
export type EngineFor = (recipient: Recipient) => InviteEngine;

const ids = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

export async function deliverQueuedInvites(exec: Exec, engineFor: EngineFor, now = Date.now()): Promise<QueueReport> {
  const report: QueueReport = { ready: false, delivered: 0, waiting: 0, expired: 0 };
  if (!(await outreachReady(exec, now))) return report;
  report.ready = true;

  const rows = (await exec('outreachQueued', { limit: QUEUE_BATCH }))?.data?.outreaches?.data ?? [];
  // Counted once per recipient, then kept up to date here, so one run never
  // delivers past the cap it is waiting on.
  const weekly = new Map<string, number>();
  const targetsOf = new Map<string, Awaited<ReturnType<typeof loadTargets>>>();
  const weekAgo = new Date(now - 7 * DAY_MS).toISOString();

  const expire = async (id: string) => {
    await exec('outreachUpdate', { id, data: { status: 'expired' } });
    report.expired++;
  };

  for (const row of rows) {
    const id = String(row?.id ?? '');
    const a = row?.attributes ?? {};
    const from = String(a.from?.data?.id ?? '');
    const to = String(a.to?.data?.id ?? '');
    const projectId = String(a.project?.data?.id ?? '');
    if (!id) continue;
    try {
      if (!from || !to || !projectId || now - Date.parse(a.createdAt) > QUEUE_DAYS * DAY_MS) {
        await expire(id);
        continue;
      }

      const gate = await recipientGate(from, to, exec);
      if (gate.ok === false) {
        await expire(id);
        continue;
      }

      if (!weekly.has(to)) {
        const c = await exec('outreachToCount', { to, since: weekAgo });
        weekly.set(to, Number(c?.data?.outreaches?.meta?.pagination?.total ?? 0));
      }
      if ((weekly.get(to) ?? 0) >= OUTREACH_CAPS.recipientPerWeek) {
        report.waiting++;
        continue;
      }

      if (!targetsOf.has(from)) targetsOf.set(from, await loadTargets(from, exec));
      const project = targetsOf.get(from)!.find((t) => t.id === projectId);
      // The sender left, or the recipient already joined: nothing to invite to.
      if (!project || project.memberIds.includes(to)) {
        await expire(id);
        continue;
      }
      const wantM = ids(a.openMissionIds);
      const wantR = ids(a.openMashaabimIds);
      const missions = project.missions.filter((m) => wantM.includes(m.id));
      const resources = project.resources.filter((r) => wantR.includes(r.id));
      if (missions.length + resources.length === 0) {
        await expire(id);
        continue;
      }

      const outcome = await engineFor(gate)(
        gate.email,
        { openMissions: missions, openMashaabims: resources },
        project.name,
        { invitedBy: from, projectId }
      );
      if (outcome.result === 'rateLimited') {
        report.waiting++;
        continue;
      }
      if (outcome.result === 'failed' || outcome.result === 'self') {
        await expire(id);
        continue;
      }
      await exec('outreachUpdate', {
        id,
        data: {
          status: 'sent',
          sentAt: new Date(now).toISOString(),
          inviteResult: outcome.result,
          openMissionIds: missions.map((m) => m.id),
          openMashaabimIds: resources.map((r) => r.id)
        }
      });
      weekly.set(to, (weekly.get(to) ?? 0) + 1);
      report.delivered++;
    } catch (e) {
      // One bad row never stops the run; it stays queued for the next one.
      console.warn('[discovery-queue] row failed:', id, (e as Error)?.message);
      report.waiting++;
    }
  }
  return report;
}
