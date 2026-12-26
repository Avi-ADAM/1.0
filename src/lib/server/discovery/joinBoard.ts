import { excerptOf } from './normalizeCards.js';
import { groupIdentical, isPastEnd, openingKey } from './publicListing.js';

type Node = { id: string | number; attributes?: Record<string, any> | null };
type Rel = { data?: Node[] | null } | null | undefined;

/**
 * The open board as the join page shows it, by the rules the public
 * directories already follow (publicListing.ts): a description is plain text
 * and never a leftover "null", identical openings are one card that says how
 * many places it has, and a mission whose end date passed is not offered.
 * The nodes keep Strapi's shape; nothing is changed in the rikma itself.
 */
export function joinBoard<T extends { open_missions?: Rel; open_mashaabims?: Rel }>(
  attrs: T | null | undefined,
  now: number = Date.now()
): T | null {
  if (!attrs) return null;
  return {
    ...attrs,
    open_missions: { data: board(attrs.open_missions, now) },
    open_mashaabims: { data: board(attrs.open_mashaabims, now) }
  };
}

function board(rel: Rel, now: number) {
  const nodes = (rel?.data ?? [])
    .filter((n) => n?.attributes?.name && !isPastEnd(n.attributes.dates, now))
    .map((n) => ({ ...n, id: String(n.id), attributes: { ...n.attributes, descrip: excerptOf(n.attributes?.descrip) } }));
  return groupIdentical(nodes, (n) => {
    const a = n.attributes as Record<string, any>;
    // Same words but other hours or another price is another opening.
    return openingKey(`${a.noofhours ?? ''}/${a.perhour ?? ''}/${a.price ?? ''}/${a.kindOf ?? ''}`, a.name, a.descrip);
  });
}
