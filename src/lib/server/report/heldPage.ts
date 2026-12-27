/**
 * A page of something that is held back after a report (PLAN_REPORTS §6.2). To everyone it is
 * not there; whoever stands behind it still opens it, with a line that says why and where to
 * answer. One place for all the public pages of single things: the layout they share.
 */
import { error } from '@sveltejs/kit';
import type { ReportableType } from '$lib/report/targets.js';
import { heldItem } from '$lib/server/discovery/held.js';

const PAGES: Record<string, ReportableType> = {
  '/(regandnon)/project/[id=integer]': 'project',
  '/(regandnon)/project/[id=integer]/join': 'project',
  '/(regandnon)/project/[id=integer]/support': 'project',
  '/(regandnon)/availableMission/[id]': 'openMission',
  '/(regandnon)/availiableResorce/[id]': 'openMashaabim',
  '/(regandnon)/gift/[id]': 'matanot',
  '/(regandnon)/user/[id]': 'user',
  '/(regandnon)/wish/[id]': 'ratson',
  '/(regandnon)/maagad/[id]': 'maagad'
};

/** The case, for its author; null when nothing is held. Anyone else gets a page that is not there. */
export function heldFor(type: string, id: string | undefined, uid: unknown): { caseId: string } | null {
  const held = heldItem(type, id);
  if (!held) return null;
  if (uid && held.authors.includes(String(uid))) return { caseId: held.caseId };
  error(404, 'Not found');
}

export function heldOnPage(routeId: string | null, params: Record<string, string | undefined>, uid: unknown): { caseId: string } | null {
  const type = routeId ? PAGES[routeId] : undefined;
  return type ? heldFor(type, params.id, uid) : null;
}
