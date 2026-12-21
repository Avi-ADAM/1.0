/**
 * A link that opens the concierge composer with the wish already written
 * (docs/inprogress/PLAN_CONCIERGE_AGENT_DISCOVERY.md A1).
 *
 *   https://www.1lev1.com/wish/new?lang=en&via=agent#title=…&text=…
 *
 * Any agent can build one, with or without our MCP server: it writes the wish
 * in the person's words, the person reads it, changes it and sends it. The link
 * only fills the form - it never sends, saves or runs anything.
 *
 * The words are after the `#`, which a browser does not send to the server, so
 * a wish never lands in an access log (the same reason WISH_PREFILL_KEY is not a
 * URL parameter). Dates, budget and place have no parameters of their own: they
 * belong in the text, where Lev reads them into their squares.
 */

export const WISH_LINK_TITLE_MAX = 120;
export const WISH_LINK_TEXT_MAX = 4000;
/** Who built the link. Anything else in the URL reads as `agent`. */
export const WISH_VIA = ['agent', 'mcp'] as const;
export type WishVia = (typeof WISH_VIA)[number];

export interface WishLink {
  title: string;
  /** Plain text, paragraphs split by a blank line. Never markup. */
  text: string;
  via: WishVia;
}

const COMPOSER = 'https://www.1lev1.com/wish/new';

/** Control characters out (newlines stay), outer space trimmed, length capped. */
function clean(raw: string | null | undefined, max: number): string {
  return (
    String(raw ?? '')
      .replace(/\r\n?/g, '\n')
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
      .trim()
      .slice(0, max)
      // A cut in the middle of an emoji leaves half a character behind, which
      // encodeURIComponent refuses to encode.
      .replace(/[\ud800-\udbff]$/, '')
      .trim()
  );
}

/** encodeURIComponent leaves ( ) ' * ! alone, and chat clients end a link at them. */
const enc = (s: string): string =>
  encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

export function buildWishLink(input: { text: string; title?: string; lang?: string; via?: WishVia }): string {
  const query = [input.lang ? `lang=${enc(input.lang)}` : '', `via=${input.via ?? 'agent'}`].filter(Boolean).join('&');
  const title = clean(input.title, WISH_LINK_TITLE_MAX).replace(/\s+/g, ' ');
  const hash = [title ? `title=${enc(title)}` : '', `text=${enc(clean(input.text, WISH_LINK_TEXT_MAX))}`]
    .filter(Boolean)
    .join('&');
  return `${COMPOSER}?${query}#${hash}`;
}

/** The wish in a composer URL, or null when it carries none. */
export function parseWishLink(url: { search: string; hash: string }): WishLink | null {
  const params = new URLSearchParams(url.hash.replace(/^#/, ''));
  const title = clean(params.get('title'), WISH_LINK_TITLE_MAX).replace(/\s+/g, ' ');
  const text = clean(params.get('text'), WISH_LINK_TEXT_MAX);
  if (!title && !text) return null;
  const via = new URLSearchParams(url.search).get('via');
  return { title, text, via: via === 'mcp' ? 'mcp' : 'agent' };
}
