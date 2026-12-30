/**
 * On whose behalf the server is working right now. Most writes go out with the site's own
 * token, so the token does not say who asked; the request and the action do. Kept beside the
 * code rather than passed through it: some two hundred places write.
 */
import { AsyncLocalStorage } from 'node:async_hooks';

export type Actor = {
  /** Who is signed in; a function where that is found out only later in the request. */
  user?: string | null | (() => string | null);
  /** The route the request came in by, and the request's id in the log. */
  via?: string | null;
  request?: string;
  /** The action (`$lib/server/actions`) that is running. */
  action?: string;
  /** The request's own `fetch`, for what is sent to a person after it was answered. */
  fetch?: typeof globalThis.fetch;
};

const current = new AsyncLocalStorage<Actor>();
export const actor = (): Omit<Actor, 'user'> & { user?: string | null } => {
  const now = current.getStore() ?? {};
  return { ...now, user: typeof now.user === 'function' ? now.user() : now.user };
};
/** Runs `fn` as this actor; what is not said here stays as it was around it. */
export const acting = <T>(more: Actor, fn: () => T): T => current.run({ ...current.getStore(), ...more }, fn);
