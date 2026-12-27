/** What was held back after a report leaves the rikma's public page too, for anyone but a member. */
import { withoutHeld } from '$lib/server/discovery/held.js';

const PARTS = { matanotofs: 'matanot', open_missions: 'openMission', open_mashaabims: 'openMashaabim' } as const;

export function applyHeld<T extends { attributes?: Record<string, any> }>(project: T | null, isMember: boolean): T | null {
  if (!project?.attributes || isMember) return project;
  const attributes = { ...project.attributes };
  for (const [part, type] of Object.entries(PARTS)) {
    const list = attributes[part]?.data;
    if (Array.isArray(list)) attributes[part] = { ...attributes[part], data: withoutHeld(type, list) };
  }
  return { ...project, attributes };
}
