/**
 * How well one opportunity fits the member who holds it
 * (docs/inprogress/PLAN_DISCOVERY_NETWORK.md §5.1, stage 3).
 *
 * An opportunity carries words, not catalog ids — it came from someone else's
 * site — so this scores text against text: the member's skill and role names
 * (every locale Strapi holds for them) and the brief they wrote ("what I seek",
 * "what I offer"), against the item's title, excerpt and skill words.
 *
 * Two rules carried over from the mission engine:
 *  - **ranking only, never a filter.** Every item stays in the box; a low score
 *    puts it lower, it never hides it (CLAUDE.md "a held skill always qualifies").
 *  - **explainable.** The score comes with the exact words that produced it, so
 *    the card can say why, and so the weekly precision report can tell which
 *    signal is wrong. Weights are constants here; they change in a PR, with the
 *    report, never by themselves.
 *
 * Pure and deterministic.
 */
import type { Compensation } from './normalize';

export const FIT_WEIGHTS = {
  skill: 20,
  skillCap: 60,
  word: 8,
  wordCap: 32,
  compensationMatch: 10,
  compensationMismatch: -10,
  /** Found by software on someone else's site: nobody vouched for it. */
  unverifiedFactor: 0.9
} as const;

export interface FitProfile {
  /** Skill and role names, any locale. */
  skills: string[];
  /** What the member seeks and offers, as they wrote it. */
  brief: string;
  /** Payment shapes the member said suit them. Empty = not said. */
  accept: Compensation[];
}

export interface FitInput {
  title: string;
  summary: string;
  skills: string[];
  compensation: string;
  trust: string;
}

export interface FitReasons {
  skills: string[];
  words: string[];
  compensation: 'match' | 'mismatch' | null;
}

export interface Fit {
  score: number;
  reasons: FitReasons;
}

// Words too common to say anything about a fit, in the languages members write in.
const STOP = new Set(
  (
    'the and for with you your our are from that this will have who can not but all any into per ' +
    'looking need needs want wants seek seeking offer offering work job jobs project projects help ' +
    'את של על עם זה זו גם או כל אני אנחנו אתם הוא היא מה מי לא כן יש אין רוצה מחפש מחפשת מחפשים צריך צריכה ' +
    'עבודה פרויקט עזרה להציע מציע מציעה ' +
    'في من على مع هذا هذه أنا نحن عن إلى أو كل ' +
    'и в на с для это что как мы вы не по из ' +
    'el la los las de del en con para por que una uno un es y o ' +
    '的 和 在 是 我 我们 你 有 为'
  ).split(/\s+/)
);

// Two-letter words that do name a skill. Every other short token is noise.
const SHORT = new Set(['ux', 'ui', 'ai', 'ml', 'qa', 'hr', 'pr', 'bi', 'vr', 'js', 'ts', 'db', '3d', 'c#']);

const HE_PREFIX = /^[ובהלמשכ](?=[א-ת]{3,})/;

/** Lower-case words of a text, with niqqud and one Hebrew prefix letter removed. */
export function words(text: string): string[] {
  const out: string[] = [];
  const norm = String(text ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[֑-ׇ]/g, '');
  for (const m of norm.matchAll(/[\p{L}\p{N}][\p{L}\p{N}+#.-]*/gu)) {
    const w = m[0].replace(/[.-]+$/, '');
    if (!w || STOP.has(w)) continue;
    // CJK has no spaces: a run counts if it is at least two characters.
    const cjk = /\p{Script=Han}/u.test(w);
    if (!cjk && w.length < 3 && !SHORT.has(w)) continue;
    out.push(w);
    const bare = w.replace(HE_PREFIX, '');
    if (bare !== w && !STOP.has(bare)) out.push(bare);
  }
  return out;
}

function phrase(text: string): string {
  return words(text).join(' ');
}

export function scoreOpportunityFit(item: FitInput, profile: FitProfile): Fit {
  const itemWords = new Set([
    ...words(item.title),
    ...words(item.summary),
    ...item.skills.flatMap((s) => words(s))
  ]);
  const itemPhrase = ` ${[phrase(item.title), phrase(item.summary), ...item.skills.map(phrase)].join(' ')} `;

  // A skill name fits when all its words appear ("product design" needs both),
  // so a one-word overlap with a long name is not claimed as the skill.
  const skillHits: string[] = [];
  const seen = new Set<string>();
  for (const name of profile.skills) {
    const p = phrase(name);
    if (!p || seen.has(p)) continue;
    seen.add(p);
    const ws = p.split(' ');
    const hit = ws.length > 1 ? itemPhrase.includes(` ${p} `) || ws.every((w) => itemWords.has(w)) : itemWords.has(p);
    if (hit) skillHits.push(name.trim());
  }

  const claimed = new Set(skillHits.flatMap((s) => words(s)));
  const wordHits = [...new Set(words(profile.brief))].filter((w) => itemWords.has(w) && !claimed.has(w));

  let compensation: FitReasons['compensation'] = null;
  if (profile.accept.length && item.compensation && item.compensation !== 'unknown') {
    compensation = (profile.accept as string[]).includes(item.compensation) ? 'match' : 'mismatch';
  }

  let score =
    Math.min(FIT_WEIGHTS.skillCap, skillHits.length * FIT_WEIGHTS.skill) +
    Math.min(FIT_WEIGHTS.wordCap, wordHits.length * FIT_WEIGHTS.word) +
    (compensation === 'match' ? FIT_WEIGHTS.compensationMatch : 0) +
    (compensation === 'mismatch' ? FIT_WEIGHTS.compensationMismatch : 0);
  if (item.trust !== 'self') score *= FIT_WEIGHTS.unverifiedFactor;
  score = Math.max(0, Math.min(100, Math.round(score)));

  return {
    score,
    reasons: { skills: skillHits.slice(0, 6), words: wordHits.slice(0, 6), compensation }
  };
}

/** How a score reads on the card. Null = nothing to say (unscored or no overlap). */
export function fitBand(score: number | null | undefined): 'strong' | 'good' | 'partial' | null {
  if (score == null || score <= 0) return null;
  if (score >= 50) return 'strong';
  if (score >= 25) return 'good';
  return 'partial';
}

/** Best fit first; equal fits keep their order (newest first, as listed). Null scores last. */
export function byFit<T extends { fitScore: number | null }>(rows: T[]): T[] {
  return rows
    .map((r, i) => [r, i] as const)
    .sort(([a, i], [b, j]) => (b.fitScore ?? -1) - (a.fitScore ?? -1) || i - j)
    .map(([r]) => r);
}

/**
 * Precision of the fit, from the members' own "fits me / doesn't fit"
 * (§5.3): for each score band, how many rated items were rated as fitting.
 * Read weekly; the weights above change by hand when a band lies.
 */
export const FIT_BANDS = [0, 20, 40, 60, 80] as const;

export interface PrecisionBand {
  from: number;
  rated: number;
  relevant: number;
  precision: number | null;
}

export function fitPrecision(rows: { fitScore: number | null; feedback: string | null }[]): PrecisionBand[] {
  const bands = FIT_BANDS.map((from) => ({ from, rated: 0, relevant: 0, precision: null as number | null }));
  for (const r of rows) {
    if (r.fitScore == null || (r.feedback !== 'relevant' && r.feedback !== 'notRelevant')) continue;
    let k = 0;
    for (let i = 0; i < FIT_BANDS.length; i++) if (r.fitScore >= FIT_BANDS[i]) k = i;
    bands[k].rated++;
    if (r.feedback === 'relevant') bands[k].relevant++;
  }
  for (const b of bands) b.precision = b.rated ? Math.round((b.relevant / b.rated) * 100) / 100 : null;
  return bands;
}
