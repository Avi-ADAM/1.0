/**
 * A signatory row ("chezin") as the server checks it before tying it to
 * anyone: a signature of the worldwide agreement made on agreement.1lev1.com,
 * or the row an agent-prepared signup makes for its claim.
 *
 * The id arrives in a URL or a cookie, so whoever uses one compares the row's
 * email with the person's own and makes sure that nobody holds it yet: see
 * /signup's action and chezinResume.ts.
 */

export interface ExtendedSignatureRow {
  email: string | null;
  fullAgreement: boolean | null;
  createdAt: string | null;
  userId: string | null;
  sessionIds: string[];
}

/** The row as `386getChezinForAgentSign` returns it, or null. */
export function extendedRowOf(res: unknown): ExtendedSignatureRow | null {
  const data = (res as any)?.data?.chezin?.data;
  const a = data?.attributes;
  if (!data?.id || !a) return null;
  return {
    email: typeof a.email === 'string' ? a.email : null,
    fullAgreement: a.fullAgreement === true,
    createdAt: typeof a.createdAt === 'string' ? a.createdAt : null,
    userId: a.users_permissions_user?.data?.id ? String(a.users_permissions_user.data.id) : null,
    sessionIds: Array.isArray(a.assistant_sessions?.data)
      ? a.assistant_sessions.data.map((s: { id: string | number }) => String(s.id))
      : []
  };
}

/** A row id as it may arrive from the page: digits only, or null. */
export function extendedIdOf(value: unknown): string | null {
  const s = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
  return /^\d{1,12}$/.test(s) ? s : null;
}
