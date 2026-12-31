# איך מוסיפים שפה לאתר — מדריך לסשן

> מדריך קבוע. נבנה מהמסלול של `zh` (2026-12-07), `fr` (2026-12-09) `hi` (2026-12-18) ו־`ja` (2026-12-31) —
> [PLAN_ZH_LOCALE](./done/PLAN_ZH_LOCALE.md) הוא המפה המלאה, [PLAN_FR_LOCALE](./done/PLAN_FR_LOCALE.md)
> הוא הגרסה הקצרה, ו־[PLAN_JA_LOCALE](./inprogress/PLAN_JA_LOCALE.md) הוא העדכני. **למה ובאיזה סדר** — [PLAN_MULTILINGUAL_SEO](./inprogress/PLAN_MULTILINGUAL_SEO.md).
>
> **הרישום האחד:** `src/lib/i18n/locales.js`. כמעט כל רשימת שפות באתר נגזרת ממנו,
> ו־`npm run check:locales` נכשל על רשימה שנכתבה ביד.

לאורך המסמך `xx` = קוד השפה החדשה (ISO 639-1), `xx-YY` = ה־BCP-47 שלה
(`pt-BR`, `de-DE`, `uk-UA`).

---

## 0. לפני שמתחילים — 10 דקות

1. **החלטות שפה** (כתוב אותן בראש `docs/inprogress/PLAN_XX_LOCALE.md` — העתק את
   המבנה של `PLAN_FR_LOCALE.md`):
   - `xx-YY`, כיוון (`rtl` רק אם הכתב מימין לשמאל), מטבע ברירת מחדל ל־`home.json`.
   - **"רקמה" בשפה הזו:** תעתיק, מין דקדוקי, ריבוי, והמילים האסורות (המילה המקומית
     ל"רקמה/אריג/רשת" כשם הקבוצה). זה נכנס לטבלה ב־`CLAUDE.md` (סעיף Terminology).
   - **מילון מונחים**: deal, wish, concierge, lead, demand pool, shift, timer,
     counter-proposal, split, partner, site share, stipend, Lev. העתק את הרשימה מ־
     `PLAN_FR_LOCALE.md` §2 וקבע מונח לכל אחד.
   - **אין "לא"**: איך אומרים "הצעת־נגד" / "גרסה אחרת" — לא "דחייה".
   - פנייה (רשמית/לא רשמית), פיסוק (מירכאות, רווחים לפני סימנים), ריבוי (`_one/_other`
     או קטגוריות CLDR נוספות — `ru`/`uk`/`pl`/`ar` צריכים `few`/`many`).
2. **מצא את טביעת הרגל של השפה האחרונה שנוספה** — זו רשימת המקומות המדויקת:

   ```powershell
   git grep -lE "['\"]fr['\"]|fr-FR|\bfr:|\bfr\?:" -- src scripts ':!src/lib/translations/*/' ':!src/generated'
   ```

   כל קובץ ברשימה צריך לקבל גם `xx` (או החלטה מפורשת למה לא). זו השיטה האמינה
   ביותר כרגע — הטבלאות למטה מסדרות אותה לקטגוריות.

## 1. הצנרת — שורה ברישום (~10 דקות)

**`src/lib/i18n/locales.js`:** הוסף `'xx'` ל־`CODES` ושורה ל־`LOCALE_INFO`:

```js
pt: { native: 'Português', label: 'PT', dir: 'ltr', bcp47: 'pt-BR', intl: 'pt-BR', cache: false, profile: false },
```

`cache`/`profile` נשארים `false` עד שה־enums ב־1.0b מכילים את השפה (סעיף 4).
צור `src/lib/translations/xx/` (העתק של `en/`) **באותו commit** — `routes.js` טוען כל
namespace לכל קוד, ו־`hooks.server.js` קורא `xx/home.json` בעלייה.

מזה נגזרים אוטומטית: טבלת ה־loader, `<html lang/dir>`, `content-language`, `og:locale`,
כותרת דף הבית, hreflang ו־sitemap, `?lang=`/עוגייה/`Accept-Language`, הכפתור
ב־`LangSwitch` (מעל שלוש שפות הוא תפריט נפתח, בפאנלים `inline`), פורמט כסף, הטיפוס `Locale`, `inLanguage`, ורשימות הנמען המרכזיות
(`MCP_LANGS`, `AGENT_LANGS`, `NOTICE_LOCALES`, `MAIL_LOCALES`, `BOT_LANGS`, `OG_LANGS`,
`z.enum` בכלים).

**עדיין ביד:**

| קובץ | מה |
| --- | --- |
| טיימרים/תאריכים | `MonthlyHours`, `TimerSessions`, `TimersPanel`, `fini`, `fiappru`, `mission.svelte`, `taskModal` — מפת locale ל־`Intl.DateTimeFormat` (עדיף: להחליף ב־`LOCALE_INFO[l].intl`). |
| בוחרי שפה עם עיצוב משלהם | `userPr/editBasic.svelte`, `main/growpage.svelte`, `main/newfront.svelte`, `main/beinang.svelte`, `hub/HubHeader.svelte`, `concierge/WishForm.svelte`. |
| `src/app.postcss` | רק לכתב שהגופן הלטיני לא מכסה: `html:lang(xx) body { font-family: … }` (ראה `lang(zh)`, `lang(hi)`, `lang(ja)`), ואם צריך גם משפחה ב־Google Fonts ב־`app.html`. |

אחרי השורה ברישום, `npm run check` מצביע על כל מפה מוקלדת `Record<Locale, …>`
שחסר בה `xx` — זו רשימת העבודה של סעיף 2.

## 2. מפות בשפת הנמען — מה ש־`$t()` לא יכול לבטא

טקסט שנשלח **בשפה של מי שמקבל**, לא של מי שגולש. כל מפה `{ he, en, … }` כאן צריכה
`xx`; בלעדיה הנמען מקבל את ה־fallback (בדרך כלל אנגלית) — בלי שגיאה.

- **מיילים:** `src/lib/server/**/mail.ts` (`events/`, `signupNudge/`, `exhibit/visitorMail`,
  `events/reminderMail`, `matching/notify`, `consent/recoveryNotify`), `src/lib/shop/orderMail.ts`,
  `src/lib/components/mail/*.svelte`.
- **התראות וכרטיסים:** `server/notices/translate.ts`, `server/og/labels.ts`,
  `server/telegram/botTexts.js`, `server/opportunities/reason.ts`.
- **סוכנים ו־AI:** `mastra/lib/agentLanguage.ts` (`AGENT_LANGS`), `mastra/tools/*`,
  `server/mcp/lang.ts`, `server/mcp/apps/timerApp.ts`, `assistant/revise.ts`,
  `assistant/supplierJoin.ts`, `playbooks/draftPrompt.ts`, `server/discovery/draft.ts`,
  `server/exhibit/draft.ts`, `server/ai/transcribe.ts`, `routes/api/{analyze-business,analyze-cv,concierge-extract,mission/describe,mission/suggest,report}`.
- **Action configs** שמחזירים טקסט לנמען (`LanguageStrings` — הוסף `xx?`):
  `answerDealReceipt`, `createLead`, `deliverDeal`, `events`, `leaveMeeting`,
  `messageLeadOnSite`, `playbooks`, `updateUserBasic`, `withdrawCandidacy`;
  וגם `server/deal/offerDeal.ts`, `server/sheirut/dealEdit.ts`, `server/consent/deviceCosign.ts`.
- **שונות:** `routes/quorum/copy.js`, `routes/api/guest/presence`, `server/signupNudge/source.ts`,
  `server/concierge/searchProviders/gemini.ts`.

## 3. הטקסטים — 93 namespaces

**מקור התרגום: אנגלית** (`src/lib/translations/en/`), לא עברית — האנגלית נבדקה
ומונחיה קבועים. העתק את התיקייה ל־`src/lib/translations/xx/` ותרגם קובץ־קובץ;
המפתחות חייבים להישאר זהים.

**חלוקה לסוכנים מקבילים** (זה החלק הארוך): פצל את 93 הקבצים ל־5–6 קבוצות לפי גודל,
וכל סוכן מקבל: רשימת הקבצים שלו, החלטות סעיף 0 (מילון, רקמה, פנייה, ריבוי, "אין
לא"), והכללים הבאים —

- אל תיגע במפתחות, רק בערכים. אל תתרגם `{{placeholders}}`; סוגר יחיד (`{restime}`)
  נשאר כמו שהוא — הקוד מחליף אותו ב־`.replace`.
- ריבוי בתחביר `{{count; 1:…; default:…;}}` כמו באנגלית; שפה בלי ריבוי — מחרוזת אחת.
- שמות לדוגמה (מחשבון השותפים וכו׳) — שמות מקומיים; מטבע מקומי ב־`home.json`.
- `home.json`: `meta.title`/`meta.description` נכתבים **לחיפוש** בשפה הזו (ראה
  PLAN_MULTILINGUAL_SEO §S2), `pageUrl` עם `?lang=xx`.
- אל תכניס תווים מכתב אחר לתוך מילה (`check:script`).

## 4. שכבת התרגום של תוכן משתמשים (T3)

| קובץ | מה |
| --- | --- |
| `src/lib/translation/detect.ts` | כתב מכריע (כמו Han/עברית/ערבית) — הוסף. כתב לטיני/קירילי משותף — מילות עצירה + מפת `DISTINCT`; תיקו מחזיר `null`. **`uk` מול `ru`:** `і ї є ґ` מכריעות. |
| `src/lib/translation/glossary.ts` | מונחי הפלטפורמה ב־`xx`. |
| `src/lib/translation/displayName.ts` | רק לכתב לא לטיני — איך מוצג שם משתמש. |
| `src/lib/translation/mixedScript.js` | רק לכתב חדש, או לשפה שכותבת שני כתבים במילה אחת (ביפנית קאנה וקאנג'י). |
| `src/lib/server/translation/vocabReviewed.json` | שמות הקטלוג שנבדקו ביד. `xx` לכל שם שכבר יש לו `hi`/`ja`, אחרת המכונה קונה אותם. |
| `src/lib/translation/vocab.svelte.ts` | הקטלוג המשותף (כישורים/תפקידים) — `xx` הולך דרך המטמון כמו `ar/ru/es/fr/zh`. |
| `src/lib/server/translation/{fill,gemini,validate}.ts`, `routes/api/translate/warm` | רשימות שפה ושם השפה ל־prompt. |
| `src/lib/server/og/cjkFonts.ts` | רק לכתב שהגופן של הכרטיס לא מכסה (CJK, תאית, געז). דוונאגרי ויפנית כבר שם — כתב חדש הולך באותה תבנית. סימנים משותפים (`ー`, `।`) שייכים ל־`Script=Common`: לזהות לפי בלוק, ולהוסיף את השפה ל־`glyphs.test.ts`. |

### `storable.ts` — מה ש־Strapi יכול לשמור (סדר הפריסה!)

enum ב־GraphQL דוחה ערך לא מוכר **לבקשה כולה**.

1. **1.0b:** הוסף `xx` ל־`srcLang`/`tgtLang` ב־
   `src/api/text-translation/content-types/text-translation/schema.json` ול־`lang` של
   `User` (users-permissions).
2. `npm run types:update` (או עריכה ידנית של שלושת ה־enums ב־`src/generated/graphql.ts`
   עד ה־deploy — כמו ב־`fr`).
3. `'xx'` ל־`CACHE_LOCALES` ול־`PROFILE_LANGS` ב־`src/lib/translation/storable.ts`.
   `storable.test.ts` נכשל עד ששני הצדדים שווים.
4. **פריסה: 1.0b לפני האתר, או יחד.** אחרת כל שמירת פרופיל של קורא `xx` נדחית (כולל
   שם וביו) וכל שורת מטמון `xx` נקנית מחדש כל יום.

**עלות:** ה־backfill קונה עכשיו שורה נוספת לכל מחרוזת. הריצות הראשונות ימלאו את
החסר על חשבון המכסה היומית — לבדוק עם
`npx tsx src/lib/jobs/backfill-translations.ts --status`.

## 5. תיעוד

- `CLAUDE.md`: עמודה בטבלת "rikma in every language", המילים האסורות, המין הדקדוקי,
  ושורת ה־gloss אם יש; עדכן "seven locales" / רשימת `he, en, ar…` בסעיף i18n.
- `docs/inprogress/PLAN_XX_LOCALE.md` + שורה ב־`docs/README.md` (inprogress).
- בדיקות שהשתמשו ב־`xx` כדוגמה ל"שפה לא נתמכת" (ב־`fr` אלה עברו ל־`de`/`it`) —
  החלף לשפה שעדיין לא נתמכת. הוסף בלוקי `xx` ל־`detect.test.ts`, `storable.test.ts`,
  `fill.test.ts`, `surfaces.test.ts`, `cacheTranslations.test.ts`, `backfill.test.ts`
  (מספר השפות), `agentLanguage.test.ts`, ואת טביעת האצבע ב־`declaration/version.test.ts`.
- `extensions/chrome-timer/_locales/xx/messages.json`: התוסף לכרום מדבר בכל שפות האתר.

## 6. בדיקות — כולן חייבות לעבור

```powershell
npm run check:locales
```
```powershell
npm run check:i18n
```
```powershell
npm run check:script
```
```powershell
npm run check:dir
```
```powershell
npm run check:ui-hebrew
```
```powershell
npm run check:translatable
```
```powershell
npm run check:no-veto
```
```powershell
npm run check
```
```powershell
npm test
```

`npm run check` ו־`npm test` יש בהם כשלים קיימים — השווה מול `main` לפני השינוי;
"אין כשל חדש" הוא הרף.

**בדיקת חוסרים אחרונה:** הרץ שוב את ה־grep מסעיף 0.2 עם `fr` ואז עם `xx` — כל קובץ
שמופיע ברשימה הראשונה ולא בשנייה הוא מקום שנשכח.

## 7. בדיקת עשן בדפדפן (אחרי deploy)

- `/?lang=xx` — כותרת ותיאור מ־`xx/home.json`, `<html lang="xx-YY" dir=…>`.
- `/why?lang=xx` — ב־view-source: `hreflang="xx"` ו־canonical עצמי.
- `/sitemap.xml` — `hreflang="xx"` בכל `<url>` של דף סטטי.
- `npm run check:titles` — אין שורה של `xx` (כותרת עברית או של דף הבית).
- `/lev`, `/moach/<id>`, `/hub` — אין מחרוזות ריקות (= namespace לא נטען).
- `/me/settings` — בחירת השפה ושמירה; אחרי רענון הדף נשאר ב־`xx`, השם והביו נשמרו.
- מייל לנמען שהשפה שלו `xx`; תצוגה מקדימה של קישור לרקמה (כרטיס OG).
- כתב לא לטיני: גופן נכון בדף ובכרטיס.

## 8. אחרי ההשקה — מ"מושקת" ל"מושקעת"

שפה שעוברת את כל הנ"ל **מוצגת**. כדי שהיא **תימצא**: מחקר מילות מפתח, כותרות
ותיאורים לכל דף ציבורי, Search Console, וערוצים מקומיים —
[PLAN_MULTILINGUAL_SEO](./inprogress/PLAN_MULTILINGUAL_SEO.md) §S2–S4.
