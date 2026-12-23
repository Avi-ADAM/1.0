/**
 * Every member's device holds the ledger of every rikma they are in.
 *
 * Until now a device kept only the rikmas it opened, so a rikma nobody visited
 * lately lived on the server alone — a distributed ledger in name. This walks
 * all of the member's rikmas in the background, one at a time, and for each
 * keeps the signed bundle (G2) and the signed chain, founding the chain where
 * it has no first link yet ($lib/client/founding) and bringing its value ledger
 * up to date ($lib/client/ledgerLazySign).
 *
 * Started by the (reg) layout once the page is quiet. Each rikma at most once in
 * KEEP_EVERY_MS per member per browser, in one tab; a visit too short for all of
 * them is continued by the next one. It gives up after two failures in a row: a
 * server that is down is not a reason to knock on it once per rikma. An open rikma syncs by its own session ($lib/client/spaceShadow);
 * the two share one replica.
 */

import { browser } from '$app/env';
import { sendToSer } from '$lib/send/sendToSer.js';
import { refreshBundle } from '$lib/offline/bundle/refreshBundle';
import { openSpace, spaceSyncEnabled } from '$lib/space/spaceStore.svelte';
import { spaceIdForProject } from '$lib/space/protocol';
import { foundRikma } from './founding';
import { bringLedger } from './ledgerLazySign';
import { signReportedHours } from './splitsLazySign';

export const KEEP_EVERY_MS = 6 * 60 * 60_000;
/** Between rikmas, so the walk never competes with the page the member is on. */
const PAUSE_MS = 700;
const MAX_FAILURES_IN_A_ROW = 2;
const STAMP = 'ledger.keptAt';

export type KeepResult = { kept: number; total: number; skipped?: 'recent' | 'off' | 'offline' | 'busy' | 'no-list' };

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** `all`: when the last full walk ended. `at`: rikma → when it was last kept. */
type Kept = { uid: string; all: number; at: Record<string, number> };

function readKept(uid: string): Kept {
  try {
    const s = JSON.parse(localStorage.getItem(STAMP) ?? 'null');
    if (s?.uid === uid && s.at && typeof s.at === 'object') return { uid, all: Number(s.all) || 0, at: s.at };
  } catch {
    // unreadable: start over
  }
  return { uid, all: 0, at: {} };
}

function writeKept(kept: Kept): void {
  try {
    localStorage.setItem(STAMP, JSON.stringify(kept));
  } catch {
    // storage blocked: the walk simply runs again next visit
  }
}

async function myRikmas(uid: string): Promise<string[] | null> {
  // The device's saved answer would do for a page; here a stale list would
  // re-found a rikma the member left.
  const res: any = await sendToSer({ uid }, '64getUserProjectList', null, null, false, fetch, { cache: false });
  const rows = res?.data?.usersPermissionsUser?.data?.attributes?.projects_1s?.data;
  return Array.isArray(rows) ? rows.map((p: { id: string | number }) => String(p.id)) : null;
}

/** Walk the member's rikmas and keep each one's ledger on this device. Never throws. */
export async function keepMyLedgers(
  uid: string,
  opts: { now?: number; pauseMs?: number } = {}
): Promise<KeepResult> {
  const none = (skipped: KeepResult['skipped']): KeepResult => ({ kept: 0, total: 0, skipped });
  if (!browser || !uid) return none('off');
  // Offline there is nothing to fetch; on "save data" the member asked not to.
  const net = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (navigator.onLine === false || net?.saveData) return none('offline');
  const now = opts.now ?? Date.now();
  const last = readKept(uid);
  if (now - last.all < KEEP_EVERY_MS) return none('recent');

  const walk = async (): Promise<KeepResult> => {
    const ids = await myRikmas(uid).catch(() => null);
    if (!ids) return none('no-list');
    let kept = 0;
    let failures = 0;
    const at: Record<string, number> = {};
    for (const pid of ids) if (now - (last.at[pid] ?? 0) < KEEP_EVERY_MS) at[pid] = last.at[pid];
    for (const pid of ids) {
      if (at[pid]) {
        kept += 1; // an earlier, shorter visit got to it
        continue;
      }
      const ok = await keepOne(pid, uid).catch(() => false);
      if (ok) {
        kept += 1;
        failures = 0;
        at[pid] = now;
        writeKept({ uid, all: 0, at });
      } else if (++failures >= MAX_FAILURES_IN_A_ROW) {
        return { kept, total: ids.length }; // the next visit goes on from here
      }
      await sleep(opts.pauseMs ?? PAUSE_MS);
    }
    writeKept({ uid, all: now, at });
    return { kept, total: ids.length };
  };

  const locks = navigator.locks;
  if (!locks) return walk().catch(() => none('no-list'));
  return locks
    .request('ledger-keeper', { ifAvailable: true }, (lock) => (lock ? walk() : Promise.resolve(none('busy'))))
    .catch(() => none('no-list'));
}

async function keepOne(projectId: string, uid: string): Promise<boolean> {
  await refreshBundle(projectId);
  if (!spaceSyncEnabled(projectId)) return true;
  const replica = openSpace(spaceIdForProject(projectId));
  if (!(await replica.sync())) return false;
  await foundRikma(replica, projectId, uid);
  await bringLedger(projectId, uid, replica);
  // Whoever reports hours from Telegram may not open the rikma before its clock runs out.
  await signReportedHours(projectId, replica.state.eventsById.values());
  return true;
}
