/**
 * The shared base of the Amana (agreement.1lev1.com): its shape, its first
 * Hebrew words, and what a visitor may send about it. Pure, so the route and the
 * AI comparison read the same rules. The plan: docs/inprogress/PLAN_AMANA_BASE.md.
 */

/** One piece of the text: `t` words, `i` the point they belong to, `w` a word that can be touched, `s` the name slot. */
export interface Part {
  t: string;
  i: string;
  w?: string;
  s?: 'name';
}

export const POINTS = ['harm', 'coerce', 'consent'] as const;
export type Point = (typeof POINTS)[number];
export const isPoint = (v: unknown): v is Point => (POINTS as readonly unknown[]).includes(v);

/** In a whole line: where the name stands. A line without it keeps the name where it was. */
export const NAME_SLOT = '{name}';

/** Words that may be put differently, but not taken out: without them the base says something else. */
export const KEPT_WORDS = ['harm', 'coerce', 'consent'];

/** Points where "only because of defending a body" is an answer. */
export const DEFENCE_POINTS: Point[] = ['harm', 'coerce'];

/** Translators' notes, one for each point. */
export const POINT_NOTES: Record<Point, string> = {
  harm: 'I do not want to harm any person. Wanting is part of it: it does not say what one does when attacked.',
  coerce: 'Nothing (authority, value, aim, belief, money, interest) makes me harm a person or force them.',
  consent: 'My way with others is that both agree. Not a majority, not a judge.'
};

const say = (i: Point, ...list: (string | [string, string] | null)[]): Part[] =>
  list.map((x) => (x === null ? { t: '', i, s: 'name' } : typeof x === 'string' ? { t: x, i } : { t: x[1], i, w: x[0] }));

/** Version 1, in Hebrew. Written to Strapi once; from then on Strapi's row is the text. */
export const FIRST_HE: Part[] = [
  ...say('harm', 'אני, ', null, ', ', ['harm', 'לא רוצה לפגוע'], ' ', ['whom', 'באף אדם'], '.'),
  ...say(
    'coerce',
    'שום ', ['authority', 'סמכות'], ', ', ['value', 'ערך'], ', ', ['goal', 'מטרה'], ', ', ['faith', 'אמונה'], ', ',
    ['money', 'ממון'], ' או ', ['interest', 'אינטרס'], ' ', ['cause', 'לא יגרמו לי'], ' ', ['harm2', 'לפגוע באדם'],
    ' או ', ['coerce', 'לכפות עליו'], ' ', ['force', 'בכוח'], '.'
  ),
  ...say('consent', ['way', 'הדרך שלי היא'], ' ', ['consent', 'הסכמה הדדית'], '.')
];

/** The text as one string, a line for each point. The name slot is written `___`. */
export function plainText(parts: Part[]): string {
  return POINTS.map((p) => parts.filter((x) => x.i === p).map((x) => (x.s ? '___' : x.t)).join('')).join('\n');
}

const clean = (v: unknown, max: number): string =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';

export const cleanName = (v: unknown): string => clean(v, 80);

/** Longest personal text that is compared or kept. */
export const OWN_MAX = 600;
/** Like `clean`, but the writer's own line breaks stay. */
export const cleanOwn = (v: unknown): string =>
  typeof v === 'string' ? v.split(/\r?\n/).map((l) => clean(l, OWN_MAX)).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, OWN_MAX) : '';

export interface No {
  because: 'defence' | 'other';
  stop: string;
}

/** `{harm: {because, stop}}` as it may arrive. Null when no point in it is a real one. */
export function readNos(v: unknown): Partial<Record<Point, No>> | null {
  if (!v || typeof v !== 'object') return null;
  const out: Partial<Record<Point, No>> = {};
  for (const p of POINTS) {
    const n = (v as Record<string, any>)[p];
    if (!n || typeof n !== 'object') continue;
    out[p] = { because: n.because === 'defence' && DEFENCE_POINTS.includes(p) ? 'defence' : 'other', stop: clean(n.stop, 300) };
  }
  return Object.keys(out).length ? out : null;
}

/** One person is counted once: as "only defence" when every no of theirs is. */
export const wholeBecause = (nos: Partial<Record<Point, No>>): No['because'] =>
  Object.values(nos).every((n) => n?.because === 'defence') ? 'defence' : 'other';

/**
 * What was written in place of a whole line. In the line with the name, "I, (name),"
 * stays before it, so the same opening at its start is taken off and not said twice.
 */
export function wholeLine(words: string, point: Point, parts: Part[]): string {
  const line = parts.filter((p) => p.i === point);
  const slot = line.findIndex((p) => p.s);
  if (slot < 0 || words.includes(NAME_SLOT)) return words;
  const opening = line.slice(0, slot).map((p) => p.t).join('').replace(/[\s,]+$/, '');
  return opening && words.startsWith(opening) && /^[\s,]/.test(words.slice(opening.length))
    ? words.slice(opening.length).replace(/^[\s,]+/, '')
    : words;
}

export type Kind = 'swap' | 'drop' | 'add' | 'whole';
export interface Offer {
  kind: Kind;
  point: Point;
  part: string | null;
  words: string;
}

/**
 * A change someone offers to the base, or null when it names nothing in this text.
 *  swap: other words for one word · drop: take a word out · add: one more reason in
 *  the second line · whole: the line in other words.
 */
export function readOffer(v: any, parts: Part[]): Offer | null {
  const words = clean(v?.words, 160);
  if (v?.kind === 'swap' || v?.kind === 'drop') {
    const at = parts.find((p) => p.w && p.w === v.part);
    if (!at || !isPoint(at.i)) return null;
    if (v.kind === 'drop') return KEPT_WORDS.includes(at.w!) ? null : { kind: 'drop', point: at.i, part: at.w!, words: '' };
    return words && words !== at.t ? { kind: 'swap', point: at.i, part: at.w!, words } : null;
  }
  if (v?.kind === 'add') return words ? { kind: 'add', point: 'coerce', part: null, words } : null;
  if (v?.kind === 'whole') {
    const line = isPoint(v.point) ? wholeLine(words, v.point, parts) : '';
    return line ? { kind: 'whole', point: v.point, part: null, words: line } : null;
  }
  return null;
}

/** Below this many answers a percent says nothing, so none is given. */
export const TALLY_MIN = 20;
