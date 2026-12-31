/**
 * The declaration is a text people agree to, so it may not drift: the Hebrew is
 * the agreed wording letter for letter, and no language changes without a
 * decision about the version everyone's confirmation is kept under.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CODES } from '$lib/i18n/locales.js';
import { DECLARATION_KEYS, DECLARATION_VERSION, isCurrentDeclaration } from './version.js';

const read = (lang: string) => JSON.parse(readFileSync(`src/lib/translations/${lang}/declaration.json`, 'utf8'));
const at = (json: any, key: string): unknown => key.split('.').reduce((v, k) => v?.[k], json);
const print = (lang: string) =>
  createHash('sha256')
    .update(DECLARATION_KEYS.map((k) => String(at(read(lang), k))).join('\n'))
    .digest('hex')
    .slice(0, 12);

/** Changed the wording? Move DECLARATION_VERSION, then update these. */
const FINGERPRINTS: Record<string, Record<string, string>> = {
  '2026-12-24': {
    he: '318dcedf43c3',
    en: '7b000fbaa1e1',
    ar: 'badf067f2d6c',
    es: '879c47cabef4',
    fr: '6df9281c4b68',
    hi: '3037d2d6166c',
    ja: '3070e725df09',
    ru: '177a03634afb',
    zh: '236aea1da6d8'
  }
};

describe('the declaration', () => {
  it('is the agreed Hebrew text, letter for letter', () => {
    const he = read('he');
    const text = [
      he.worldTitle,
      he.world,
      he.hereTitle,
      he.hereIntro,
      ...['nego', 'ai', 'split', 'silence'].map((w) => `- ${he[w].name} ${he[w].text}`),
      he.hardTitle,
      he.hard,
      he.mutual
    ].join('\n');
    expect(text).toBe(`העולם שאני רוצה
אני, {{name}}, רוצה לחיות בעולם שמתנהל בהדדיות, בכבוד ומתוך רצון חופשי. האדם והחירות שלו יקרים לי יותר מכל ממון.
ההתחלה כאן
ב-1💗1 אפשר לחיות ככה כבר היום. הכול קורה בהסכמה:
- משא ומתן: כל הצעה פותחת שיחה. נציע גרסה מול גרסה, עד שנסכים.
- גישור AI: כשנרצה עזרה להתקדם, ניעזר בגישור באתר הקונצנזוס. ההצעה שלו, ההסכמה שלנו.
- חלוקה קבועה: אפשר לחלק כל יום, שבוע או חודש, וכך החשבון בינינו נשאר קטן, ברור ומעודכן.
- שתיקה: כדי שנתקדם בקצב טוב, ברוב ההחלטות שתיקה נחשבת הסכמה כשזמן התגובה עובר. כשמשהו חשוב לי, אגיב בזמן.
וברגעים שמבקשים מאיתנו יותר
גם אז, בשותפות, באספקה ובקנייה, אמשיך לחפש הסכמה. גם כשבית משפט יכול להכריע לטובתי, אבחר בדרך ההסכמה. ואם נישאר חלוקים, אוותר על הכסף גם כשהוא מגיע לי, כי הרצון החופשי של כל אדם יקר לי ממנו.
כל חשבון ב-1💗1 נפתח עם אותה הצהרה, ולכן ההבטחה הדדית.`);
    expect(he.confirm).toBe('זו ההסכמה שלי');
  });

  it.each([...CODES])('is whole in %s, with the name in it, under the version it was agreed in', (lang) => {
    const json = read(lang);
    for (const key of DECLARATION_KEYS) expect(at(json, key), key).toMatch(/\S/);
    expect(json.world.match(/\{\{name\}\}/g)).toHaveLength(1);
    expect(print(lang)).toBe(FINGERPRINTS[DECLARATION_VERSION]?.[lang]);
  });

  it('is confirmed only in its current version', () => {
    expect(isCurrentDeclaration(DECLARATION_VERSION)).toBe(true);
    for (const v of ['', null, undefined, 'true', true, '2020-01-01']) expect(isCurrentDeclaration(v)).toBe(false);
  });
});
