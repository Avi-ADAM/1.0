# PLAN_INNER_PAGES: סדר והפשטה בדפים הפנימיים (הלב, ה-hub, המוח)

**מצב:** inprogress (P0, P1 בוצעו. P2 חלקי) · **תאריך:** 2026-12-11 · **נבדק מול:** `main` אחרי מיזוג
הבראנצ'ים מהענן (Discovery 4ב, דף הבית החדש, צרפתית).

המסמך הזה **לא מחליף** את התכניות הקיימות. הוא קובע מה שייך לאיזה מסך, באיזה סדר בונים,
ומה כבר נבנה. הפרטים נשארים במסמכי המקור:

| מסמך | מה לוקחים ממנו | מצב |
|---|---|---|
| [PLAN_INSIDE_EXPERIENCE](./PLAN_INSIDE_EXPERIENCE.md) | הממצאים מהסיור, I0–I8, החלטות D-I1..D-I5 | I0, I2 בנויים. I1, I3, I8 חלקית |
| [PLAN_DISCOVERY_NETWORK](./PLAN_DISCOVERY_NETWORK.md) §8 | ה-hub כמנהל אישי: בריף במשפט, Lev מוטמע, `CollaborationLedger`, `FoundForYou` | PR א׳ בנוי. ב׳ ו-ג׳ פתוחים |
| [PLAN_SMART_NOTICES](./PLAN_SMART_NOTICES.md) | שכבת ה-notices (`src/lib/notices`): משפט אחד לכל דבר שמחכה | שלבים 0–6 בנויים |
| [PLAN_DAILY_DIGEST](./PLAN_DAILY_DIGEST.md) | הבריף, `composeDigest`, `user-digest` | יסודות בנויים, שליחה לא |
| [PLAN_SITE_ARCHITECTURE_FROM_ZERO](./PLAN_SITE_ARCHITECTURE_FROM_ZERO.md) | T2.1 קיבוץ הלשוניות, T2.2 "הדופק" | פתוח |
| [PLAN_CONVERSION_FUNNEL](./PLAN_CONVERSION_FUNNEL.md) C7 | לשוניות לפי שימוש (C7.1), שעון רדימות (C7.4) | C7.4 בנוי |

**סתירה אחת בין המסמכים, והכרעה:** T1.4 ב-SITE_ARCHITECTURE מוריד את הלב מהפס התחתון
ומעביר את האייקון ל-hub. D-I2 ב-INSIDE_EXPERIENCE (הוכרע 2026-12-07) קובע ש**"הלב" נשאר**.
D-I2 מאוחר יותר וגובר: הלב נשאר יעד בניווט, וה-hub הוא דף הנחיתה אחרי התחברות (כבר בנוי, PR א׳).

---

## 1. שאלה אחת לכל מסך

| מסך | השאלה | מה יש בו | מה **לא** בו |
|---|---|---|---|
| **`/hub`** | מה היום? | משפט הבריף, השותפויות שלי (אחוז, שעות, כסף ממתין), "נמצא בשבילך" (עד 3), תקציר של מה שמחכה עם קישור ללב | שוק כללי (`DemandMapTeaser`, `CustomPurchaseCta` יורדים לקישור), מונים (`KpiBar`) |
| **`/lev`** | מה מחכה לי, כולו? | התור המלא בשלוש רצועות: רק אתה יכול · ייסגר בלעדיך · מחכה לאחרים | סיכומים, גילוי |
| **`/moach`** | הרקמות שלי | רשימה חיה עם דופק ו"מחכה לי כאן", ובתוכה החדר של כל רקמה | ענן כפתורים, לשוניות ריקות |

**הכלל שמחזיק את זה:** ה-hub והלב קוראים מ**אותו** מקור, `src/lib/notices`. הקיבוץ, הרצועות
וסדר העדיפויות מחושבים שם פעם אחת. מסך רק מציג.

## 2. מה ראיתי בקוד (2026-12-11)

1. **"מה מחכה לי" מוצג בחמש דרכים:** ב-hub (`HubNotices`) ובארבע תצוגות בלב (רשימה,
   notices, כרטיסים, מטבעות). הקיבוץ כתוב פעמיים: `src/lib/notices/hub.ts` ו-`src/lib/utils/levFold.ts`.
2. **הלב כבד:** כ-39 אלף שורות רכיבים (`src/lib/components/lev`) וכ-13.7 אלף שורות עיבוד
   (`levProcessors.ts` 2.9K, ‏`levDataExtractors.ts` 2.4K, ‏`levStores.ts` 1K, ‏`levDataLoader`,
   ‏`levSliceLoader`/`Registry`, ‏`levDerived`). כל סוג פריט כתוב בשני קבצים: wrapper
   ב-`lev/*.svelte` ותצוגה ב-`lev/cards/*.svelte`. ‏`LevCard.svelte` בוחר ביניהם דרך כ-40 imports.
3. **המוח:** ‏`/moach` הוא עדיין ענן כפתורים (I5 לא נבנה). בתוך רקמה יש 6 קבוצות ויותר מ-24
   לשוניות (`moach/[projectId]/+layout.svelte`, ‏`groups`). בסך הכול 104 קבצים וכ-18.8 אלף שורות.
4. **קוד מת:** 27 קבצים שאף קוד לא מייבא (ראו P1).

## 3. שלבים

הסדר הוא מהזול והבטוח אל הגדול. כל שלב עומד בפני עצמו, ושום route לא נמחק.

| # | מה | היקף | תלוי ב- |
|---|---|---|---|
| **P0** | המסמך הזה | חצי יום | ✅ |
| **P1** | מחיקת קוד מת. בלי שינוי התנהגות | שעות | ✅ |
| **P2** | **תור אחד.** הרצועות של I1 והקיבוץ של I2 עוברים לשכבת `notices`, וה-hub והלב מציגים אותם. צמצום התצוגות בלב (החלטה פתוחה, §4) | 3–4 ימים | |
| **P3** | **רישום לפי סוג פריט.** לכל סוג שורה אחת: שאילתה ← חילוץ ← notice ← כרטיס. מצמצם את `levProcessors`/`levDataExtractors` ואת ה-switch של `LevCard`. סוג אחרי סוג, עם טסטים. `cardKinds.js` ו-`levSliceRegistry.ts` הם כבר חצי מזה | 1–2 שבועות, בהדרגה | P2 |
| **P4** | **ה-hub כמנהל**, PR ב׳ ו-ג׳ של DISCOVERY_NETWORK §8: ‏`CollaborationLedger`, ‏`FoundForYou`, שוק כללי לקישור אחד, `KpiBar` יוצא | שבוע | P2 |
| **P5** | **המוח:** ‏`/moach` כרשימה עם דופק ו"מחכה לי כאן" (I5) ו"הוצא מהרשימות שלי". בתוך רקמה, רק לשוניות שיש בהן משהו (C7.1, T2.2) | 3–5 ימים | P2 (לספירת "מחכה לי כאן") |
| **P6** | **ניווט לפי סוג משתמש** (I4): ‏3–4 יעדים בפס התחתון במקום 9 | שבוע | P4, P5 |

אחרי P6, על הבסיס של תור אחד: I6 (לוח השתיקה ו"החלק שלי השבוע"), I3 (השבוע הראשון), I7 ("הכן לי").

## 4. החלטות

| # | שאלה | הוחלט (2026-12-11) |
|---|---|---|
| D-P1 | כמה תצוגות להשאיר בלב? היו ארבע: רשימה, notices, כרטיסים, מטבעות | **שלוש.** הרשימה וה-notices מתמזגות לתצוגה אחת, כי אלה אותם פריטים. המטבעות והכרטיסים נשארים |

## 5. מה לא משתנה

- אין "לא" מוחלט, ושתיקה היא הסכמה. הרצועות רק מראות את הכלל ביושר.
- לא מוחקים routes ולא נתונים. מה שיורד מהניווט נשאר בכתובת שלו.
- `$t()` לכל טקסט, וכיוון לוגי בלבד.

## 6. יומן ביצוע

**2026-12-11: P0, P1.**

- **P1** נמחקו 27 קבצים שאף קוד לא מייבא (כ-630KB). בדיקה: חיפוש של שם הקובץ בכל `src`,
  `scripts` והקונפיגים, כולל import דינמי.
  - **הלב:** ‏`didigive.svelte`, ‏`ui.svelte` (ריק), ‏`yahalomim.svelte`, ‏`outsidclick.js`,
    ‏`ProductRequestCoin.svelte` (מת מאז שלב 3 של PLAN_LEV_COINS), ‏`projectSuggestornew.svelte.unused`,
    ‏`TaskApprovalButton.svelte` עם הטסט שלו (נכשל כבר קודם) וה-`.integration.test.md`, ‏`MIGRATION_COMPLETE.md`.
  - **עיבוד הלב:** ‏`levAnimationUtils.js`, ‏`levMessageProcessors.js`, ‏`levMissionProcessors.js`,
    ‏`levVotingProcessors.js`. רק גיבויים מתים קראו להם.
  - **המוח (`prPr`):** ‏`chosNed.svelte` (והמפתחות `project.chosNed.*` בשבע השפות), ‏`editp.svelte.dead`,
    ‏`sales/usageTable.svelte`, ‏`SiteShareSaleNote.svelte` (‏`hamatanot` מציג את שורת ה-site-share בעצמו
    מאז 5f4d66a7. ‏CLAUDE.md עודכן), ‏`summery.svelte` ו-`totalM.svelte` (ריקים), ‏`totalNeeds.svelte.unused`,
    ‏`WHOWHAT_MIGRATION.md`.
  - **גיבויים של routes:** ‏`(reg)/lev/+page.svelte.backup`, ‏`(reg)/moach/+page.svelte.backup`,
    ‏`(reg)/oldlev/+page.svelte.dead`, וגם `addnew/newIwant.svelte.dead` ו-`registration/newppp.svelte.dead`.

**2026-12-11: P2 (חלקי). הרשימה וה-notices הן תצוגה אחת.**

- **שכבה משותפת:** `src/lib/notices/queue.ts` (עם טסטים): `noticeBand` (רק אתה יכול / ייסגר בלעדיך, לפי `clockRuns`), `compareByBand`, `splitByBand`, ו-`levQueue` שמחלק את פריטי הלב לשלושה: notices, ‏"בתהליך ומוצע לך" ו"מחכה לאחרים". הצעות התאמה (`meData`, `huca`) לא נחשבות "רק אתה יכול": הן לא מחכות לאף אחד.
- **`levFold.ts` עבר ל-`src/lib/notices/fold.ts`**, ו-`compareNotices` ל-`order.ts`. הכול מיוצא מ-`$lib/notices`.
- **הלב:** `LevList` מציג מלמעלה למטה: רק אתה יכול (משפטים) · ייסגר בלעדיך (משפטים) · בתהליך ומוצע לך (שורות) · מחכה לאחרים (מקופל) · מוסתרות (מקופל). המתג מציג שלוש תצוגות. מי ששמר `notices` מקבל `list`. `lev.list.band.*` בשבע השפות, `lev.list.toNotices` נמחק.
- **ה-hub:** `HubNotices` ממיין לפי `compareByBand` ולוקח את פריטי הלב דרך `levQueue`, כך שהצעות התאמה כבר לא נכנסות לרשימת "מחכה לך" (מקומן ב-"נמצא בשבילך", P4). הסתרה של שורה מקופלת מסתירה את כל מה שהיא מייצגת, כמו בלב.
- **רצועה שלישית, "הוצע לך":** הצעות התאמה (`meData`, `huca`) הן משפטים אחרי שתי הרצועות שמחכות לך, בלב וב-hub. בלעדיה הן נעלמו מה-hub, כי "נמצא בשבילך" (P4) עוד לא קיים.
- **נתונים ישנים (נמצא ב-2026-12-11):** (1) ה-hub לא טען מחדש את פריטי הלב כשה-store כבר היה `full` מביקור קודם, אז הראה פריטים ישנים עד רענון מלא. עכשיו הוא טוען בכל ביקור, ו-`initializeLevData` חולק query 83 אחת עם הלב. (2) query 83 כמעט אף פעם לא מחזירה הצעות, והתשובה הריקה שלה מחקה את ההצעות שהגיעו מה-snapshot לכמה שניות, עד שרשומות ההתאמה נטענו. עכשיו תשובה ריקה לא מוחקת.
- **נשאר ב-P2:** המטבעות והכרטיסים עדיין ממיינים לפי `PRIORITY_BAND` של `levProcessors` ולא לפי הרצועות.
