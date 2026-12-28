/**
 * The pictures of a personal resource (`Sp.pics`): the first is the main one, and up to
 * four more follow it. The order is the order they are saved in.
 */
export const EXTRA_PICTURES = 4;
export const MAX_PICTURES = 1 + EXTRA_PICTURES;

export type ResourcePicture = { id: string; url: string; thumb: string };

/** An uploaded file as Strapi returns it, from a query (`{ id, attributes }`) or from `/api/upload` (flat). */
export function readPicture(node: any): ResourcePicture | null {
  const a = node?.attributes ?? node;
  if (node?.id == null || !a?.url) return null;
  return { id: String(node.id), url: String(a.url), thumb: String(a.formats?.small?.url ?? a.formats?.thumbnail?.url ?? a.url) };
}

export const readPictures = (pics: { data?: any[] | null } | null | undefined): ResourcePicture[] =>
  (pics?.data ?? []).map(readPicture).filter((p): p is ResourcePicture => p !== null).slice(0, MAX_PICTURES);

/** The ids that may be saved: upload ids, each once, no more than allowed. */
export const pictureIds = (raw: unknown): string[] =>
  [...new Set((Array.isArray(raw) ? raw : []).map((id) => String(id ?? '').trim()).filter((id) => /^\d+$/.test(id)))].slice(
    0,
    MAX_PICTURES
  );
