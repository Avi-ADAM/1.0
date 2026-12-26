/**
 * The stone every store plugin is shown as: an eight-sided cut in a gold ring.
 * Pure geometry, so the drawing is the same in every size.
 */
import type { StoreListing, StoreShelf } from '$lib/plugins/types';

export type GemHue = StoreShelf;

/** Lightest facet to darkest. The middle one is the table the glyph stands on (4.5:1 under white). */
export const GEM_HUES: Record<GemHue, readonly [string, string, string, string, string]> = {
  reach: ['#ff8ec9', '#ff4bb0', '#d6007a', '#a8005f', '#7a0046'],
  work: ['#a9d4ff', '#5fa8f5', '#2368c0', '#1c549c', '#123a70'],
  money: ['#a5ecc4', '#4fc98a', '#177d49', '#14703f', '#0d4f2c'],
  knowledge: ['#fbe7a6', '#eec455', '#8f6508', '#765306', '#533b03']
};

const at = (r: number, i: number): string => {
  const a = (Math.PI * 2 * (i + 0.5)) / 8 - Math.PI / 2;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
};

/** Light from the top: the facets that face it are the light ones. */
const LIGHT = [0, 1, 3, 4, 4, 3, 2, 1];

export const FACETS = LIGHT.map((shade, i) => ({ shade, points: `${at(39, i)} ${at(39, i + 1)} ${at(25, i + 1)} ${at(25, i)}` }));
export const TABLE = LIGHT.map((_, i) => at(25, i)).join(' ');
export const PRONGS = [0, 2, 4, 6].map((i) => at(43, i).split(',').map(Number) as [number, number]);

/** The drawing on the table: white lines, and a filled dot where one is wanted. */
export const GLYPHS: Record<StoreListing['glyph'], { path: string; dot?: number }> = {
  broadcast: {
    path: 'M41.5 58.5a12 12 0 0 1 0-17M58.5 41.5a12 12 0 0 1 0 17M36.3 63.7a19.4 19.4 0 0 1 0-27.4M63.7 36.3a19.4 19.4 0 0 1 0 27.4',
    dot: 4.2
  },
  calendar: { path: 'M36.5 40h27v24.5h-27zM36.5 48.2h27M43.5 35.5v8M56.5 35.5v8M43.5 56.5l4.5 4 8.5-7.5' },
  puzzle: { path: 'M39 42h7.2a4.6 4.6 0 1 1 7.6 0H61v7.2a4.6 4.6 0 1 1 0 7.6V64H39z' }
};

/** What the plugins that come with every rikma are about, for their stone's colour. */
const HUE_OF_DOOR: Record<string, GemHue> = { doing: 'work', value: 'money', people: 'reach', agree: 'money', pulse: 'knowledge' };
export const hueOfDoor = (door: string | null | undefined): GemHue => HUE_OF_DOOR[door ?? ''] ?? 'knowledge';
