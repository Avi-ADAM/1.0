/**
 * The page's side of /api/plan (docs/inprogress/PLAN_LIVING_WISH.md).
 *
 * A plan opened without an account is edited with a key that arrives after the
 * `#` of its private link. It is taken off the address at once — so copying the
 * address bar shares the plan, not the right to edit it — and kept in this
 * browser under the plan's id.
 */

const STORE = 'wishPlan:m:';
const idOf = (key: string): string => key.split('.')[0];

export async function planCall<T = any>(body: Record<string, unknown>): Promise<T & { ok: boolean; reason?: string }> {
  try {
    const res = await fetch('/api/plan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return await res.json();
  } catch {
    return { ok: false, reason: 'failed' } as any;
  }
}

export function rememberManage(key: string, manage: string | null): void {
  try {
    if (manage) localStorage.setItem(STORE + idOf(key), manage);
    else localStorage.removeItem(STORE + idOf(key));
  } catch {
    // Private mode: the edit right then lasts as long as this page.
  }
}

export function recallManage(key: string): string | null {
  try {
    return localStorage.getItem(STORE + idOf(key));
  } catch {
    return null;
  }
}

export interface Prefill {
  kind: 'answer' | 'me' | 'someone';
  text: string;
}

/** What the link carried after its `#`: the edit key, or an answer an agent wrote. */
export function readHash(hash: string): { manage: string | null; prefill: Prefill | null } {
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  const m = q.get('m') ?? '';
  const kind = q.get('kind');
  return {
    manage: /^[A-Za-z0-9_-]{43}$/.test(m) ? m : null,
    prefill: kind === 'answer' || kind === 'me' || kind === 'someone' ? { kind, text: (q.get('text') ?? '').slice(0, 600) } : null
  };
}
