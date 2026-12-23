import { goto } from '$app/navigation';
import { match } from '$app/paths';

/**
 * `goto` for an address that came from data (the assistant, a notice) or that the
 * server answers with a redirect (`/en`). `goto` alone rejects when no page matches, and
 * the tap does nothing; the browser asks the server instead, which redirects or shows
 * the 404 screen. An address on another site is still left to `goto`, which refuses it.
 */
export async function goToPath(url: string): Promise<void> {
  const to = new URL(url, location.href);
  if (to.origin === location.origin && !(await match(to))) location.assign(to.href);
  else await goto(url);
}
