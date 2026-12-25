import { keepError, watchPage } from '$lib/report/trail';
import { troubleHappened } from '$lib/report/state.svelte';

// Before the page makes its first call: a report can then say what came before the error.
watchPage();

/**
 * Client-side counterpart of `handleError` in hooks.server.js.
 *
 * An error thrown during a client-side navigation (a universal load, a
 * component that blew up while hydrating) renders the same `+error.svelte`
 * screen, but without this hook it arrives with no `code` — so the screen could
 * not tell "your session expired" apart from a genuine bug and had nothing
 * actionable to offer.
 *
 * As on the server, what our own code threw with `error(…)` passes through as is.
 *
 * @type {import('@sveltejs/kit/hooks').HandleClientError}
 */
export function handleError({ kind, error, event }) {
  if (kind === 'app') return error;

  const status = kind === 'unknown' ? 500 : error.status;
  const raw = kind === 'unknown' ? (error instanceof Error ? error.message : String(error ?? '')) : error.message;
  const isAuth =
    status === 401 ||
    status === 403 ||
    /unauthorized|invalid token|forbidden|jwt|\b401\b|\b403\b/i.test(raw);

  console.error(`[error] ${status} ${event.url.pathname}`, raw);
  if (kind === 'unknown') {
    keepError(error);
    troubleHappened();
    void import('$lib/report/clientError').then((m) => m.tellServer(error, event.route.id)).catch(() => {});
  }

  // `status` and `message` are left out: kit fills in its own safe ones.
  return {
    code: isAuth ? 'auth' : 'server',
    from: event.url.pathname.replace(/^\//, '') + event.url.search
  };
}
