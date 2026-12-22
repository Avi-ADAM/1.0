# צרפתית (fr) — השפה השביעית של האתר

> **מצב לפי בדיקה מול הקוד והפרודקשן, 2026-12-22:** בנוי ונפרס: דפי `?lang=fr` מוגשים בפרודקשן. נשארה בדיקה ידנית אחת (סעיף 5), והיא רשומה ב-[SMOKE_CHECKS](../inprogress/SMOKE_CHECKS.md).

<!-- -->

> מצב: `inprogress/` — **בנוי (2026-12-09), ממתין ל־deploy.** צרפתית (`fr`,
> `fr-FR`) מוצגת בכל האתר: 93 namespaces מתורגמים, כיוון LTR, מיילים והתראות
> בשפת הנמען, כרטיסי שיתוף, סוכני mastra ו־MCP. ה־backend (1.0b) הוסיף `fr`
> ל־`srcLang`/`tgtLang` של `text-translation` (סעיף 4). `User.lang` כבר החזיק
> `fr`. נשאר: deploy של 1.0b ושל האתר **יחד**, ובדיקת עשן (סעיף 5).
>
> המסלול זהה לזה של סינית — `docs/done/PLAN_ZH_LOCALE.md` הוא המפה המלאה
> של כל המקומות שבהם שפה נכנסת. כאן רשום רק מה שונה.

---

## 1. הצנרת

כל מקום שבו `zh` נוסף (טבלת סעיף 1 ב־PLAN_ZH_LOCALE) קיבל גם `fr`:
`LOCALES` ב־`routes.js`, `lang.json` (`Français`), `SUPPORTED_LANGS` ב־`siteLang.js`,
`fr` → `fr-FR` ב־`hooks.server.js` + `homeMeta.fr` מ־`fr/home.json`, `inLanguage`
ב־`app.html`, `fr-FR` ב־`money/format.ts` ובפורמט התאריכים של הטיימרים,
`LangSwitch`/`pickLang`/`editBasic`/`growpage`/`newfront`, `hreflang="fr"`
ב־sitemap. `dir.js` לא השתנה — `fr` הוא LTR. אין צורך בגופן נוסף: הגופן הלטיני
של האתר מכסה את האותיות המוטעמות.

**מפות בשפת הנמען** — מיילים (`server/**/mail.ts`, `components/mail/*`),
`notices/translate.ts`, `telegram/botTexts.js`, `og/labels.ts`,
`AGENT_LANGS` (`mastra/lib/agentLanguage.ts`), `mcp/lang.ts`, action configs
שמחזירים טקסט לנמען (`LanguageStrings` קיבל `fr?`), ו־`translation/glossary.ts`.

## 2. הטקסטים

כל 93 ה־namespaces ב־`src/lib/translations/fr/`, מאנגלית, עם מפתחות זהים
(`npm run check:i18n` עובר על 93 × 7).

- **רקמה = `rikma` / `rikmas`**, שם עצם נקבי (`la rikma`, `une rikma`). `tissu`
  ו־`tissage` אינם שם הקבוצה; נוסף לטבלה ב־`CLAUDE.md`.
- פנייה ב־`vous`; גרש טיפוגרפי `’`; מירכאות `« »`; רווח לפני `: ? ! %`.
- מונחים: deal = `accord`, wish = `souhait`, concierge = `conciergerie`, lead =
  `prospect`/`demande`, demand pool = `groupe de demande`, shift = `créneau`,
  timer = `minuteur`, counter-proposal = `contre-proposition`, split = `partage`,
  partner = `associé`, site share = `part du site`, stipend = `allocation (de
  subsistance)`, Lev = `Lev` (בתפריט: `Cœur`).
- **אין "לא"**: הצעת־נגד היא `contre-proposition` / `une autre version`.
- ריבוי ב־`{{count; 1:…; default:…;}}` כמו באנגלית. מצייני מיקום ישנים בסוגר
  יחיד (`{restime}`) נשמרו, כי הקוד מחליף אותם ב־`.replace`.
- `home.json`: `currencyCode: "EUR"`, `pageUrl: …/?lang=fr`.

## 3. זיהוי שפה — `translation/detect.ts`

צרפתית כתובה בכתב לטיני, כמו אנגלית וספרדית, ולכן אין כתב מכריע. נוספו מילות
עצירה צרפתיות ומפת `DISTINCT` (מילים שמופיעות רק בצרפתית), ותיקו בין שתי שפות
לטיניות מחזיר `null` במקום ניחוש. נבדק ב־`detect.test.ts`.

## 4. מה ש־Strapi יכול לשמור — `src/lib/translation/storable.ts`

| enum | ערכים (מ־2026-12-09) |
| --- | --- |
| `Enum_Texttranslation_Srclang` / `Tgtlang` | he, en, ar, ru, es, **fr**, zh |
| `Enum_Userspermissionsuser_Lang` | ar, en, es, fr, he, ru, zh (ללא שינוי) |

- 1.0b: `fr` נוסף ל־`srcLang`/`tgtLang` ב־
  `src/api/text-translation/content-types/text-translation/schema.json`.
- `src/generated/graphql.ts` עודכן ביד (`Fr = 'fr'` בשני ה־enums) כדי להתאים
  לסכמה; `npm run types:update` אחרי ה־deploy של 1.0b ייצר את אותו הדבר.
- `'fr'` ב־`CACHE_LOCALES` ו־`PROFILE_LANGS`. בדיקות שהשתמשו ב־`fr` כדוגמה
  ל"שפה לא נתמכת" עברו ל־`de`/`it`.

**סדר הפריסה:** 1.0b לפני האתר, או יחד. אתר עם `fr` ב־`CACHE_LOCALES` מול Strapi
בלי ה־enum ידחה כל שורת מטמון צרפתית. **עלות:** ה־backfill קונה עכשיו שבע שפות
לכל מחרוזת, וכל מחרוזת שכבר במטמון חסרה `fr` — הריצות הראשונות ימלאו את החסר על
חשבון המכסה היומית.

## 5. בדיקות

- `check:i18n`, `check:dir`, `check:script`, `check:ui-hebrew`,
  `check:translatable`, `check:no-veto` — עוברים.
- `npm run check` — בקבצים שנגעו בהם אותן שגיאות קיימות כמו בבסיס, אף אחת חדשה.
- `npm test` — אין כשל חדש מול הבסיס (הכשלים הקיימים: `proposeObjectArchive`,
  `TaskApprovalButton`, `levDataExtractors`, `chatMemory` ועוד — כולם נכשלים גם
  ב־HEAD הקודם).

**לא נבדק בדפדפן.** בדיקת עשן אחרי deploy: `?lang=fr` בדף הבית, `/lev`,
`/moach`, `/me/settings` (בחירת Français ושמירה — הדף נשאר בצרפתית), מייל
לנמען צרפתי, ותצוגה מקדימה של קישור לרקמה.
