# סינית (zh) — השפה השישית של האתר

> **מצב לפי בדיקה מול הקוד והפרודקשן, 2026-12-22:** בנוי ונפרס: דפי `?lang=zh` מוגשים בפרודקשן. נשארה בדיקה ידנית אחת, והיא רשומה ב-[SMOKE_CHECKS](../inprogress/SMOKE_CHECKS.md).

<!-- -->

> מצב: `inprogress/` — **בנוי (2026-12-07), ממתין ל־deploy.** סינית מפושטת
> (`zh`, `zh-CN`) מוצגת בכל האתר: 93 namespaces מתורגמים, כיוון LTR, גופנים,
> מיילים והתראות בשפת הנמען, כרטיסי שיתוף. ה־backend (1.0b) הוסיף `zh` לשני
> שדות ה־enum (סעיף 4), `types:update` רץ, ו־`zh` נכנס ל־`storable.ts` — מטמון
> UGC, backfill ושמירת `User.lang` פתוחים לסינית. נשאר: deploy של 1.0b ושל
> האתר **יחד**, ובדיקת עשן (סעיף 5).

---

## 1. הצנרת — איפה נוספה `zh`

| מקום | מה |
| --- | --- |
| `src/lib/translations/routes.js` | `LOCALES` — המקור לטבלת ה־loader (`index.js` נגזר ממנו). כל namespace נטען ל־zh באותו שער route כמו לשאר. |
| `src/lib/translations/lang.json` | שם השפה (`中文`). |
| `src/lib/server/siteLang.js` | `SUPPORTED_LANGS`: `?lang=zh`, עוגייה, `Accept-Language: zh-*`. |
| `src/hooks.server.js` | `zh` → `zh-CN` ב־`<html lang>`, `homeMeta.zh` (כותרת ותיאור לדף הבית מ־`zh/home.json`). |
| `src/lib/translations/dir.js` | **לא השתנה** — כל מה שאינו `he`/`ar` הוא LTR, ולכן `zh` כבר נכון. |
| `src/app.html` | `inLanguage` ב־JSON-LD. |
| `src/app.postcss` | `html:lang(zh) body` — Heebo קודם (ספרות ולטינית נשארות בגופן האתר), אחריו PingFang SC / Hiragino Sans GB / Microsoft YaHei / Noto Sans SC. בלי זה הדפדפן בוחר פנים מקריות, לפעמים יפניות. |
| `src/lib/money/format.ts` | `zh-CN` ל־`Intl.NumberFormat`. |
| `LangSwitch.svelte`, `pickLang.js`, `editBasic.svelte` | הכפתור `中` ובחירת שפה מועדפת. |
| `src/routes/sitemap.xml` | `hreflang="zh"`. |

**מפות בשפת הנמען** (מה ש־`$t()` לא יכול לבטא, כי הטקסט בשפה של מי שמקבל
אותו): מיילים ב־`src/lib/server/**/mail.ts` ו־`src/lib/components/mail/*`,
התראות (`notices/translate.ts`), בוט הטלגרם (`telegram/botTexts.js`), סוכני
mastra (`AGENT_LANGS` ב־`mastra/lib/agentLanguage.ts` — סוכן עונה בסינית לקורא
סיני), ה־MCP (`mcp/lang.ts`) ו־action configs שמחזירים טקסט לנמען.

## 2. הטקסטים

כל 93 ה־namespaces ב־`src/lib/translations/zh/`, מאנגלית, עם מפתחות זהים
(`npm run check:i18n` עובר על 93 × 6).

- **רקמה = `里克玛`**, ביחיד וברבים (סינית לא מסמנת מספר: `这个里克玛`,
  `三个里克玛`). `组织` / `编织` הוצאו כשם הקבוצה; `组织` נשאר כש"ארגון" (`组织 / 公司`)
  ובהסבר המטפורה (`灵感来自活体中有生命的组织`). נוסף ל־`CLAUDE.md`.
- **לב = `心` / `心页`**; פנייה מנומסת `您`; פיסוק ברוחב מלא (`，。：？！“”`).
- **אין "לא"**: הצעת־נגד היא `反提议` / `另一个版本`, לא דחייה. סירוב של רקמה
  למי שמבחוץ (בקשת מוצר, הצעה למשאלה) — `婉拒`, כמו בשפות האחרות.
- מצייני מיקום `{{name}}` נשמרו כמות שהם; אין ריבוי (`_one`/`_other`) בסינית,
  כך שגרסאות ה־eq של המחרוזות קורסות לאחת.
- שמות לדוגמה הוחלפו בשמות סיניים (מחשבון השותפים: 林晓, 王杰, 陈然, 赵雅;
  מטבע CNY), שמות של דמויות קיימות תועתקו (诺阿·本-大卫).

## 3. מה שמבין סינית בלי שתורגם

- **זיהוי כתב** (`translation/detect.ts`): Han הוא כתב מכריע → `zh`, כמו עברית,
  ערבית וקירילית.
- **כתב מעורב** (`translation/mixedScript.js`, `npm run check:script`): Han נגד
  כל אלפבית אחר הוא תקלה, אבל Han צמוד ללטינית (`通过WhatsApp联系`, `T恤`) הוא
  כתיבה רגילה.
- **שם תצוגה** (`translation/displayName.ts`): אין שדה שם בכתב Han בסכמת המשתמש,
  אז קורא סיני רואה `username` שכבר כתוב ב־Han כפי שהוא, אחרת תעתיק המנוע,
  אחרת `username`.
- **מילון המנוע** (`translation/glossary.ts`): מונחי הפלטפורמה גם ל־zh.
- **כרטיסי שיתוף** (`server/og/cjkFonts.ts`): גופן CJK שוקל ~10MB למשקל, ולכן
  לא נארז. satori מבקש כתב חסר דרך `loadAdditionalAsset`, ו־`loadCjkGlyphs`
  מביא מ־Google Fonts תת־קבוצה של Noto Sans SC עם בדיוק התווים של הקטע (400
  ו־700), בזיכרון לפי קבוצת התווים. כשל או תשובה ריקה → `[]` והכרטיס נרנדר כמו
  קודם, בלי הקטע הסיני; הניסיון חוזר בכרטיס הבא.

## 4. מה ש־Strapi יכול לשמור — `src/lib/translation/storable.ts`

enum ב־GraphQL דוחה ערך לא מוכר **לבקשה כולה**, לא לשדה אחד. שניים מחזיקים שפה:

| enum | ערכים (מ־2026-12-07) | מה היה נשבר בלי `zh` |
| --- | --- | --- |
| `Enum_Texttranslation_Srclang` / `Tgtlang` (מטמון UGC) | he, en, ar, ru, es, zh | כל שורה סינית נדחית, וה־backfill קונה אותה מחדש כל יום, על חשבון המכסה. |
| `Enum_Userspermissionsuser_Lang` (`User.lang`) | ar, en, es, fr, he, ru, zh | שמירת פרופיל עם `lang: zh` נדחית כולה — גם השם והביו. |

`storable.ts` מחזיק את מה שאפשר לשמור, בנפרד ממה שמוצג:

- `CACHE_LOCALES` / `isCacheLocale` — כל נתיבי המטמון (`surfaces`, `store`,
  `fill`, `backfill`, `demand`, `cacheTranslations`, `/api/translate/warm`, ה־cron,
  `vocab`). משטח של קורא ששפתו לא ברשימה נקרא כ־`OFF` — בלי שאילתה, בלי
  חימום, בלי רישום ביקוש — בדיוק כמו כשהפיצ'ר כבוי. כך עבדה `zh` עד שה־enum
  קיבל אותה.
- `PROFILE_LANGS` — `updateUserBasic` שומר `lang` רק מתוכם.
- `profileLangFor(saved, shown)` — מכשיר שמציג שפה שהפרופיל לא יכול להחזיק בחר
  בה כאן, אחרי כל מה שהפרופיל אומר. עם `zh` ברשימה הוא מחזיר את הערך השמור כרגיל.

`storable.test.ts` משווה את הרשימות ל־enums שב־`src/generated/graphql.ts`.

### ההמשך ב־backend — ✅ 2026-12-07

1. ✅ `zh` נוסף ל־`srcLang` ול־`tgtLang` של `text-translation`, ול־`lang` של
   `User` (1.0b).
2. ✅ `npm run types:update` — שלושת ה־enums ב־`graphql.ts` כוללים `Zh`.
3. ✅ `'zh'` ב־`CACHE_LOCALES` ו־`PROFILE_LANGS`; הבדיקות שקיבעו "zh חסום"
   (`fill`, `surfaces`, `cacheTranslations`, `storable`) הפכו לבדיקות ש־zh עובר,
   ו־`backfill.test` סופר שש שפות.

**סדר הפריסה:** 1.0b לפני האתר, או יחד. אתר עם `zh` ב־`storable.ts` מול Strapi
בלי ה־enum ידחה כל שמירת פרופיל של קורא סיני ואת כל שורות המטמון הסיניות.
**עלות:** ה־backfill קונה עכשיו שש שפות לכל מחרוזת, וכל מחרוזת שכבר במטמון
חסרה `zh` — הריצות הראשונות ימלאו את החסר על חשבון המכסה היומית.

## 5. בדיקות

- `npm run check:i18n`, `check:dir`, `check:script`, `check:ui-hebrew`,
  `check:translatable`, `check:no-veto`, `check:proxy` — עוברים.
- `npm run check` — אותן 1219 שגיאות קיימות, אף אחת חדשה.
- `npm test` — אין כשל חדש מול הבסיס; שני כשלים קיימים (`og/cards`,
  `api/og/[kind]/[file]`) עברו.
- חדשים: `og/cjkFonts.test.ts`, `translation/storable.test.ts`, ובלוקים ל־zh
  ב־`fill.test.ts`, `surfaces.test.ts`, `cacheTranslations.test.ts`,
  `detect.test.ts`, `mixedScript.test.ts`, `agentLanguage.test.ts`.

**לא נבדק בדפדפן.** בדיקת עשן אחרי deploy: `?lang=zh` בדף הבית, `/lev`,
`/moach`, `/me/settings` (בחירת 中文 ושמירה — הדף נשאר בסינית, השם והביו
נשמרים), ותצוגה מקדימה של קישור לרקמה עם שם סיני.
