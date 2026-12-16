// Where the relay may run (A0, PLAN_DISTRIBUTED_EXECUTION). Its seq log is
// in-memory, so it is only coherent inside ONE long-lived process — the
// sveltekit-api container on the VPS, which the browser reaches through
// VITE_API_BASE. The page replicas (sveltekit-web-1/-2, PLAN_VPS_ONLY V3) are
// two processes: each would keep its own log and mint its own logEpoch, so a
// push landing in one is invisible from the other, and nothing errors.
// docker-compose.api.yml marks them RELAY_HOST=0, and a client that reaches the
// relay there (a deploy without VITE_API_BASE, the Tauri app on VITE_URL) gets a
// visible 503 instead of that silent split-brain. Opt-out rather than opt-in, so the API container and `npm run dev` need nothing set.

export const RELAY_WRONG_HOST = 'relay_not_on_this_host';

/** Null when this process may serve the relay, else the refusal reason. */
export function relayRefusalReason(env: Record<string, string | undefined>): string | null {
  return env.RELAY_HOST === '0' ? RELAY_WRONG_HOST : null;
}
