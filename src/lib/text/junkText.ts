/**
 * Words nobody wrote: what a broken form saved instead of nothing. Old rows
 * carry them in description fields, and every public page has to read them as
 * "no description".
 */

const JUNK = new Set(['undefined', 'null', 'nan', '[object object]']);

export function isJunkText(text: unknown): boolean {
  if (typeof text !== 'string') return true;
  const s = text.trim().toLowerCase();
  return s === '' || JUNK.has(s);
}

/**
 * A few old descriptions were saved with their markup escaped (`\<p\>`, `it\'s`),
 * so stripping the tags left the backslashes behind.
 */
export function unescapeMarkup(html: string): string {
  return html.replace(/\\(?=[<>'"])/g, '');
}
