# אתר בהרבה שפות — תכנית: תשתית, SEO, גילוי אורגני וסדר השפות

> מצב: `inprogress/` — **L0 ו־S0 בנויים, לא נפרסו (2026-12-11).** סעיף 7 מפרט מה נבנה.
> S1–S4 עדיין תכנון.
> המדריך המעשי להוספת שפה בודדת הוא [`docs/HOWTO_ADD_LOCALE.md`](../HOWTO_ADD_LOCALE.md);
> המסמך הזה אומר **למה**, **באיזה סדר**, ו**מה צריך לתקן קודם** כדי ששפה שמתווספת
> גם תימצא בחיפוש, ולא רק תוצג למי שכבר הגיע.
>
> רקע: [PLAN_ZH_LOCALE](../done/PLAN_ZH_LOCALE.md), [PLAN_FR_LOCALE](../done/PLAN_FR_LOCALE.md),
> [PLAN_UGC_TRANSLATION](../inprogress/PLAN_UGC_TRANSLATION.md), [PLAN_EN_READINESS](../done/PLAN_EN_READINESS.md),
> [PLAN_MARKETING_GLOBAL](../tbd/PLAN_MARKETING_GLOBAL.md) §6.1.

---

## 0. השורה התחתונה

1. **הוספת שפה היום עולה ~90 קבצים.** `fr` נוגעת ב־~90 קבצים שאינם JSON של
   תרגום — רשימות שפות שכתובות ביד בעשרות מקומות. לפני השפה השמינית: **רישום
   שפות אחד** (L0), כך ששפה חדשה = שורה ברישום + תיקיית JSON + מפות בשפת הנמען,
   והקומפיילר/בדיקה מצביעים על כל מה שחסר.
2. **ל־SEO הרב־לשוני של היום יש חור מבני.** הגרסה הצרפתית של דף קיימת רק בכתובת
   `?lang=fr`, אבל **שום קישור פנימי לא נושא את `?lang=`**. זוחל שנכנס ל־`/why?lang=fr`
   ולוחץ על קישור מגיע ל־`/project` — בלי פרמטר, בלי עוגייה, בלי `Accept-Language`
   ⇒ עברית. כלומר הגרסאות הלא־עבריות נגלות רק דרך ה־sitemap וה־hreflang, וכל ה"link
   equity" הפנימי זורם לעברית. (בנוסף `?lang=` לא נשמר בעוגייה — רק הנתיבים הישנים
   `/fr` עושים זאת.) **S0–S1 פותרים את זה לפני שמוסיפים שפה.**
3. **סדר השפות המומלץ:** `pt` (ברזילאית) → `de` → `uk` → `it` → `tr` → `id` → `ja` →
   `hi`/`ko` לפי נתונים. נימוק בסעיף 4.

---

## 1. מה קיים היום (2026-12-11)

| שכבה | מצב |
| --- | --- |
| שפות | `he en ar ru es fr zh` — 93 namespaces לכל אחת. `he`/`ar` RTL, השאר LTR (`dir.js`). |
| בחירת שפה (`siteLang.js`) | `?lang=` → נתיב ישן `/fr` (301 ל־`/?lang=fr`) → עוגיית `lang` → `Accept-Language` → `he`. |
| canonical (`hooks.server.js`) | נבנה מה־URL **שנתבקש**: `/x` ⇒ canonical עברי, `/x?lang=fr` ⇒ עצמו. נכון. |
| hreflang | לכל נתיב: 7 שפות + `x-default` = הכתובת העירומה (עברית). נכון בצורה. |
| sitemap | דפים סטטיים + אובייקטים חיים (משאלות, מאגדים, משימות, משאבים, מוצרים), כולם עם 7 alternates. |
| מטא לדף | `<svelte:head>` עם `$t()` ב־~138 דפים; השאר יורשים את כותרת/תיאור דף הבית מ־`transformPageChunk`. |
| JSON-LD | ב־`app.html`, `inLanguage` = מערך של כל השפות (לא שפת הדף). |
| `og:locale` | **אין.** |
| תוכן משתמשים (T3) | מטמון תרגום, כבוי כברירת מחדל; כשהוא דולק — `?lang=fr` של `/wish/12` מציג תרגום אם נקנה. |
| `llms.txt` | אנגלית + שורה עברית. |

## 2. בעיות SEO שצריך לסגור (לפי חומרה)

| # | בעיה | השפעה |
| --- | --- | --- |
| P1 | קישורים פנימיים מאבדים את `?lang=` | הגרסאות המתורגמות יתומות מבחינת קישורים פנימיים; זוחל שעוקב אחר קישורים מקבל עברית. גם משתמש שהגיע מגוגל ל־`?lang=fr` בלי עוגייה ו־`Accept-Language` עברי "נופל" לעברית בלחיצה הראשונה. |
| P2 | hreflang ל־UGC שלא תורגם | `/wish/12?lang=fr` שמוצג בעברית (כי אף אחד לא קנה את התרגום) הוא שכפול של הדף העברי שמוצהר כצרפתי. גוגל מתעלם מ־hreflang סותר, ובקנה מידה זה "thin/duplicate". |
| P3 | הכתובת העירומה מסתגלת לפי עוגייה/כותרת | אותה כתובת מחזירה שפות שונות לאנשים שונים בלי `Vary`. גוגל ממליץ לא לעשות זאת (locale-adaptive); CDN/מטמון עלול להגיש שפה לא נכונה. |
| P4 | `x-default` = עברית | דובר גרמנית (שפה שאין לנו) מופנה לגרסה העברית. לקהל גלובלי אנגלית היא ברירת המחדל הנכונה. |
| P5 | דפים בלי כותרת משלהם | יורשים את כותרת דף הבית ⇒ כותרות כפולות בכל שפה. |
| P6 | `inLanguage` כמערך, אין `og:locale` | אות חלש; כרטיסי שיתוף לא יודעים את שפתם. |
| P7 | "רקמה" היא מילה שאף אחד לא מחפש | בכל שפה צריך את מונחי החיפוש המקומיים (שותפות, קואופרטיב, קולקטיב פרילנסרים, קנייה קבוצתית) בכותרות וב־H1 — לא רק את התעתיק. |

## 3. התכנית — שלבים

### L0 — רישום שפות אחד (תנאי לשפה השמינית)

קובץ אחד, `src/lib/i18n/locales.js` (JS טהור, נטען גם מסקריפטים של node):

```js
export const LOCALES = [
  { code: 'he', bcp47: 'he-IL', dir: 'rtl', native: 'עברית', button: 'ע',  currency: 'ILS', storable: { cache: true, profile: true } },
  { code: 'fr', bcp47: 'fr-FR', dir: 'ltr', native: 'Français', button: 'FR', currency: 'EUR', storable: { cache: true, profile: true } },
  // …
];
export const CODES = LOCALES.map((l) => l.code);
```

- **נגזרים ממנו:** `routes.js#LOCALES`, `siteLang.js#SUPPORTED_LANGS`, `shareMeta.js#LANGS`,
  `sitemap.xml#LOCALES`, `dir.js#RTL_LOCALES`, `lang.json`, מפת `bcp47` ב־`hooks.server.js` ו־
  `money/format.ts`, `homeMeta` (טעינה דינמית לפי `CODES`), `inLanguage` ב־`app.html`
  (placeholder), רשימת הכפתורים ב־`LangSwitch`.
- **`storable.ts`** נשאר רשימה נפרדת בכוונה (הוא משקף enums של Strapi, ו־`storable.test.ts`
  משווה ל־`graphql.ts`) — אבל נגזר כ־`CODES.filter(c => byCode[c].storable.cache)`.
- **טיפוס:** `type Locale = typeof CODES[number]` (JSDoc/TS) מחליף את ה־union הכתוב ביד ב־
  `app.d.ts`, `translation/types.ts`, `LangSwitch`, `stores/lang.js`, `registerHref.js`.
- **מפות בשפת הנמען** (מיילים, `notices/translate.ts`, `og/labels.ts`, `botTexts.js`,
  `agentLanguage.ts`, `mcp/lang.ts`, action configs): מוקלדות `Record<Locale, …>` ⇒
  `npm run check` נכשל על כל מפה שחסרה בה השפה החדשה. איפה שזה JS בלי טיפוס —
  `satisfies`/JSDoc `@type {Record<Locale,string>}`.
- **`npm run check:locales`** (סקריפט חדש): (א) כל JSON namespace קיים לכל קוד, עם אותם
  מפתחות; (ב) grep ל־`['he', 'en'` ול־`'he' | 'en'` מחוץ ל־`locales.js` נכשל (רשימה כתובה
  ביד = חוב); (ג) כל קוד מופיע בטבלת המונחים "rikma" ב־`CLAUDE.md`.

**הגדרת "גמור":** הוספת `xx` ריקה לרישום + תיקיית JSON מועתקת מ־`en` ⇒ `check` ו־`check:locales`
מצביעים בדיוק על המפות שחסר בהן `xx`, ולא על שום דבר אחר.

### S0 — תיקונים מהירים ב־`?lang=` (ימים, לפני כל שפה חדשה)

1. **`?lang=` נשמר בעוגייה** (כמו `pickLang`) — משתמש שהגיע מגוגל נשאר בשפתו.
2. **קישורים פנימיים נושאים את השפה כשהיא לא עברית:** עוזר `localHref(path)` ב־
   `$lib/i18n/href.js` + שימוש בו ב־header/footer/כרטיסי גילוי/ה־sitemap הפנימי. בשלב
   ביניים: `handle` בצד הלקוח (`afterNavigate`) לא מספיק לזוחל — הקישור צריך להיות ב־HTML.
3. **hreflang מותנה לדפי UGC** (P2): ב־loader של דף ישות ציבורית, שפה X נכנסת ל־alternates
   (וב־sitemap) רק אם `isRealTranslation` לשדות הכותרת/תיאור שלה, או אם המקור כבר ב־X.
   אחרת — `noindex` ל־`?lang=X` של הישות הזו (הכתובת עדיין עובדת לאנשים).
4. **`og:locale` + `og:locale:alternate`**, ו־`inLanguage` = שפת הדף.
5. **`Vary: Cookie, Accept-Language`** על HTML שהשפה שלו לא נקבעה מה־URL.
6. **אודיט כותרות** (P5): סקריפט שמרנדר כל נתיב ב־sitemap בכל שפה ומדווח כותרות כפולות
   או זהות לכותרת דף הבית.

### S1 — מעבר לנתיבי שפה: `/fr/why` במקום `/why?lang=fr`

למה זה שווה את המאמץ: נתיב הוא האות הכי חזק וברור לגוגל ולמנועי AI; Search Console
מאפשר property נפרד לכל `/fr/` (מדידה לפי שפה); קישורים שאנשים משתפים נושאים את השפה
באופן טבעי; ו־`routes.js#at()` כבר מתאים `/fr/foo` — ההכנה קיימת.

- **ניתוב:** `reroute` ב־`src/hooks.js` מסיר את קידומת השפה ⇒ אותם קבצי route בדיוק.
  `getLanguage` קורא את הקידומת ראשונה. `<a href>` דרך `localHref` (מ־S0) שעכשיו מחזיר
  `/fr/…`. `goto`/`redirect` עוברים דרך אותו עוזר (lint: `check:hrefs` על `href="/` ו־
  `goto('/` בדפים ציבוריים).
- **עברית נשארת בכתובת העירומה** (שוק הבית, כל הקישורים הקיימים). אנגלית ב־`/en/`.
- **301** מ־`?lang=xx` ל־`/xx/…` (שומר את שאר הפרמטרים).
- **`x-default` → `/en/…`** (P4) — **החלטה לבעלים:** האם מבקר בשפה שאין לנו רואה אנגלית
  או עברית.
- **הכתובת העירומה מפסיקה להסתגל** (P3): `/` תמיד עברית; מבקר עם `Accept-Language` אחר
  מקבל **פס הצעה** ("Read this in English?") ולא החלפה שקטה. עוגייה שנבחרה ביד כן מפנה
  (302, לא 301) — זו בחירה של המשתמש, לא ניחוש.
- **מחוץ להיקף:** הדפים מאחורי התחברות (`/lev`, `/moach`, `/me`, `/hub`) נשארים בלי
  קידומת — שם השפה היא העדפת משתמש, לא אות SEO. רק המשטח הציבורי מקבל קידומות.
- **סיכון:** שבירת קישורים בתוך האתר. מתחילים בדף הבית + 10 הדפים המסבירים, ואז
  דפי הגילוי והישויות.

### S2 — תוכן שנמצא, לא רק מתורגם

תרגום ≠ לוקליזציה ל־SEO. לכל שפה:

1. **מחקר מילות מפתח קצר לפני התרגום** (`docs/marketing/seo/<xx>.md`): 15–30 ביטויים
  שאנשים מחפשים בשפה הזו — "שותפות עסקית", "קואופרטיב עובדים", "קנייה קבוצתית",
  "פרילנסר מחפש שותפים", "הזמנה בהתאמה אישית" — עם הנוסח המקומי (pt: `cooperativa`,
  `sociedade`, `compra coletiva`; de: `Genossenschaft`, `Gemeinschaftskauf`).
2. **namespace `seo`** לכל שפה: כותרת ותיאור לכל דף ציבורי, כתובים **לחיפוש** (הביטוי
  המקומי + "rikma" כמותג), לא תרגום של הכותרת העברית. מוחלף ב־`<svelte:head>` דרך
  רכיב `<PageMeta ns="seo" key="why">` אחד.
3. **"rikma" + הסבר במונח מקומי** ב־H1 / פסקה ראשונה של הדפים המסבירים: התעתיק הוא
   המותג (כלל המונחים ב־CLAUDE.md לא משתנה), והמונח המקומי הוא מה שמחפשים.
4. **SEO פרוגרמטי מדפי הביקוש** (PLAN_MARKETING_GLOBAL §6.1): דף עיר/קטגוריה לכל שפה
   רק כשיש בו לפחות N אובייקטים חיים — לא דפים ריקים בקנה מידה.
5. **סכמה:** `Organization`, `FAQPage` (`/faq`), `Offer`/`Event` לאובייקטים חיים —
   עם `inLanguage` של הדף.
6. **מנועי AI (GEO):** `llms.txt` לכל שפה (`/fr/llms.txt`) עם ההגדרה, המילון והמונח
   המקומי; עמוד `/about` ו־`/faq` שעונים בפסקה אחת על "מה זה 1lev1" — זה מה שמצוטט.

### S3 — גילוי אורגני מחוץ לאתר, לכל שפה

| ערוץ | מה |
| --- | --- |
| קונסולות | Google Search Console (property לכל `/xx/`), Bing Webmaster (גם מזין ChatGPT/Copilot), Yandex Webmaster ל־`ru`, Naver ל־`ko` כשתתווסף. Baidu כמעט לא מאנדקס אתרים זרים בלי ICP — `zh` מכוון לתפוצה (טייוואן/סינגפור/מלזיה) ול־Bing. |
| קהילות | אגודות קואופרטיבים וארגוני פרילנסרים בכל שוק (OCB בברזיל, DGRV בגרמניה, Legacoop באיטליה), פורומים ו־subreddits מקומיים — דף אחד שמסביר ב־שפה שלהם + הזמנה לרקמת הדגמה. |
| ספריות | ספריות MCP/סוכנים (שפה־ניטרליות, כבר ב־PLAN_MARKETING_GLOBAL), ספריות SaaS מקומיות. |
| שיתופים | כרטיסי OG בשפת הדף (קיים) + קישור שיתוף שנושא `/xx/` (S1) — כל שיתוף של משתמש צרפתי הוא backlink לגרסה הצרפתית. |
| וידאו | קו Remotion: אותה סצנה עם קריינות ו־captions לכל שפה — YouTube הוא מנוע החיפוש השני בכל שוק. |

### S4 — מדידה וכלל "שפה חיה"

- **מדדים לכל שפה** (Search Console + pulse/Axiom לפי `locale`): דפים מאונדקסים,
  impressions, clicks, הרשמות, משאלות שנפתחו.
- **שפה "מושקת"** = עוברת את כל הבדיקות ב־HOWTO. **שפה "מושקעת"** = קיבלה מחקר מילות
  מפתח, namespace `seo`, backfill ל־UGC וערוצי S3. מעבר משלב לשלב רק כשיש אות
  (impressions עולים 8 שבועות ברצף, או הרשמה ראשונה מהשוק).
- **עלות backfill:** כל שפה מוסיפה עמודה לכל מחרוזת UGC. `TRANSLATE_SURFACES` צריך
  לאפשר מדיניות **לפי שפה** (שפה מושקת בלי UGC מתורגם = `noindex` לגרסאות ה־UGC שלה, S0.3).

## 4. סדר השפות — המלצה

**קריטריונים** (משקל יורד): (1) התאמה לקהל — תרבות קואופרטיבים/פרילנס/קנייה קבוצתית,
(2) הזדמנות SEO — הרבה מחפשים, מעט תוכן מתחרה בשפה, (3) עלות — כתב, גופנים, כיוון,
ריבוי, איכות תרגום LLM, (4) רלוונטיות ישראלית — קהילות דוברים בארץ, (5) תשלומים ומטבע.

| סדר | שפה | למה | עלות |
| --- | --- | --- | --- |
| 1 | **`pt` (ברזילאית, `pt-BR`)** | ~260M דוברים, מסורת `cooperativismo` חזקה (OCB, ~5,000 קואופרטיבים), שוק פרילנס ענק, תוכן מועט בנושא בפורטוגזית ⇒ הזדמנות SEO הגבוהה ביותר לעלות. | נמוכה — לטינית, LTR, ריבוי כמו `es`. |
| 2 | **`de`** | DACH: כוח קנייה גבוה, `Genossenschaft` הוא מונח חי (גם בנקים, דיור, אנרגיה), שוק B2B שמשלם. | נמוכה; מילים ארוכות ⇒ בדיקת שבירת שורות בכפתורים. |
| 3 | **`uk`** | קהילה גדולה בישראל ובאירופה; קוראים רבים מעדיפים אוקראינית על פני רוסית. קירילית כבר נתמכת (`detect`, `mixedScript`). | נמוכה; **זיהוי `uk` מול `ru`** ב־`detect.ts` דורש מילות עצירה ואותיות ייחודיות (`і ї є ґ`). |
| 4 | **`it`** | Legacoop / Confcooperative — אחד ממשקי הקואופרטיבים החזקים בעולם (אמיליה־רומאניה). קהל טבעי לרעיון. | נמוכה. |
| 5 | **`tr`** | ~80M, אקוסיסטם פרילנס ו־e-commerce גדול, תחרות SEO בינונית. | נמוכה; `toLowerCase` של `I/ı` — להשתמש ב־`toLocaleLowerCase(locale)`. |
| 6 | **`id`** | ~200M, אחד משוקי הפרילנס הצומחים, `koperasi` מעוגנת בחוקה. תחרות SEO נמוכה. | נמוכה; אין ריבוי. |
| 7 | **`ja`** | כוח קנייה, תרבות `組合` (קואופרטיבים צרכניים ענקיים). | בינונית — תשתית CJK מ־`zh` (גופנים, `cjkFonts.ts`) קיימת; זיהוי `ja` מול `zh` לפי kana. **נבנה 2026-12-31, ממתין ל־deploy** ([PLAN_JA_LOCALE](./PLAN_JA_LOCALE.md)). |
| 8+ | `hi`, `ko`, `pl`, `nl`, `fa`, `am` | לפי נתוני S4. `hi`: הפרילנסרים ההודים מחפשים לרוב באנגלית — להוסיף רק אם יש אות. `fa`: RTL כבר נתמך, אבל תשלומים/סנקציות. `am`: קהילה ישראלית, כתב געז דורש גופן. | משתנה. |

**לא מומלץ עכשיו:** וריאנטים אזוריים (`pt-PT`, `es-MX`, `fr-CA`, `zh-TW`) — hreflang
יכול להצביע על אותה גרסה לכמה אזורים; וריאנט נפרד רק כשיש קהל שמתלונן.

**קצב:** שפה אחת כל 1–2 שבועות אחרי L0+S0 (עם HOWTO זה סשן אחד לצנרת + סוכנים
מקבילים לתרגום). אבל **שפה ללא S2 ו־S3 היא בעיקר נגישות, לא צמיחה** — עדיף 3 שפות
מושקעות מ־10 מושקות.

## 5. סדר עבודה מוצע

| שלב | מה | תלוי ב־ |
| --- | --- | --- |
| L0 | רישום שפות + `check:locales` | — |
| S0 | 6 התיקונים המהירים | — (מקביל ל־L0) |
| pt | השפה השמינית — המבחן של L0 + HOWTO | L0 |
| S1 | נתיבי `/xx/` לדפים הציבוריים | S0 |
| S2 | namespace `seo` + מחקר מילים ל־en, pt, es, fr | S1 |
| de, uk, it | לפי HOWTO | L0 |
| S3–S4 | ערוצים ומדידה לכל שפה מושקעת | S1 |

## 7. מה נבנה — L0 + S0 (2026-12-11, לא נפרס)

**L0 — `src/lib/i18n/locales.js`:** `CODES` (const tuple), `Locale` (typedef),
`LOCALE_INFO` (`native`, `label`, `dir`, `bcp47`, `intl`, `cache`, `profile`), ו־
`isLocale`, `RTL_CODES`, `NATIVE_NAMES`, `ogLocaleOf`. נגזרים ממנו: `routes.js#LOCALES`,
`dir.js#RTL_LOCALES`, `siteLang.js#SUPPORTED_LANGS`, `shareMeta.js#LANGS`, ה־sitemap,
`storable.ts` (`CACHE_LOCALES`/`PROFILE_LANGS` מהדגלים — `storable.test.ts` עדיין משווה
ל־enums), `money/format.ts`, `LangSwitch` (כפתורים מ־`label`), `hooks.server.js`
(`content-language`, `homeMeta` דרך `import.meta.glob`, manifest, `inLanguage`), הטיפוס
`Locale` ב־`translation/types.ts` ו־`app.d.ts`, ו־~25 רשימות בשפת הנמען (מיילים,
`MCP_LANGS`, `NOTICE_LOCALES`, `AGENT_LANGS`, `BOT_LANGS`, `OG_LANGS`, `MAIL_LOCALES`,
`z.enum` בכלי ה־MCP/mastra, …). `lang.json` נמחק — `NATIVE_NAMES` מחליף אותו.
רשימות חלקיות מכוונות (`he/en/ar` בפיצ'רים שתומכים בפחות שפות) נשארו כמות שהן.

**`npm run check:locales`:** (1) שורה שמונה את כל הקודים ביד מחוץ לרישום → כשל (אפס
היום); (2) תיקיות תרגום = קודים, אותם namespaces ואותם מפתחות כמו `en` (מפתחות
`_review` ברמה העליונה מסומנים כמטא ולא נבדקים); (3) עמודה לכל קוד בטבלת ה־rikma
ב־`CLAUDE.md`.

**S0:**

| # | מה | איפה |
| --- | --- | --- |
| S0.1 | `?lang=` נשמר בעוגיית `lang` (שנה, `SameSite=Lax`, קריאה ל־JS כמו `pickLang`); רק GET ומחוץ ל־`/api/`. גם `pickLang` עבר ל־`max-age` — היה `expires` קבוע של 2027-01-01, כלומר הבחירה של כולם הייתה פגה באותו לילה. `growpage` עובר דרך `pickLang` (כתב עוגייה בלי `path`). הפניית אתר־האחות ב־`/hascama?ref=true` מקבלת כל שפה נתמכת, לא רק `he/en/ar`. | `hooks.server.js`, `stores/pickLang.js` |
| S0.2 | בדף עם `?lang=xx` (לא עברית), כל `<a href="/…">` ב־HTML מהשרת מקבל `lang=xx` — מה שזוחל קורא. אנשים מכוסים בעוגייה. לא נוגע ב־`/api`, קבצים, קישורים חיצוניים או קישור שכבר נושא `lang=`. `localHref()` לאותו כלל בקוד שבונה כתובת ביד. | `src/lib/i18n/href.js` |
| S0.3 | דפי תוכן משתמשים (`wish`, `maagad`, `availableMission/[id]`, `availiableResorce/[id]`, `gift/[id]`, `project/[id]`, `user/[id]`, `r/[slug]/…`): **בלי טבלת hreflang**; הכתובת העירומה מאונדקסת; וריאנט `?lang=xx` מקבל `noindex, follow` אלא אם ה־loader הציג תרגום אמיתי (`markTranslated` — 4 loaders שקוראים ל־`translateSurface`). ב־sitemap האובייקטים החיים בלי alternates. **שמרני בכוונה:** משאלה שנכתבה באנגלית מקבלת `noindex` על `?lang=en` שלה; alternates מלאים לכל ישות — כשה־backfill ידע אילו שפות מולאו. | `src/lib/server/seo/ugcIndex.js` |
| S0.4 | `og:locale` + `og:locale:alternate` לכל תגובה; `inLanguage` של WebSite/SoftwareApplication נגזר מהרישום (זה בכוונה כל השפות — האתר כתוב בכולן). | `app.html`, `hooks.server.js` |
| S0.5 | `Vary: Cookie, Accept-Language` על HTML בלי `?lang=` (אותה כתובת עונה בשפות שונות). | `hooks.server.js` |
| S0.6 | `npm run check:titles [base]` — מושך כל דף סטטי מה־sitemap בכל שפה מאתר חי, ומדווח כותרת שהיא של דף הבית, כותרת עברית בשפה אחרת, וכותרות כפולות. | `scripts/check-page-titles.mjs` |

**ממצאי `check:titles` מול הפרודקשן (2026-12-11, `fr` עוד לא נפרסה):**
`/love` ו־`/wish/new` יורשים את כותרת דף הבית בכל השפות; `/guid/ai` ו־`/terms` מציגים
כותרת עברית בכל השפות; `/availableMission` באנגלית זהה לעברית. ועוד: fetch של node
שולח `Accept-Language: *`, והאתר עונה עליו באנגלית — לכן הסקריפט שולח `he`.

**נבדק:** `check:locales`, `check:i18n`, `check:script`, `check:dir`, `check:ui-hebrew`,
`check:translatable`, `check:no-veto`, `check:proxy` עוברים; `svelte-check` — אין
שגיאה בקבצים שנגעו בהם; בדיקות חדשות `i18n/locales.test.ts`, `i18n/href.test.ts`,
`server/seo/ugcIndex.test.ts`. בשרת פיתוח: `/why?lang=fr` מחזיר `set-cookie: lang=fr`,
`og:locale` `fr_FR`, קישורים פנימיים עם `?lang=fr`; `/why` מחזיר `Vary: Cookie,
Accept-Language` וקישורים בלי פרמטר; `/availableMission/304?lang=fr` — `noindex`, בלי
hreflang; ב־sitemap alternates רק ל־35 הדפים הסטטיים.

**כותרות (2026-12-12):** `/love` (`love.meta.*`) ו־`/wish/new` (`concierge.new.meta.*`)
קיבלו כותרת ותיאור משלהם ב־7 השפות. `/guid/ai` ו־`/terms` הם מסמכים באנגלית בלבד
בכוונה, ולכן לא תורגמו אלא סומנו חד־לשוניים (`SINGLE_LANGUAGE_ROUTES` ב־`ugcIndex.js`):
בלי hreflang, וריאנט `?lang=` מקבל `noindex`, וב־sitemap בלי alternates. מול שרת
הפיתוח כל הדפים עוברים כשהם נבקשים אחד־אחד. **עדכון 2026-12-30:** `/terms` תורגם לכל
השפות (`terms.json`) ויצא מ־`SINGLE_LANGUAGE_ROUTES`; יש לו hreflang ו־alternates ככל דף.

**באג שנמצא ותוקן (2026-12-12) — תרגום שדלף בין בקשות מקבילות:** `$lib/translations`
הוא מופע `sveltekit-i18n` אחד לכל הבקשות של התהליך. `locale.set()` לא מחליף אותו מיד:
הוא מתחיל טעינה, וכשהיא נגמרת הספרייה קוראת `locale.forceSet()` — בשביל מי שהתחיל
אותה. כך, בזמן שבקשה אחת חיכתה ל־`loadTranslations` שלה ב־layout load, טעינה של בקשה
אחרת הסתיימה והחליפה את השפה, והדף רונדר בשפה הזרה — גם הכותרת וגם הגוף
(`/gift` ברוסית עם כותרות בסינית), בעיקר בדפים עם namespace בשער route.

- **רינדור דף:** בשורה הראשונה של `src/routes/+layout.svelte`, בשרת בלבד,
  `locale.forceSet(data.lang)` (ו־`lang`/`langUs`). רינדור SSR סינכרוני, ולכן השפה
  נשארת לכל הדף; התרגומים של הבקשה כבר נטענו ב־load.
- **endpoints:** `translatorFor(lang)` ב־`$lib/translations` טוען את השפה ומחזיר `t` שמחזיר
  את השפה שלו למופע באותו צעד סינכרוני של החיפוש. `/api/bot` (קרא `t.get` אחרי await
  ל־Gemini) ו־`/api/chat` (לא טען שפה בכלל — ענה בשפה שבקשה אחרת השאירה) עברו אליו.
- **נבדק:** 126 ו־252 בקשות מקבילות (6 דפים × 7 שפות) מול שרת הפיתוח — 0 דליפות;
  ביקורת עם התיקון מנוטרל — 36/126 שגויות. `translatorFor.test.ts` משלב שפות כמו בקשות
  מקבילות. גם עוגיית `getLang` בשכבת השורש עברה ל־`max-age` (הייתה פגה ב־2027-01-01).
- **לא כוסה:** קוד שרת אחר שקורא `get(t)` אחרי `await` (טעינות של דפים, jobs) עדיין
  חשוף לאותו מרוץ — `translatorFor` הוא הדרך. לא אומת בפרודקשן.

**דומיין ו־canonical (2026-12-19, לא נפרס):** `https://1lev1.com` עונה 308 ל־`www`, אבל
canonical, hreflang, ה־sitemap, `robots.txt` ו־`llms.txt` הצהירו על הכתובת בלי `www`. הכול עבר
ל־`https://www.1lev1.com`, ממקור אחד (`config/website.js` → `SITE` ב־`shareMeta.js`). בנוסף,
`/why`, `/mcp`, `/download`, `/support` ו־`/privacy` החזיקו canonical כתוב ביד שהשמיט את `?lang=`
(כל שפה הוצהרה כעותק של העברית); הוסר, ו־`hooks.server.js` כותב את הנכון.
`src/lib/seo/siteOrigin.test.ts` שומר על שני הכללים.

**S0 הושלם.** הבא: S1 (נתיבי `/xx/`).

## 6. החלטות שפתוחות לבעלים

1. `x-default` — אנגלית (מומלץ) או עברית?
2. הכתובת העירומה — להפסיק הסתגלות לפי `Accept-Language` ולעבור לפס הצעה (מומלץ)?
3. UGC לא מתורגם בשפה מושקת — `noindex` (מומלץ) או לקנות תרגום לפני ההשקה?
4. האם `pt` יוצאת לפני S1, על `?lang=` (מהיר), או אחרי (נקי)?
