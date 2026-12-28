import { isHeld } from './held.js';
import { isHiddenProject } from './hiddenProjects.js';
import { normalizeMissionCard, normalizeProjectCard, normalizeResourceCard } from './normalizeCards.js';
import { byRecentActivity, groupIdentical, isPastEnd, openingKey } from './publicListing.js';

/**
 * What each public directory lists, decided once: the page renders it, and the
 * number on the door that leads there ("74 missions") is its length. The door
 * used to count rows in Strapi instead, test rikmas, closed openings and five
 * copies of one mission included: it promised 136 missions and 95 rikmas and
 * opened on 74 and 62.
 */

type Nodes = any[] | null | undefined;
const present = <T>(x: T | null): x is T => x !== null;

/** /availableMission. `nodes` are the raw rows behind the cards (map pins, catalog words). */
export function missionListing(raw: Nodes, now: number = Date.now()) {
  // A mission whose end date passed is not an offer to a stranger anymore;
  // its rikma still sees it (PLAN_CONVERSION_FUNNEL C0).
  const nodes = (raw ?? []).filter(
    (n) => !isHeld('openMission', n?.id) && !isHiddenProject(n?.attributes?.project?.data?.id) && !isPastEnd(n?.attributes?.dates, now)
  );
  // Five copies of one opening are one card with five seats.
  const missions = groupIdentical(nodes.map(normalizeMissionCard).filter(present), (m) =>
    openingKey(m.projectId, m.name, m.excerpt)
  );
  return { nodes, missions };
}

/** /availiableResorce. */
export function resourceListing(raw: Nodes) {
  const nodes = (raw ?? []).filter((n) => !isHeld('openMashaabim', n?.id) && !isHiddenProject(n?.attributes?.project?.data?.id));
  return { nodes, resources: nodes.map(normalizeResourceCard).filter(present) };
}

/** /project. */
export function projectListing(raw: Nodes) {
  return (raw ?? [])
    .map(normalizeProjectCard)
    .filter(present)
    .filter((p) => !isHiddenProject(p.id))
    .sort(byRecentActivity);
}

/**
 * How many entries each directory shows a guest, from a light read of the same
 * rows: `LISTING_FIELDS` are the only fields the rules above look at.
 */
export function listingCounts(data: any) {
  return {
    projects: projectListing(data?.projects?.data).length,
    openMissions: missionListing(data?.openMissions?.data).missions.length,
    openResources: resourceListing(data?.openMashaabims?.data).resources.length
  };
}

const NOT_ARCHIVED = '{ or: [{ lifecycle: { null: true } }, { lifecycle: { ne: "archived" } }] }';

/** The part of a query that `listingCounts` reads: the filters and limits of qids 281, 283 and 284. */
export const LISTING_FIELDS = `
  projects(pagination: { limit: 100 }) { data { id attributes { projectName } } }
  openMissions(filters: { and: [{ archived: { eq: false } }, ${NOT_ARCHIVED}] }, pagination: { limit: 500 }) {
    data { id attributes { name descrip dates project { data { id } } } }
  }
  openMashaabims(filters: { and: [{ archived: { eq: false } }, ${NOT_ARCHIVED}] }, pagination: { limit: 500 }) {
    data { id attributes { name project { data { id } } } }
  }
`;
