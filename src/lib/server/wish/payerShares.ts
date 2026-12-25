/**
 * Who pays for one wish, as the service reads it, and what each customer of its deal owes
 * (docs/inprogress/PLAN_GROUP_BUYERS.md). Reading only: the gate and the steps are `./payers`.
 */

import { env } from '$env/dynamic/private';
import { nameFieldsOf } from '$lib/translation/displayName.js';
import { customerParts, type CustomerPart, type Payer } from '$lib/wish/payers.js';
import type { StrapiLike } from '../assistant/session.js';
import { sendViaProxy } from '../sendViaProxy.js';

export const groupBuyers = (): boolean => env.GROUP_BUYERS !== 'off';

/** Runs one qid as the service: a share is nobody's to read from a browser. */
export type Run = (qid: string, vars: Record<string, unknown>) => Promise<any>;
export const asService =
  (strapi: StrapiLike, fetchFn?: typeof fetch): Run =>
  (qid, vars) =>
    strapi.execute(qid, vars, undefined, fetchFn);

/** Null: 1.0b does not have the field yet, or does not let us near it, so nobody could have signed. */
export async function readPayers(run: Run, ratsonId: string): Promise<Payer[] | null> {
  let res: any;
  try {
    res = await run('497wishPayers', { id: String(ratsonId) });
    if (res?.errors) throw res;
  } catch (e) {
    const why = JSON.stringify((e as any)?.errors ?? String(e));
    if (!/Cannot query field|Forbidden access/.test(why)) throw e;
    if (/Forbidden/.test(why)) console.error('[payers] the API token may not read ratson-share; nobody can pay together until it does');
    return null;
  }
  const list = (res?.data ?? res)?.ratsonShares?.data;
  if (!Array.isArray(list)) throw new Error(`The payers of wish ${ratsonId} were not read`);
  const seen = new Set<string>();
  return list.flatMap((n: any): Payer[] => {
    const user = n?.attributes?.users_permissions_user?.data;
    if (!user?.id || seen.has(String(user.id))) return [];
    seen.add(String(user.id));
    return [
      {
        id: String(n.id),
        userId: String(user.id),
        user: { ...nameFieldsOf(user), username: String(user.attributes?.username ?? '') },
        ceiling: Number(n.attributes.maxContribution) || 0,
        signed: n.attributes.signedVersion || null
      }
    ];
  });
}

/**
 * How many people pay for each of these wishes, where more than one does: what a supplier
 * knows before agreeing (§6, D1). Unread is no count, never an error on a supplier's page.
 */
export async function payerCounts(ratsonIds: string[], fetchFn: typeof fetch): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (!groupBuyers() || !ratsonIds.length) return counts;
  try {
    const res: any = await sendViaProxy(fetchFn as any, '500wishPayerCounts', { ids: ratsonIds }, { isSer: true });
    for (const n of res?.ratsonShares?.data ?? []) {
      const id = n?.attributes?.ratson?.data?.id;
      if (id) counts.set(String(id), (counts.get(String(id)) ?? 0) + 1);
    }
  } catch (e) {
    console.warn('[payers] how many pay was not read:', e);
  }
  for (const [id, n] of counts) if (n < 2) counts.delete(id);
  return counts;
}

interface DealWithCustomers {
  due: number;
  ratsonId: string | null;
  customerIds: string[];
  transfers: { senderId: string | null; amount: number }[];
  customerParts?: CustomerPart[];
}

/** What each customer of a deal owes, when several pay for it. `run` reads as the service. */
export async function withCustomerParts<T extends DealWithCustomers | null>(due: T, run: Run): Promise<T> {
  if (!due || !due.ratsonId || due.customerIds.length < 2) return due;
  const payers = ((await readPayers(run, due.ratsonId)) ?? []).filter((p) => due.customerIds.includes(p.userId));
  return payers.length < 2 ? due : { ...due, customerParts: customerParts(due.due, payers, due.transfers) };
}

/** `withCustomerParts` for an action, whose context carries the caller's own token. */
export const dealPartsFor = <T extends DealWithCustomers | null>(due: T, strapi: StrapiLike, fetchFn?: typeof fetch): Promise<T> => withCustomerParts(due, asService(strapi, fetchFn));
