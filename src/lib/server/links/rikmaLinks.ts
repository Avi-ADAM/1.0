/**
 * Reading the links a rikma named itself. One place, so the public page can only
 * ever ask for the public ones: the query filters them, not the page.
 */
import { mediaUrl } from '$lib/utils/processLifecycle';
import { normalizeRikmaLinks, type RikmaLink } from '$lib/rikmaLinks/rikmaLinks';

/** Runs a qid as the service account. */
export type Run = (qid: string, vars: Record<string, unknown>) => Promise<any>;

/**
 * `members`: every link of the rikma. The caller has checked, or is about to
 * check, that the reader is a member. `public`: what a guest may see.
 * Null when the links could not be read. Never throws.
 */
export async function readRikmaLinks(run: Run, projectId: string, audience: 'members' | 'public'): Promise<RikmaLink[] | null> {
  try {
    const res = await run(audience === 'public' ? 'rikmaPublicLinks' : 'rikmaLinks', { pid: String(projectId) });
    const rows = res?.data?.spaceDocs?.data;
    if (res?.errors?.length || !Array.isArray(rows)) return null;
    return normalizeRikmaLinks(rows, mediaUrl);
  } catch {
    return null;
  }
}
