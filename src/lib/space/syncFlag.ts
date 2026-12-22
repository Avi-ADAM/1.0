// Who runs on the Space: every rikma. The pilot allowlist (SPACE_SYNC_PROJECTS)
// is gone since 2026-12-22 — the ledger we promise is everyone's, so there is
// no list to be on (docs/inprogress/PLAN_DISTRIBUTED_EXECUTION.md).
//
// What is left is one switch, SPACE_SYNC on the server: `off` stops every
// browser at once, `on` turns it on where it is off by default — a dev server,
// whose in-memory relay would otherwise found rikmas of its own next to the
// real ones. localStorage.SPACE_SYNC_ENABLED='1' stays the developer override.
//
// Pure, so the decision is testable without IndexedDB, a browser or SvelteKit.

/** The developer override value in localStorage.SPACE_SYNC_ENABLED. */
export const SPACE_SYNC_OVERRIDE_ON = '1';

/** SPACE_SYNC → is the Space off here? Unset: on in production, off in dev. */
export function spaceSyncIsOff(raw: string | null | undefined, dev = false): boolean {
  const v = (raw ?? '').trim().toLowerCase();
  if (v === 'off') return true;
  if (v === 'on') return false;
  return dev;
}

/**
 * The decision. The override turns everything on; otherwise every rikma,
 * unless the server said off — and nothing without a rikma (a vault space).
 */
export function decideSpaceSync(opts: {
  override: string | null | undefined;
  projectId?: string | number | null;
  off: boolean;
}): boolean {
  if (opts.override === SPACE_SYNC_OVERRIDE_ON) return true;
  if (opts.projectId === null || opts.projectId === undefined || opts.projectId === '') return false;
  return !opts.off;
}
