import type { PageServerLoad } from './$types';
import { sendToSer } from '$lib/send/sendToSer.js';
import { rtKey } from '$lib/realtime/scopes.js';
import { normalizeChanges } from '$lib/plugins/toolset';
import { standingVotes, voterOf } from '$lib/decision/rounds';
import type { PluginChange } from '$lib/plugins/types';
import { isCatalogRikma } from '$lib/server/plugins/catalog';

interface ToolsProposal {
  id: string;
  changes: PluginChange[];
  /** My own yes is on the version that stands. */
  mine: boolean;
  deadline: string | null;
}

/**
 * The proposals about the rikma's tools that are still on the table. What the
 * rikma has now comes from the layout, which is also what refuses non-members:
 * `await parent()` first.
 */
export const load: PageServerLoad = async ({ params, fetch, parent, depends }) => {
  const { uid } = await parent();
  depends(rtKey(`project:${params.projectId}`));

  const res: any = await sendToSer({ pid: params.projectId }, 'pluginRikmaRead', 0, 0, true, fetch).catch(() => null);
  const rikma = res?.data?.project?.data?.attributes;
  const proposals: ToolsProposal[] = (rikma?.decisions?.data ?? []).map((d: any) => ({
    id: String(d.id),
    changes: normalizeChanges(d.attributes?.pluginChange) ?? [],
    mine: standingVotes(d.attributes?.vots ?? []).some((v: any) => v.what === true && String(voterOf(v)) === String(uid)),
    deadline: d.attributes?.timegrama?.data?.attributes?.date ?? null
  }));
  // Before 1.0b is deployed the read is refused; the screen says so instead of failing on "send".
  // The catalog rikma also lists, suspends and restores the shared catalog's plugins.
  return { available: !!rikma, proposals, catalogRikma: isCatalogRikma(params.projectId) };
};
