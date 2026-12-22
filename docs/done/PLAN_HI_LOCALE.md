# הינדי (hi) — השפה השמינית של האתר

> **מצב לפי בדיקה מול הקוד והפרודקשן, 2026-12-22:** בנוי ונפרס: דפי `?lang=hi` מוגשים בפרודקשן. נשארה בדיקה ידנית אחת, והיא רשומה ב-[SMOKE_CHECKS](../inprogress/SMOKE_CHECKS.md).

<!-- -->

> מצב: `inprogress/` — **בנוי (2026-12-18), ממתין ל־deploy.** הינדי (`hi`, `hi-IN`,
> כתב דוונאגרי, LTR) נוספה לפי [HOWTO_ADD_LOCALE](../HOWTO_ADD_LOCALE.md). המסלול זהה
> לזה של `fr` ([PLAN_FR_LOCALE](./PLAN_FR_LOCALE.md)); כאן רשום רק מה שונה.
>
> עם שמונה שפות בורר השפות הפרוס (`LangSwitch`) כבר לא נכנס בכותרת — הוא הפך
> לתפריט נפתח (סעיף 6).

---

## 0. החלטות שפה

| | |
| --- | --- |
| קוד / BCP-47 | `hi` / `hi-IN` |
| `Intl` | `hi-IN` — ספרות לטיניות (ברירת המחדל של CLDR ל־hi), קיבוץ הודי `1,00,000` |
| כיוון | `ltr` |
| מטבע ב־`home.json` | `INR` |
| כתב | דוונאגרי — גופן `Noto Sans Devanagari` (Heebo/Rubik לא מכסים) |
| פנייה | `आप` (מנומס), פעלים בצורת `कीजिए / करें` |
| פיסוק | `।` (דנדה) בסוף משפט; `?` `!` `:` צמודים; מירכאות `“ ”`; ספרות לטיניות |
| ריבוי | CLDR: `one` (0 ו־1) / `other` — תחביר `{{count; 1:…; default:…;}}` כמו באנגלית |

### "רקמה" בהינדי

- **`रिक्मा`**, שם עצם **נקבי** (`यह रिक्मा`, `रिक्मा की घड़ी`, `नई रिक्मा`, `रिक्मा बनती है`).
- ריבוי ישיר `रिक्माएँ`, ריבוי oblique `रिक्माओं` (`सभी रिक्माओं में`).
- **אסור כשם הקבוצה:** `ऊतक` (רקמה ביולוגית), `बुनाई` (אריגה), `कढ़ाई` (רקמה/תפירה),
  `जाल` / `नेटवर्क` (רשת), `समूह` / `टीम` במקום רקמה.
- gloss מותר רק כשהטקסט מסביר את המטפורה: `जीवित शरीर के ऊतक से प्रेरित`.
  `नेटवर्क` במובנו האחר (שגיאת רשת, `रिक्माओं का नेटवर्क`) — בסדר.

### מילון מונחים

| en | hi |
| --- | --- |
| deal | `सौदा` |
| wish | `इच्छा` |
| concierge | `कंसीयर्ज` |
| lead | `लीड` |
| demand pool | `माँग समूह` |
| shift | `शिफ़्ट` |
| timer | `टाइमर` |
| counter-proposal | `प्रति-प्रस्ताव` / `दूसरा संस्करण` |
| (profit) split | `(लाभ का) बँटवारा` |
| partner | `साझेदार` |
| site share | `साइट का हिस्सा` |
| stipend | `निर्वाह भत्ता` |
| Lev | `Lev` (בתפריט: `दिल`) |
| mission | `मिशन` |
| resource | `संसाधन` |
| product | `उत्पाद` |
| decision / vote | `निर्णय` / `मत` |
| approve | `स्वीकृत करें` |
| consent / consensus | `सहमति` / `आम सहमति` |
| member | `सदस्य` |
| restime | `सहमति अवधि` |

**אין "לא":** הצעת־נגד היא `प्रति-प्रस्ताव` / `दूसरा संस्करण`, לעולם לא `अस्वीकार`
על הצעה של אחר. `अस्वीकार` / `मना करें` רק על התחייבות של הדובר עצמו.

## 1. הצנרת

- `src/lib/i18n/locales.js`: `hi` ב־`CODES` ושורה ב־`LOCALE_INFO` (`हिन्दी`, תווית `हि`,
  `hi-IN`, `cache`/`profile` = `true` — ה־enums ב־1.0b מקבלים `hi` באותו סבב, סעיף 4).
- ביד: מפות התאריך של הטיימרים (`MonthlyHours`, `TimerSessions`, `TimersPanel`, `fini`,
  `fiappru`, `taskModal`, `HubHeader`), שפת הדיבור ב־`WishForm`, `mission.svelte`
  (ייבוא ישיר של `hi/mission.json`), `growpage`/`newfront`/`beinang`. `editBasic`
  נגזר עכשיו מ־`CODES`/`LOCALE_INFO` ולא כתוב ביד.
- `home.languages.hi` ו־`translated.lang.hi` נוספו בכל שמונה השפות.
- **גופן:** `html:lang(hi) body` ב־`app.postcss`, ו־`Noto Sans Devanagari` בקישור
  Google Fonts ב־`app.html` (מחולק ב־`unicode-range` — קוראים שלא בהינדי לא מורידים
  את קובצי הגופן).
- **כרטיסי שיתוף:** `og/cjkFonts.ts` טוען גם `Noto Sans Devanagari` לפי ריצת טקסט
  (satori מסמן אותה `devanagari`), באותה תבנית של הסינית; `NotoSansDeva` ב־`OG_FONT_FAMILY`.

## 2. מפות בשפת הנמען

כל המפות מהרשימה ב־HOWTO §2 קיבלו `hi` (מיילים, התראות, כרטיסי OG, בוט טלגרם,
סוכני mastra, MCP, action configs, `quorum/copy.js`, `glossary.ts`). `LanguageStrings`
קיבל `hi?`. `analyze-cv` ו־`mission/{describe,suggest}` שולחים קורא הינדי לאנגלית, כמו
ru/es/fr/zh.

## 3. הטקסטים

99 namespaces ב־`src/lib/translations/hi/`, מאנגלית, עם מפתחות זהים. דוגמאות
(שמות, סכומים, ערים) הומרו לשמות הודיים ול־₹; ציטוטים ושמות ספרים נשארו במקור.
גוף ראשון בלי מין ידוע כתוב בשתי הצורות (`करूँगा/करूँगी`). "דחייה" של הצעת אחר
תורגמה `आपत्ति` (התנגדות) ולא `अस्वीकार`; `मना करें` רק על בקשה מבחוץ שאיש לא תמך בה.

מונחים שנוספו תוך כדי: program = `कार्यक्रम`, pledge = `वचन`, funder = `निधिदाता`,
equity = `हिस्सेदारी`, threshold offer = `सीमा-आधारित प्रस्ताव`, households = `परिवार`,
moach = `रिक्मा का मस्तिष्क`, heart page = `दिल पेज`.

## 4. זיהוי שפה ו־Strapi

- `translation/detect.ts`: דוונאגרי הוא כתב מכריע → `hi` (כמו Han → `zh`). מראטהית
  ונפאלית חולקות את הכתב, אבל אינן שפות האתר; ה־`detected` של המנוע מכריע.
- `displayName.ts`: אין שדה שם משלו לדוונאגרי (כמו Han).
- `server/translation/gemini.ts`: `Hindi (Devanagari script)` ב־`LANG_NAMES`, ורשימת
  ה־`detected` נגזרת מ־`CODES` (קודם הייתה כתובה ביד ו־`fr` חסר בה).
- `vocab.svelte.ts`: `hi` בקטלוג דרך המטמון.
- **1.0b** (ענף `claude/tender-clarke-fo498v`, מ־`shabab`): `hi` נוסף ל־`User.lang`,
  ל־`text-translation.srcLang`/`tgtLang` ול־`growth-prospect.lang`.
  `src/generated/graphql.ts` עודכן ביד (`Hi = 'hi'` בארבעת ה־enums), כמו ב־`fr`.

**סדר הפריסה:** 1.0b לפני האתר, או יחד — אחרת כל שמירת פרופיל של קורא הינדי נדחית
וכל שורת מטמון `hi` נקנית מחדש. **עלות:** ה־backfill קונה עכשיו שמונה שפות לכל מחרוזת.

## 5. בורר השפות — תפריט נפתח

`components/onboard/LangSwitch.svelte`: מעל שלוש שפות הבורר הוא כפתור עם השפה
הנוכחית (שמה בשפתה) ורשימה נפתחת של כל השפות בשמן המקורי — מקלדת (חצים, Home/End,
Esc), סגירה בלחיצה בחוץ, מיקום לוגי (`inset-inline-end`). `inline` משאיר את כל השפות
גלויות ועוטף לשורות — לפאנלים שכבר נפתחים מכפתור משלהם (`LangMenu`,
`AppearanceMenu`). הקיוסק ב־`/exhibit` (שתי שפות) נשאר שורת כפתורים.

## 6. בדיקות

- `check:locales` (8 locales), `check:i18n` (99 × 8), `check:script`, `check:dir`,
  `check:ui-hebrew`, `check:translatable`, `check:no-veto` — עוברים.
- `npm run check` — 567 שגיאות, בדיוק כמו בבסיס; אף אחת חדשה.
- `npm test` — אין כשל חדש מול הבסיס (`availability.pbt` נכשל פעם אחת אקראית ועבר
  שלוש פעמים ברצף; לא נגעו בו). נוספו: `LangSwitch.svelte.test.ts`, בלוקי `hi`
  ב־`detect`, `storable`, `backfill`, `subjectNotice`, `locales`, `money`, `cjkFonts`,
  `agentLanguage`, `botTexts`.
- בדפדפן מקומי (dev): `/login?lang=hi` — `<html lang="hi" dir="ltr">`, כותרת
  `साइन इन · 1lev1`, הבורר נפתח ובוחר.

**נשאר (אחרי deploy):** בדיקת העשן של HOWTO §7 — `/?lang=hi`, hreflang ו־sitemap,
`npm run check:titles`, `/lev`, `/moach`, `/hub`, `/me/settings` (שמירת `हिन्दी` —
דורש את 1.0b), מייל לנמען `hi`, כרטיס OG עם כותרת בהינדי.
