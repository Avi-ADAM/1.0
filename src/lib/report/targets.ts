/**
 * What on a page can be reported (docs/inprogress/PLAN_REPORTS.md §5.2).
 *
 * A card or a page says what it is with one attribute, `data-report="openMission:123"`, and
 * nothing else: no button and no logic of its own. The names are the ones the translation
 * manifest uses ($lib/translation/fields.js).
 */
export const REPORTABLE = ['project', 'openMission', 'openMashaabim', 'matanot', 'user', 'ratson', 'maagad'] as const;
export type ReportableType = (typeof REPORTABLE)[number];

/** The shared catalog: templates and names that anyone picks from. Hidden by unpublishing the row. */
export const CATALOG = ['mission', 'mashaabim', 'skill', 'tafkidim', 'workWay', 'vallue'] as const;
export type CatalogType = (typeof CATALOG)[number];
export const isCatalog = (v: unknown): v is CatalogType => CATALOG.includes(v as CatalogType);

/** Everything that is checked when it is published (PLAN_PUBLISH_SCAN). Not all of it can be marked on a page. */
export type ContentType = ReportableType | CatalogType | 'sp' | 'missionOffer' | 'rikmaEvent';
export type ContentTarget = { type: ContentType; id: string };

/** In the order they are offered: the two that cannot wait come first. */
export const REASONS = ['danger', 'private', 'hurtful', 'misleading', 'spam', 'other'] as const;
export type ReportReason = (typeof REASONS)[number];

export type ReportTarget = { type: ReportableType; id: string };

export const isReason = (v: unknown): v is ReportReason => REASONS.includes(v as ReportReason);

export function targetOf(type: unknown, id: unknown): ReportTarget | null {
  if (!REPORTABLE.includes(type as ReportableType) || !/^\d{1,9}$/.test(String(id ?? ''))) return null;
  return { type: type as ReportableType, id: String(id) };
}

export function parseTarget(mark: string | null | undefined): ReportTarget | null {
  const [type, id, more] = String(mark ?? '').split(':');
  return more === undefined ? targetOf(type, id) : null;
}

/** Spread onto the root of whatever shows the thing: `<li {...reportable('matanot', p.id)}>`. */
export function reportable(type: ReportableType, id: string | number | null | undefined): Record<string, string> {
  const target = targetOf(type, id);
  return target ? { 'data-report': `${type}:${target.id}` } : {};
}

/** The same for a page that is about one thing: a report sent from it starts with that thing. */
export function reportablePage(type: ReportableType, id: string | number | null | undefined, name: string | null | undefined): Record<string, string> {
  const mark = reportable(type, id);
  return mark['data-report'] ? { ...mark, 'data-report-whole': '', 'data-report-name': name ?? '' } : {};
}

/** A mapping from the map's own kinds. An offer lives inside its pool. */
const MAP_KINDS: Record<string, ReportableType> = {
  wish: 'ratson',
  maagad: 'maagad',
  mission: 'openMission',
  resource: 'openMashaabim',
  product: 'matanot',
  project: 'project'
};
export function reportableOnMap(item: { kind: string; id: string | number; title?: string }): Record<string, string> {
  const mark = MAP_KINDS[item.kind] ? reportable(MAP_KINDS[item.kind], item.id) : {};
  return mark['data-report'] ? { ...mark, 'data-report-name': item.title ?? '' } : {};
}
