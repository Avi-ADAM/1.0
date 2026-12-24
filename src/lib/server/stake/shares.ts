/**
 * A partner rikma's share of a split, seen from the partner's side
 * (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §1.3).
 *
 * The share is one or more transfers (one per giver) that name the rikma and nobody in it.
 * They wait until a member of that rikma takes it on themselves to hold the money; nobody is
 * appointed, not even for a moment — not the first member, not whoever opened the page.
 * One member holds the whole share of one split, so the money does not scatter.
 */

import { fields, gqlStr, run, strField, type Exec } from '$lib/server/archive/gql.js';
import { openPayClock, readTransfer, stateOf, type HalukaTransfer } from '$lib/server/money/transfer.js';
import { tellMatured, type MaturedNotifier } from '$lib/server/notifications/matured.js';
import { shareWaits } from './shareNotices.js';

/** `recive_project` also marks a site-share leg; null there is a legacy row that is not one. */
const NOT_SITE_SHARE = '{ or: [{ isSiteShare: { null: true } }, { isSiteShare: { eq: false } }] }';

const idOf = (rel: any): string | null => (rel?.data?.id != null ? String(rel.data.id) : null);

/** The agreed, unsettled transfers of one split to one partner rikma. */
export async function openLegs(exec: Exec, tosplitId: string, partnerId: string): Promise<HalukaTransfer[]> {
  const data = await run(
    exec,
    `{ halukas(filters: { and: [
      { tosplit: { id: { eq: ${gqlStr(tosplitId)} } } }
      { recive_project: { id: { eq: ${gqlStr(partnerId)} } } }
      { ushar: { eq: true } }
      { or: [{ confirmed: { null: true } }, { confirmed: { eq: false } }] }
      ${NOT_SITE_SHARE}
    ] }, pagination: { limit: 200 }) { data { id } } }`,
    'stakeShares:open'
  );
  const out: HalukaTransfer[] = [];
  for (const row of data?.halukas?.data ?? []) {
    const h = await readTransfer(exec, String(row.id));
    if (h) out.push(h);
  }
  return out;
}

/** `userId` will receive this transfer. The giver now knows whom to pay, so the pay clock starts. */
export async function takeLeg(exec: Exec, h: HalukaTransfer, userId: string, now = Date.now()): Promise<void> {
  await run(
    exec,
    `mutation { updateHaluka(id: ${gqlStr(h.id)}, data: { ${fields(strField('userrecive', userId))} }) { data { id } } }`,
    'stakeShares:take'
  );
  try {
    await openPayClock(exec, h.id, now);
  } catch (e) {
    // The giver can still pay; without a clock the transfer simply has no due date.
    console.error(`[stake] pay clock of haluka ${h.id} not opened:`, e);
  }
}

/** Nothing was sent yet — the holder may still step back, and the share waits for someone else. */
export const canStepBack = (h: HalukaTransfer, now = Date.now()): boolean =>
  !h.confirmed && !h.senderconf && stateOf(h, now).status === 'due';

/** The holder steps back: the transfer has no address again, so its clock closes with it. */
export async function releaseLeg(exec: Exec, h: HalukaTransfer): Promise<void> {
  await run(
    exec,
    `mutation { updateHaluka(id: ${gqlStr(h.id)}, data: { userrecive: null, transfer: null, transferStatus: null, dueAt: null, overdueAt: null }) { data { id } } }`,
    'stakeShares:release'
  );
  if (h.timegramaId && !h.timegramaDone) {
    await run(exec, `mutation { updateTimegrama(id: ${gqlStr(h.timegramaId)}, data: { done: true }) { data { id } } }`, 'stakeShares:clock');
  }
}

/** The shares (open or settled) coming to rikmas `userId` is a member of, newest first. */
export async function readShareIds(
  exec: Exec,
  userId: string,
  projectId: string | null
): Promise<{ open: string[]; settled: string[] }> {
  const mine = `
      { recive_project: { user_1s: { id: { eq: ${gqlStr(userId)} } } } }
      ${projectId ? `{ recive_project: { id: { eq: ${gqlStr(projectId)} } } }` : ''}
      { ushar: { eq: true } }
      ${NOT_SITE_SHARE}`;
  const data = await run(
    exec,
    `{
      open: halukas(filters: { and: [${mine}
        { or: [{ confirmed: { null: true } }, { confirmed: { eq: false } }] }
      ] }, sort: "id:desc", pagination: { limit: 200 }) { data { id } }
      settled: halukas(filters: { and: [${mine}
        { confirmed: { eq: true } }
      ] }, sort: "id:desc", pagination: { limit: 50 }) { data { id } }
    }`,
    'stakeShares:mine'
  );
  const ids = (list: any): string[] => (list?.data ?? []).map((r: any) => String(r.id));
  return { open: ids(data?.open), settled: ids(data?.settled) };
}

/**
 * A split was agreed: tell every partner rikma it owes a share to, so one of its members takes it.
 * Called once per approval, for whichever of the split's transfers name a rikma. Never throws —
 * the split is settled already, and the share waits on the partner's page either way.
 */
export async function announceShares(
  exec: Exec,
  halukaIds: readonly string[],
  fetch: typeof globalThis.fetch | undefined,
  notifier?: MaturedNotifier
): Promise<number> {
  if (!halukaIds.length) return 0;
  try {
    const data = await run(
      exec,
      `{ halukas(filters: { and: [
        { id: { in: [${halukaIds.map(gqlStr).join(', ')}] } }
        { recive_project: { id: { notNull: true } } }
        ${NOT_SITE_SHARE}
      ] }, pagination: { limit: ${halukaIds.length} }) { data { id attributes {
        amount
        recive_project { data { id } }
        project { data { id attributes { projectName currencyCode } } }
      } } } }`,
      'stakeShares:announce'
    );
    const byPartner = new Map<string, { amount: number; hostName: string; currency: string | null }>();
    for (const row of data?.halukas?.data ?? []) {
      const a = row.attributes ?? {};
      const partnerId = idOf(a.recive_project);
      if (!partnerId) continue;
      const host = a.project?.data?.attributes ?? {};
      const cur = byPartner.get(partnerId) ?? { amount: 0, hostName: host.projectName ?? '', currency: host.currencyCode ?? null };
      cur.amount += Number(a.amount) || 0;
      byPartner.set(partnerId, cur);
    }
    for (const [partnerId, s] of byPartner) {
      await tellMatured(shareWaits({ partnerId, ...s }), fetch, notifier);
    }
    return byPartner.size;
  } catch (e) {
    console.error('[stake] partner rikmas were not told about their share:', e);
    return 0;
  }
}

/** A split paid to a rikma that brought nothing here. */
export class NotAPartnerError extends Error {
  constructor(public partnerId: string) {
    super(`Rikma ${partnerId} brought nothing into this rikma, so it has no share in its split`);
    this.name = 'NotAPartnerError';
  }
}

/**
 * Every rikma a transfer names must have brought a resource into the host. An ended stake still
 * counts: what was already given stays in the ledger, and is still paid (§1.3).
 */
export async function assertPartnerRikmas(
  exec: Exec,
  hostId: string,
  transfers: readonly { toProject?: string | null }[]
): Promise<void> {
  const ids = [...new Set(transfers.map((t) => t.toProject).filter((id): id is string => !!id))];
  if (!ids.length) return;
  const data = await run(
    exec,
    `{ rikmashes(filters: { project: { id: { eq: ${gqlStr(hostId)} } }, owner_project: { id: { in: [${ids.map(gqlStr).join(', ')}] } } }, pagination: { limit: 500 }) { data { id attributes { owner_project { data { id } } } } } }`,
    'stakeShares:partners'
  );
  const owners = new Set((data?.rikmashes?.data ?? []).map((r: any) => idOf(r.attributes?.owner_project)));
  for (const id of ids) if (!owners.has(id)) throw new NotAPartnerError(id);
}
