/**
 * A prepared form (`/me?action=…&draft=…`) on its way through "sign in with Google".
 *
 * That road keeps where the visitor was headed in a cookie, and a browser drops a
 * cookie over 4KB: a long draft would fail the whole sign-in. So the draft waits in
 * this tab instead, and the address that travels says only that it does.
 */

const KEY = 'login.parkedDraft';
export const PARKED = 'parked';
/** Under this the address fits in the cookie as it is. */
const LONG = 1500;

const split = (from: string) => {
  const at = from.indexOf('?');
  return at < 0 ? null : { path: from.slice(0, at), query: new URLSearchParams(from.slice(at + 1)) };
};

/** The address to hand to Google's road: the same one, unless its draft is too long. */
export function shortWayBack(from: string): string {
  if (from.length <= LONG) return from;
  const parts = split(from);
  if (!parts?.query.get('draft')) return from;
  parts.query.set('draft', PARKED);
  return `${parts.path}?${parts.query}`;
}

/** Leave the draft in this tab. Call it as the visitor sets off. */
export function parkDraft(from: string): void {
  const draft = from.length > LONG ? split(from)?.query.get('draft') : null;
  if (!draft || draft === PARKED) return;
  try {
    sessionStorage.setItem(KEY, draft);
  } catch {
    /* storage blocked: the page will say the draft could not be read */
  }
}

/** The full address again, for one that arrived saying its draft is parked; else null. */
export function unparkedPath(url: { pathname: string; searchParams: { get(name: string): string | null; toString(): string } }): string | null {
  if (url.searchParams.get('draft') !== PARKED) return null;
  let draft: string | null = null;
  try {
    draft = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
  } catch {
    /* as above */
  }
  if (!draft) return null;
  const query = new URLSearchParams(url.searchParams.toString());
  query.set('draft', draft);
  return `${url.pathname}?${query}`;
}
