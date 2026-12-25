/** Sends a report. Never throws: the window keeps what was written and says what happened. */
import type { ReportContext } from './context.js';

export type OutgoingReport = {
  type: 'bug' | 'feature';
  description: string;
  page: string;
  lang: string;
  context?: ReportContext;
  /** A signed-in member asks for an answer; the address is the account's, looked up by the server. */
  reply?: boolean;
  /** A guest's. */
  userEmail?: string;
};

export async function sendReport(
  body: OutgoingReport,
  fetchFn: typeof fetch = fetch
): Promise<{ ok: true; number: string | null } | { ok: false; tooMany: boolean }> {
  try {
    const res = await fetchFn('/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) return { ok: false, tooMany: res.status === 429 };
    const answer = await res.json();
    return { ok: true, number: answer?.strapiId == null ? null : String(answer.strapiId) };
  } catch {
    return { ok: false, tooMany: false };
  }
}
