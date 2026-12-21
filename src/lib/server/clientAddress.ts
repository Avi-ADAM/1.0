/**
 * The address a per-visitor limit is keyed on.
 *
 * The app runs behind nginx. Unless `ADDRESS_HEADER` is set, adapter-node's
 * `getClientAddress()` answers with the *proxy's* address, so every guest on
 * the site shares one bucket and a "5 an hour per address" limit is 5 an hour
 * for everybody. When the socket is a private one (the proxy), the address
 * nginx itself appended - the LAST entry of X-Forwarded-For - is the visitor.
 * The earlier entries are whatever the caller sent, so they are never used.
 */

const PRIVATE =
  /^(?:::1$|127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|169\.254\.|f[cd][0-9a-f]{2}:|fe80:)/i;

const bare = (ip: string): string => ip.trim().replace(/^::ffff:/i, '');

/** Pure: which address to key on, from the socket's and the forwarding header. */
export function pickClientAddress(socket: string, forwardedFor: string | null): string {
  const direct = bare(socket);
  if (direct && !PRIVATE.test(direct)) return direct;
  const last = bare((forwardedFor ?? '').split(',').pop() ?? '');
  return last || direct;
}

/** The visitor's address, or '' when it cannot be told (one shared bucket then). */
export function clientAddressOf(event: { request: Request; getClientAddress: () => string }): string {
  let socket = '';
  try {
    socket = event.getClientAddress();
  } catch {
    // adapter-node throws when the configured header is missing
  }
  return pickClientAddress(socket, event.request.headers.get('x-forwarded-for'));
}
