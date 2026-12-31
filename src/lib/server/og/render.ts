/**
 * Element tree → PNG, for the share cards.
 *
 * satori lays the tree out and emits SVG with every glyph already converted to
 * a path (so resvg needs no fonts of its own — and no system fonts: the Docker
 * image is alpine with none installed). resvg then rasterises. ~150–250 ms per
 * card on a small VPS; the endpoint caches for an hour and the chat apps cache
 * the result on their side, so this runs a handful of times per shared link.
 *
 * Both libraries are loaded lazily: `@resvg/resvg-js` is a native module, and
 * nothing else in the server should pay for it (or fail on a platform without
 * a prebuilt binary) unless a card is actually requested.
 */
import type { OgNode } from './cards.js';
import { OG_HEIGHT, OG_WIDTH } from './cards.js';
import { ogFonts } from './fonts.js';
import { loadScriptFonts, needsFetchedFont } from './cjkFonts.js';

/** Every word a card draws, in one string. */
export function cardText(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(cardText).join(' ');
  return node && typeof node === 'object' ? cardText((node as OgNode).props?.children) : '';
}

/**
 * `complete` is false when Chinese, Japanese or Hindi characters were left without a font
 * (Google Fonts did not answer): the card is drawn with boxes in their place.
 */
export async function renderCardSvg(
  tree: OgNode,
  fetchImpl: typeof fetch = fetch
): Promise<{ svg: string; complete: boolean }> {
  const { default: satori } = await import('satori');
  // Chinese, Japanese and Hindi are not embedded, see cjkFonts.ts. A new array each time:
  // satori keeps one font loader per array it is given.
  const fonts = [...ogFonts(), ...(await loadScriptFonts(cardText(tree), fetchImpl))];
  let complete = true;
  const svg = await satori(tree as any, {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: fonts as any,
    // Called with the characters no font above holds. It only takes note of
    // them: a font handed over here would be shadowed by one of the same name.
    loadAdditionalAsset: async (_languageCode: string, segment: string) => {
      if (needsFetchedFont(segment)) complete = false;
      return [];
    }
  });
  return { svg, complete };
}

export async function renderCard(
  tree: OgNode,
  fetchImpl: typeof fetch = fetch
): Promise<{ png: Buffer; complete: boolean }> {
  const { svg, complete } = await renderCardSvg(tree, fetchImpl);
  const { Resvg } = await import('@resvg/resvg-js');
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: OG_WIDTH } }).render().asPng();
  return { png: Buffer.from(png), complete };
}

export async function renderCardPng(tree: OgNode): Promise<Buffer> {
  return (await renderCard(tree)).png;
}
