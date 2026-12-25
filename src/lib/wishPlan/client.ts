/**
 * The page's side of /api/plan (docs/inprogress/PLAN_LIVING_WISH.md).
 *
 * A plan opened without an account is edited with a key that arrives after the
 * `#` of its private link, and so is a plan someone was chosen to edit. The key is
 * taken off the address at once — so copying the address bar shares the plan, not
 * the right to edit it — and kept in this browser under the plan's id.
 */

import { PLAN_GROUPS, type PlanGroup } from './types.js';

/** m = the manage key of a plan with no account; e = one editor's own key. */
export type KeyKind = 'm' | 'e';
const STORE = 'wishPlan:';
const idOf = (key: string): string => key.split('.')[0];

export async function planCall<T = any>(body: Record<string, unknown>): Promise<T & { ok: boolean; reason?: string }> {
  try {
    const res = await fetch('/api/plan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return await res.json();
  } catch {
    return { ok: false, reason: 'failed' } as any;
  }
}

/** A step of someone who pays for it together with others (`op: 'pay'`). */
export type PayMove =
  | { step: 'sign'; ceiling: number | null; version: string }
  | { step: 'leave' }
  | { step: 'without'; id: string }
  | { step: 'approve'; id: string; round: number }
  | { step: 'counter'; id: string; round: number; amount: number | null; price: number | null; note: string };

export function rememberKey(kind: KeyKind, key: string, value: string | null): void {
  try {
    if (value) localStorage.setItem(`${STORE}${kind}:${idOf(key)}`, value);
    else localStorage.removeItem(`${STORE}${kind}:${idOf(key)}`);
  } catch {
    // Private mode: the edit right then lasts as long as this page.
  }
}

export function recallKey(kind: KeyKind, key: string): string | null {
  try {
    return localStorage.getItem(`${STORE}${kind}:${idOf(key)}`);
  } catch {
    return null;
  }
}

const KINDS = ['answer', 'me', 'someone', 'change', 'drop', 'add', 'say'] as const;

export interface Prefill {
  /** `say` = a message in the row's conversation; the others are offers. */
  kind: (typeof KINDS)[number];
  text: string;
  label?: string;
  low?: number;
  high?: number;
  group?: PlanGroup;
}

/** What the link carried after its `#`: a key to edit with, or a contribution an agent wrote. */
export function readHash(hash: string): { manage: string | null; edit: string | null; prefill: Prefill | null } {
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  const m = q.get('m') ?? '';
  const e = q.get('e') ?? '';
  const kind = KINDS.find((k) => k === q.get('kind'));
  const price = (k: string) => (/^\d{1,9}(\.\d{1,2})?$/.test(q.get(k) ?? '') ? Number(q.get(k)) : undefined);
  return {
    manage: /^[A-Za-z0-9_-]{43}$/.test(m) ? m : null,
    edit: /^[A-Za-z0-9_-]{8}\.[A-Za-z0-9_-]{43}$/.test(e) ? e : null,
    prefill: kind
      ? {
          kind,
          text: (q.get('text') ?? '').slice(0, 600),
          label: q.get('label')?.slice(0, 200),
          low: price('low'),
          high: price('high'),
          group: PLAN_GROUPS.find((g) => g === q.get('group'))
        }
      : null
  };
}
