/**
 * A cheap, dependency-free guess at what language a user-written string is in.
 *
 * It exists for one reason: **identity rows** (§2.2). An English project
 * description shown to an English reader is the most common case on the site,
 * and if we cannot tell it is already English we treat it as a permanent cache
 * miss and keep re-asking the quota governor about it forever.
 *
 * It is a *guess*, and it says so: `unknown` is a first-class answer and the
 * right one whenever the evidence is thin. The authoritative source language is
 * the `detected` field the translation engine returns (§5.1), which is what
 * gets stored as `srcLang` and what the "תורגם מעברית" line is built from.
 * Nothing here is ever written to the cache as fact.
 *
 * Six scripts are decisive on this site — Hebrew, Arabic, Cyrillic, Han,
 * Devanagari and kana map to `he`, `ar`, `ru`, `zh`, `hi`, `ja`. (Marathi and
 * Nepali share Devanagari; neither is a site locale, so the engine's own
 * `detected` field is what settles such text.) Japanese is written in Han and
 * kana together, so the two are counted as one body of letters and a real share
 * of kana makes it Japanese — see `KANA_SHARE`. A short Japanese name with no
 * kana at all (`共同購入`) reads as `zh` here: the letters cannot tell. Latin is not: `en` and `es` share it, so Latin text is
 * separated by a small stop-word vote and falls back to `unknown`.
 */

import type { DetectedLang, Locale } from './types.js';

export type Script = 'hebrew' | 'arabic' | 'cyrillic' | 'han' | 'kana' | 'devanagari' | 'latin' | 'unknown';

export interface Detection {
    lang: DetectedLang;
    script: Script;
    /** 0–1. Share of letters in the winning script, damped for short strings. */
    confidence: number;
}

const RANGES: Array<[Script, RegExp]> = [
    ['hebrew', /[\u0590-\u05ff\ufb1d-\ufb4f]/u],
    ['arabic', /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/u],
    ['cyrillic', /[\u0400-\u052f\u2de0-\u2dff\ua640-\ua69f]/u],
    ['han', /[\u3005-\u3007\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/u],
    ['kana', /[\u3040-\u30ff\u31f0-\u31ff\uff66-\uff9f]/u],
    ['devanagari', /[\u0900-\u097f\ua8e0-\ua8ff]/u],
    ['latin', /[A-Za-z\u00c0-\u024f]/u]
];

/**
 * How much of a Han-and-kana string has to be kana for it to be Japanese.
 * Japanese prose is about half kana and a short name still has some (`買い物`);
 * a Chinese text that quotes one Japanese brand stays below this.
 */
const KANA_SHARE = 0.15;

/** The script each locale is written in. Used by the transliteration path. */
export const SCRIPT_OF: Record<Locale, Script> = {
    he: 'hebrew',
    ar: 'arabic',
    ru: 'cyrillic',
    fr: 'latin',
    zh: 'han',
    en: 'latin',
    es: 'latin',
    hi: 'devanagari',
    ja: 'kana'
};

/**
 * Can a reader of `locale` read a string in `script`? The locale's own script,
 * and for Japanese also Han alone: `田中太郎` holds no kana and is no less Japanese.
 */
export function readsScript(locale: Locale, script: Script): boolean {
    return script === SCRIPT_OF[locale] || (locale === 'ja' && script === 'han');
}

/**
 * Stop words that are common and short. Deliberately tiny: this only has to
 * separate the three Latin locales, and a bigger list is a bigger surface for
 * a false confident answer. A word that sits in two lists (`la`, `de`, `en`,
 * `que`, `un`, `se` are both Spanish and French) is evidence for neither, so
 * the vote ignores it — see `DISTINCT`.
 */
type LatinLocale = 'en' | 'es' | 'fr';
const STOPWORDS: Record<LatinLocale, string[]> = {
    en: ['the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'you', 'our', 'we', 'is', 'of', 'to', 'in', 'a', 'an', 'will', 'have'],
    es: ['el', 'la', 'los', 'las', 'de', 'del', 'y', 'para', 'con', 'que', 'una', 'un', 'por', 'en', 'es', 'se', 'su', 'nuestro', 'nuestra'],
    fr: ['le', 'la', 'les', 'de', 'des', 'du', 'et', 'pour', 'avec', 'que', 'une', 'un', 'par', 'en', 'est', 'se', 'dans', 'sur', 'au', 'aux', 'nous', 'vous', 'notre', 'votre', 'cette', 'qui']
};

/** Each locale's stop words minus the ones another Latin locale shares. */
const DISTINCT: Record<LatinLocale, string[]> = Object.fromEntries(
    (Object.keys(STOPWORDS) as LatinLocale[]).map((l) => [
        l,
        STOPWORDS[l].filter((w) =>
            (Object.keys(STOPWORDS) as LatinLocale[]).every((o) => o === l || !STOPWORDS[o].includes(w))
        )
    ])
) as Record<LatinLocale, string[]>;

/** Per-script letter counts. Everything that is not a letter is ignored. */
function countByScript(s: string): Record<Script, number> {
    const counts: Record<Script, number> = {
        hebrew: 0, arabic: 0, cyrillic: 0, han: 0, kana: 0, devanagari: 0, latin: 0, unknown: 0
    };
    for (const ch of s) {
        if (!/\p{L}/u.test(ch)) continue;
        const hit = RANGES.find(([, re]) => re.test(ch));
        counts[hit ? hit[0] : 'unknown']++;
    }
    // One language is written in both, so they never compete with each other.
    const together = counts.han + counts.kana;
    const japanese = together > 0 && counts.kana / together >= KANA_SHARE;
    counts.han = japanese ? 0 : together;
    counts.kana = japanese ? together : 0;
    return counts;
}

/**
 * Which script dominates a string, and by how much.
 *
 * Exported on its own because the validator (P2) needs exactly this to catch
 * the LLM failure mode `npm run check:script` catches in the JSON files — a
 * Cyrillic `г` inside a Hebrew word, which renders as garbage and reorders the
 * whole RTL run.
 */
export function detectScript(s: string): { script: Script; share: number; letters: number } {
    const counts = countByScript(typeof s === 'string' ? s : '');
    const letters = Object.values(counts).reduce((a, b) => a + b, 0);
    if (letters === 0) return { script: 'unknown', share: 0, letters: 0 };

    let script: Script = 'unknown';
    let best = 0;
    for (const [name, n] of Object.entries(counts) as Array<[Script, number]>) {
        if (name !== 'unknown' && n > best) {
            best = n;
            script = name;
        }
    }
    return { script, share: best / letters, letters };
}

/** The stop-word vote that separates `en`, `es` and `fr`. `null` when the top is a tie. */
function voteLatin(s: string): LatinLocale | null {
    const words = s.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
    if (words.length === 0) return null;
    const set = new Set(words);
    const scores = (Object.keys(DISTINCT) as LatinLocale[])
        .map((l) => [l, DISTINCT[l].filter((w) => set.has(w)).length] as const)
        .sort((a, b) => b[1] - a[1]);
    if (scores[0][1] === scores[1][1]) return null;
    return scores[0][0];
}

/**
 * Guess the language of a user-written string.
 *
 * Returns `unknown` — never a coin flip — when:
 * - there are no letters at all (`1,200 ₪`, `2026-09-07`);
 * - no script holds a clear majority (a genuinely mixed string);
 * - the script is Latin and the stop-word vote is a tie (which is most short
 *   Latin strings: a two-word product name is not evidence of a language).
 */
export function detectLang(s: string): Detection {
    const { script, share, letters } = detectScript(typeof s === 'string' ? s : '');
    if (letters === 0) return { lang: 'unknown', script: 'unknown', confidence: 0 };

    // A mixed string is not "mostly Hebrew", it is unreliable. 0.7 keeps
    // ordinary prose with a Latin brand name in it ("פיתוח אתר ל-Acme") on the
    // Hebrew side while refusing a genuine 50/50.
    if (share < 0.7) return { lang: 'unknown', script, confidence: share };

    if (script === 'hebrew') return { lang: 'he', script, confidence: share };
    if (script === 'arabic') return { lang: 'ar', script, confidence: share };
    if (script === 'cyrillic') return { lang: 'ru', script, confidence: share };
    if (script === 'han') return { lang: 'zh', script, confidence: share };
    if (script === 'kana') return { lang: 'ja', script, confidence: share };
    if (script === 'devanagari') return { lang: 'hi', script, confidence: share };

    if (script === 'latin') {
        const vote = voteLatin(s);
        if (!vote) return { lang: 'unknown', script, confidence: 0 };
        return { lang: vote, script, confidence: share };
    }

    return { lang: 'unknown', script, confidence: 0 };
}

/**
 * True when the string is already in the reader's language — the case that
 * must produce an `identity` row rather than a permanent miss.
 * A `unknown` detection is never "already right": it is unknown.
 */
export function isAlreadyIn(s: string, locale: Locale): boolean {
    return detectLang(s).lang === locale;
}
