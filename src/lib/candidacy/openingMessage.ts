/**
 * The candidate's opening message on a candidacy — the few words they chose to
 * send with it, so the rikma reads a person and not only a form.
 *
 * It is not a field of its own. It is simply the first message of the
 * candidacy's thread, when the candidate wrote it: the forum of an Ask
 * (mission) or the `chat` list of an Askm (resource). So it is optional by
 * construction — a candidacy nobody wrote on has none — and it stays the first
 * message of the conversation the members open from the card.
 */

const MAX = 2000;

/** What the dialog sends: trimmed, bounded, or null when there is nothing to send. */
export function cleanOpening(text: unknown): string | null {
  if (typeof text !== 'string') return null;
  const s = text.trim();
  if (!s) return null;
  return s.length > MAX ? s.slice(0, MAX) : s;
}

const time = (v: unknown) => {
  const n = v ? new Date(String(v)).getTime() : NaN;
  return Number.isFinite(n) ? n : Number.POSITIVE_INFINITY;
};

/**
 * Ask: the earliest message across the ask's forums, if its author is the
 * candidate. A thread a member opened first has no opening message.
 */
export function askOpening(forums: any, candidateId: unknown): string | null {
  if (candidateId == null || candidateId === '') return null;
  const rows: any[] = (forums?.data ?? []).flatMap((f: any) => f?.attributes?.messages?.data ?? []);
  if (!rows.length) return null;
  const first = rows.reduce((a, b) =>
    time(b?.attributes?.createdAt) < time(a?.attributes?.createdAt) ? b : a
  );
  const author = first?.attributes?.users_permissions_user?.data?.id;
  if (author == null || String(author) !== String(candidateId)) return null;
  return cleanOpening(first?.attributes?.content);
}

/**
 * Askm: the earliest entry of the askm's `chat`, if the candidate wrote it.
 * Entries carry the author as `users_permissions_user` or, in older rows, `ide`.
 */
export function askmOpening(chat: any, candidateId: unknown): string | null {
  if (candidateId == null || candidateId === '') return null;
  const rows: any[] = Array.isArray(chat) ? chat.filter(Boolean) : [];
  if (!rows.length) return null;
  const first = rows.reduce((a, b) => {
    const ta = time(a?.zman);
    const tb = time(b?.zman);
    if (tb !== ta) return tb < ta ? b : a;
    return Number(b?.order ?? 0) < Number(a?.order ?? 0) ? b : a;
  });
  const author = first?.users_permissions_user?.data?.id ?? first?.ide;
  if (author == null || String(author) !== String(candidateId)) return null;
  return cleanOpening(first?.why);
}
