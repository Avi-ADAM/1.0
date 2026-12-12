// What counts as a real change to a rikma's details, and whether that change is
// already on the table. Used by updateProjectDetails (multi-member rikma) so it
// opens a Decision only for a field the member actually changed, once.
import { decisionToAmend, type AmendContext, type DecisionAttrs } from '$lib/consent/specs/projectAmend';

const blank = (v: unknown): string => (v == null ? '' : String(v));

/** A rikma name compared the way the form sends it: trimmed. "סתיו " is "סתיו". */
export function sameName(a: unknown, b: unknown): boolean {
  return blank(a).trim() === blank(b).trim();
}

/**
 * Rich text compared without the wrapper the editor adds. The editor gives back
 * `<p style="text-align: right">x</p>` for a stored plain `x` as soon as the
 * field is touched, which is not an edit. Inline formatting (bold, links)
 * is kept, so a formatting change still counts.
 *
 * Two more things the editor adds on load and a member never typed:
 *  - its own attributes — `target`/`rel`/`class` on every link, `style` on a
 *    block. Only a link's href is content; every other attribute is dropped.
 *  - entities: a stored plain `&` comes back as `&amp;`. Both sides are
 *    decoded, after the tags are normalised, so `&lt;b&gt;` stays text-equal.
 */
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'", nbsp: ' ' };

export function normalizeRichText(v: unknown): string {
  return blank(v)
    .replace(/<\/?p\b[^>]*>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<a\b[^>]*?\bhref\s*=\s*(["'])(.*?)\1[^>]*>/gi, '<a href="$2">')
    .replace(/<(?!a\b)([a-z][a-z0-9]*)\b[^>]*>/gi, '<$1>')
    .replace(/&(amp|lt|gt|quot|apos|#39|nbsp);/g, (_, e: string) => ENTITIES[e])
    .replace(/\s+/g, ' ')
    .trim();
}

export function sameRichText(a: unknown, b: unknown): boolean {
  return normalizeRichText(a) === normalizeRichText(b);
}

/** Compare two proposed values, text-insensitive to the editor's wrapper. */
function sameValue(a: unknown, b: unknown): boolean {
  if (typeof a === 'string' || typeof b === 'string' || a == null || b == null) {
    return sameRichText(a, b);
  }
  return JSON.stringify(a) === JSON.stringify(b);
}

export interface OpenDecision {
  id?: string | number;
  attributes?: DecisionAttrs & { kind?: string };
}

/**
 * True when an open (not archived) Decision of the same kind already proposes
 * the same value — submitting the form twice must not open the vote twice.
 * `proposal` is the create-time extra in the stored shape (relations as {data}).
 */
export function alreadyProposed(
  kind: string,
  proposal: DecisionAttrs,
  open: OpenDecision[] | null | undefined,
  ctx: AmendContext = {}
): boolean {
  const mine = decisionToAmend(kind, proposal, ctx);
  if (!mine) return false;
  return (open ?? []).some((d) => {
    const a = d?.attributes;
    if (!a || a.kind !== kind) return false;
    const theirs = decisionToAmend(kind, a, ctx);
    return !!theirs && theirs.path === mine.path && sameValue(theirs.value, mine.value);
  });
}
