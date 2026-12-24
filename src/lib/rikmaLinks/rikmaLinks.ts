/**
 * The links a rikma names itself, beside the fixed ones on `Project`
 * (docs/inprogress/PLAN_RIKMA_SHARED_INFO.md §6): an analytics report, a pixel,
 * a Slack. Each is a `space-doc` of kind `link`, so the shared library and the
 * rikma's header are one list; `showTo` says where a link is seen besides the
 * library, and its picture is the row's `file`.
 */
import { normalizeExternalUrl } from '$lib/links/externalUrl';

/** `library` = in the shared library only. A row from before the field reads as that. */
export const SHOW_TO = ['library', 'members', 'public'] as const;
export type ShowTo = (typeof SHOW_TO)[number];

export const isShowTo = (v: unknown): v is ShowTo => (SHOW_TO as readonly unknown[]).includes(v);

/** `space-doc.url` is a Strapi string: 255 characters in the database. */
export const LINK_URL_MAX = 255;
export const LINK_NAME_MAX = 80;

export interface RikmaLink {
  id: string;
  name: string;
  url: string;
  /** Absolute address of the picture, or '' (the name's first letter is shown). */
  picture: string;
  showTo: ShowTo;
}

/** The picture of a `space-doc` row: its thumbnail when Strapi made one. */
export function linkPicture(file: any, resolve: (url: string | null | undefined) => string): string {
  const a = file?.data?.attributes;
  return resolve(a?.formats?.thumbnail?.url || a?.url);
}

/** Rows of a links query → links to render. A row with no usable address is dropped. */
export function normalizeRikmaLinks(
  rows: any[] | null | undefined,
  resolve: (url: string | null | undefined) => string
): RikmaLink[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row): RikmaLink[] => {
    const a = row?.attributes ?? {};
    const url = normalizeExternalUrl(a.url);
    if (!row?.id || !url) return [];
    return [
      {
        id: String(row.id),
        name: String(a.name ?? '').trim() || linkHost(url),
        url,
        picture: linkPicture(a.file, resolve),
        showTo: isShowTo(a.showTo) ? a.showTo : 'library'
      }
    ];
  });
}

/** `https://www.example.com/a` → `example.com`. */
export function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** What stands in for a missing picture. */
export const linkInitial = (name: string): string => [...name.trim()][0]?.toUpperCase() ?? '•';
