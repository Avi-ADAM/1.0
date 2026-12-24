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
    he: '89ceafe3ecf5',
    en: 'c887a338dc51',
    ar: '91df52993570',
    es: 'f22fb1395dd5',
    fr: 'e4ce9540cf04',
    hi: 'a83e582d16b3',
    ru: 'df54ce0c8d75',
    zh: '9bc8ab1ad739'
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
אני, {{name}}, רוצה לחיות בעולם בלי אלימות ובלי כפייה. שום ממון או אינטרס לא מצדיקים לפגוע באדם או לכפות עליו בכוח.
ההתחלה כאן
ב-1💗1 אפשר לחיות ככה כבר היום. הכול קורה בהסכמה:
- משא ומתן: כשלא נסכים, נציע גרסה מול גרסה, עד שנסכים.
- גישור AI: כשיהיה קשה להתקדם לבד, ניעזר בגישור באתר הקונצנזוס. ההצעה שלו, ההסכמה רק שלנו.
- חלוקה קבועה: אפשר לחלק כל יום, שבוע או חודש, כדי שלא יצטבר סכום גדול לריב עליו.
- שתיקה: כדי שנוכל להתקדם בלי עיכובים, ברוב ההחלטות שתיקה נחשבת הסכמה כשזמן התגובה עובר. אם משהו חשוב לי, אגיב בזמן.
ואם בכל זאת הגענו לרגע הקשה
גם אז לא אכפה בכוח פיזי על אף אדם, בשותפות, באספקה או בקנייה. גם לא דרך בית משפט, כי מאחורי פסק דין עומד כוח פיזי. אמשיך לחפש הסכמה, ואם לא תימצא, אוותר על הכסף. לא כי הוא לא מגיע לי, אלא כי אני לא רוצה אלימות.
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
