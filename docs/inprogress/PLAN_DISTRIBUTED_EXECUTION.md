# תור הביצוע — השכבה המבוזרת (S2b → S3 → Rust → עמידות קוונטית)

> **המסמך הזה הוא נקודת הכניסה היחידה.** סוכן שמקבל "תקדם את זה" קורא אותו,
> מבצע את המשימה הפתוחה הבאה בתור, מעדכן אותו, ומסיים. כל השאר (HANDOFF,
> SPEC, התכניות) הם חומר עיון שהמשימות מפנות אליו.
>
> **להפעלה** — להדביק לסוכן:
>
> ```
> קרא את docs/inprogress/PLAN_DISTRIBUTED_EXECUTION.md ופעל לפי §0. תקדם את המשימה הבאה בתור.
> ```
>
> אפשר גם לכוון: `…תקדם את B2` / `…רק משימות מסלול B` / `…עד שתי משימות`.

---

## 0. פרוטוקול לסשן (לסוכן — לפי הסדר, בלי לדלג)

1. **קרא**: את המסמך הזה כולו; ב-[HANDOFF_DISTRIBUTED_DB](./HANDOFF_DISTRIBUTED_DB.md)
   את §1 (מפת מצב), §3 (אינווריאנטים), §6 (אל תעשה); ואת הסעיפים במפרט
   [SPEC_CONSENT_FORMAT](../SPEC_CONSENT_FORMAT.md) שהמשימה מפנה אליהם.
   `CLAUDE.md` ו-`AGENTS.md` חלים כרגיל.
2. **בחר משימה**: אם המשתמש נקב באחת — אותה. אחרת **מסלול H קודם**, גם
   למשימות ◐, עד שהוא ✔ (§1.1). אחריו: הראשונה בטבלת §3
   שמצבה ⬜ או ◐, שכל התלויות שלה ✔, ושאינה מסומנת 🧑. משימה ◐ קודמת
   לחדשה (סיים את מה שהתחיל). משימה ⏸ לא נבחרת, גם אם כל התלויות שלה ✔.
   אם אין כזו — דווח מה חוסם ועצור.
3. **קו בסיס** לפני שינוי:
   ```bash
   npx vitest run src/lib/crypto src/lib/consent src/lib/space src/lib/server/consent src/lib/server/relay src/lib/client
   ```
   רשום כמה עוברים/נכשלים. (`npm test` המלא מכיל כשלים קיימים שלא קשורים —
   ההשוואה היא "לא גדל בגללי", לא "הכל ירוק".)
4. **סמן ◐** את המשימה בטבלה, ובצע אותה לפי הכרטיס שלה ב-§4 — הצעדים, הקבצים,
   תנאי הקבלה. משימה שלא נגמרת בסשן אחד: עצור בנקודה ירוקה (טסטים עוברים),
   כתוב ביומן (§6) בדיוק איפה עצרת ומה הצעד הבא.
5. **אמת**: הרץ שוב את קו הבסיס + `npx vitest run src/lib/consent/vectors`
   + `npm run check` (השווה למספר השגיאות לפני — הבסיס היום ~1384, לא אפס;
   אסור שיגדל). שינוי UI → אמת בדפדפן (השרת ב-5173 בלבד).
6. **עדכן מסמכים**: מצב המשימה בטבלה (✔ / ◐), שורה ביומן §6, ומפת המצב ב-
   HANDOFF §1 אם שורה שם השתנתה. החלטה חדשה → לכרטיס ולמפרט, לא רק לקוד.
7. **commit אחד** בסוף הסשן, **רק עם הקבצים שלך**: `git add <נתיבים>` —
   **לעולם לא** `git add -A` / `git add .` / `git stash` (בעץ העבודה יש עבודה
   אחרת של המשתמש). הודעה: `dist: <ID> <תיאור>` + שורת ה-Co-Authored-By.
   **לא לדחוף** אלא אם המשתמש כתב במפורש לדחוף — כל push ל-main עולה ל-Vercel.
8. **דווח בעברית**: מה נעשה, מה נבדק ואיך, מה נשאר, ומה ממתין למשתמש (§5).

### כללים קשיחים (מעבר לאינווריאנטים של HANDOFF §3)

- **בדיקת freeze אדומה ב-`vectors.test.ts` = עצור.** השינוי הזיז בייטים חתומים,
  ids או roots. **אסור** להריץ `npm run vectors:consent` כדי להירגע. מותר
  לייצר מחדש רק כשהמשימה **מוסיפה** vectors חדשים, וה-diff מראה תוספות בלבד
  (או bump גרסה שהמשתמש אישר).
- **שום דגל לא נדלק בפרודקשן**, שום env לא משתנה ב-Vercel/VPS, שום deploy
  ל-1.0b — אלה משימות 🧑. הסוכן מכין, מתעד, ועוצר.
- **`publishSealed` / E2E — אסור למשתמשים אמיתיים** (שער S3, PLAN_serverless_p2p_data §1).
- **אין מפתח פרטי בזיכרון JS/WASM בדפדפן.** אם משימה נראית כמחייבת את זה — עצור ושאל.
- **כל שינוי בפורמט** (שדה, פעולה עם reducer, צורת state) → מפרט + vector
  באותו commit (אינווריאנט 9).
- **ספק? עצור ושאל.** במיוחד: bump של `STATE_ROOT_VERSION`, שינוי ב-`canonical.ts`,
  כל דבר ש-SPEC §12 מסמן כפתוח.

---

## 1. איפה אנחנו (אוקטובר 2026)

**Strapi הוא מקור האמת היחיד בפועל.** השכבה המבוזרת בנויה במידה רבה, אבל
רצה כ-shadow לצידו:

| שלב | בקוד | בפרודקשן |
|---|---|---|
| S1 חתימות shadow | ✔ | **חלקי** — 7 actions חותמים (addVote, chat, completeMission, createMission, createHaluka, createSale, counterSaleClaim). נשמר במראה ב-Strapi (`CONSENT_MIRROR`), **לא נאכף** |
| S2a relay + סנכרון | ✔ | **כבוי** — `SPACE_SYNC_PROJECTS` ריק; override של מפתח ב-`localStorage.SPACE_SYNC_ENABLED='1'` |
| S2b reducers + projection | ✔ | **כבוי** — הקורא היחיד: רכיב shadow בדף split |
| S3a הצפנה | ליבה + טסטים | **אסור** |
| T7 DeviceCert / T9 שחזור / כספת | ✔ / ◐ / ✔ | כבויים (`DEVICE_CERT_ENFORCE`, `VAULT_ENABLED`) |
| R0 מפרט + vectors | ✔ | — (חוזה, לא פיצ'ר) |

**שער S2b** (PLAN_serverless_p2p_data §1) עוד לא התחיל בפועל: אין רקמה אחת
שרצה על ה-Space. מסלול A הוא מה שמזיז את זה.

### 1.1 סדר העדיפויות (22.12.2026)

- **ראשון — הסכמה שכל אחד יכול לאמת (מסלול H).** זה החלק של השכבה הזו ששכבת
  ההסכמות ([PLAN_AGREEMENT_LAYER](../tbd/PLAN_AGREEMENT_LAYER.md)) צריכה: התשובה
  ל"למה לסמוך עליכם".
- **⏸ מחכים לדרישה אמיתית — הצפנת E2E (שער S3) וליבת Rust (E1).** דרישה אמיתית היא
  אדם או ארגון מסוים שמבקש את זה, או שלא מתחבר בגלל שזה חסר. הנימוק: שרת שלא רואה
  את הנתונים לא יכול לחפש שותפים או לתת תמיכה (PLAN_serverless_p2p_data §1, §7).
- **עמידות קוונטית: חצי בנוי.** ההצפנה (C2) בנויה, כולל פרסום המפתח. החתימות (C1)
  לא נבנו: אין שדה `cosig` ואין חתימת ML-DSA בקוד.
- סדר שאר התור לא השתנה.

---

## 2. המסלולים

| מסלול | מטרה | למה עכשיו |
|---|---|---|
| **A — S2b חי** | רקמת פיילוט על ה-Space, טלמטריה, ואז דף שקורא מה-projection | זה השער. כל השאר מתוכנן מעבר לו |
| **B — הקשחת הפורמט** | סגירת O-1…O-7 של SPEC §12 + אימות אינקרמנטלי | קוד טהור + טסטים, בלי deploy — **אידיאלי לסופ"ש** |
| **C — עמידות קוונטית** | Node 24 ✔, KEM היברידי ✔, `cosig` ⬜ | KEM היברידי = תנאי לשער S3 (SPEC §13). החתימות (`cosig`) עוד לא נבנו |
| **D — Tauri R1** | חתימה במפתח חומרה (כולל ML-DSA) | חסום על מסלול ה-SPA ב-PLAN_TAURI_MOBILE (שלבים 1–2) |
| **E — R2 ליבת Rust** | crate אחד, WASM + נייטיב | **⏸ מחכה לדרישה אמיתית (§1.1).** תנאי כניסה ב-HANDOFF §8.3 |
| **F — הדרך המהירה ל-S2** | רקמה על ה-Space והשרת כתומך: מה שחסר בין shadow לבין דפים שקוראים מה-projection | ממשיך את A. הכרטיסים ב-[PLAN_S2_SUPPORTED_SERVER](./PLAN_S2_SUPPORTED_SERVER.md) |
| **G — גיבוי מבוזר** | השרת נפל ⇒ הדף עדיין נטען, מהמכשיר ואחר כך ממכשירי החברים; ובדרך — טעינה מהירה | כל המשימות ✔ (נפתח 8.12.2026). הדרך הקצרה: מה שהמכשיר כבר ראה, ולא מחכה ל-S2 המלא |
| **H — הסכמה שכל אחד יכול לאמת** | אדם מראה הסכמה למישהו מבחוץ, והוא בודק אותה בלי חשבון ובלי לסמוך עלינו | **המטרה הנוכחית (22.12.2026)**, §1.1 |

---

## 3. התור (הסדר = סדר הביצוע)

מקרא: ⬜ פתוח · ◐ בתהליך · ✔ בוצע · 🧑 דורש את המשתמש (deploy / env / החלטה) · ⏸ מחכה לדרישה אמיתית (§1.1) · גודל: S ≈ סשן קצר, M ≈ סשן, L ≈ 2–3 סשנים

| # | ID | משימה | גודל | תלוי ב- | מצב |
|---|---|---|---|---|---|
| ראשון | H0 | החתימה מכסה את תוכן ההסכמה, לא רק את המזהה שלה | M | — | ⬜ |
| ראשון | H1 | דף אימות ציבורי | M | H0 | ⬜ |
| 1 | A0 | מיפוי ה-relay בטופולוגיה של פרודקשן (Vercel מול VPS) + המלצה | S | — | ✔ |
| 1b | A0b | push ב-chunks של ≤200 + relay מסרב לרוץ על Vercel (ממצאי A0) | S | A0 | ✔ |
| 2 | B1 | vectors ל-quorum ול-deltaCheck (O-4) | M | — | ✔ |
| 3 | B2 | ECDSA low-S בצד החותם (O-2) | S | — | ✔ |
| 4 | A1 | דגל Space לפי רקמה (allowlist בשרת) | M | — | ✔ |
| 5 | A3 | טלמטריית אי-התאמות לשרת | M | A1 | ✔ |
| 6 | A2 | הרחבת חתימות ה-shadow — באצוות | L | — | ✔ אצוות 1–4 + A2b P1–P4 (הגדרות רקמה). פגישות ⏸ (עוברות ל-magik-meetings); פערי כיסוי מתועדים בכרטיס |
| 7 | B6 | אימות התחייבויות אינקרמנטלי (O(n²) → O(n)) | M–L | — | ✔ |
| 8 | C0 | יישור Node 24 (Dockerfile, פיתוח) + גילוי יכולות PQ | S | — | ✔ מקומית (27.11); האם vps2 נבנה מה-`Dockerfile` של 24 — ב-F0 🧑 |
| 9 | B4 | מזהה מכשיר כטביעת אצבע (O-7) | L | — | ◐ קריאה ✔; פליטה ⬜ (מתג, אחרי deploy) |
| 10 | C2 | KEM היברידי — `WrappedKey` v2 (O-9) | M | C0 | ✔ בקוד, כולל פרסום המפתח (28.11, בלי שדה ב-1.0b). עוד לא מגן על אף אחד: ההצפנה סגורה (שער S3), ואין ML-KEM בדפדפנים |
| 11 | B3 | מדיניות קצוות Ed25519 + vectors (O-1) | M | — | ✔ |
| 12 | C1 | שדה `cosig` — חתימה היברידית על עוגנים (O-8) | L | C0, B4 | ⬜ |
| 13 | B5 | מזכר החלטה: חבילת bump v3 (O-3, O-5, O-6) | S | — | ✔ קריאה; פליטה ⬜ (אותו מתג כמו B4) |
| 14 | A4 | פיילוט: 1,000 אירועים ברקמת בדיקה, ואז רקמה פעילה אחת לשבוע | — | A0b, A1, A3 | ◐ ברקמה 87: 1,079 אירועים, 0 אי-התאמות, חלוקה אושרה בשתיקה והיתרות זזו נכון (2026-12-20). נשאר: פריסת תיקון הודעת העדכון (A4 למטה), ואז רקמה פעילה לשבוע — [RUNBOOK_SPACE_PILOT](RUNBOOK_SPACE_PILOT.md) |
| 15 | A5 | דף ראשון קורא מה-projection (עם fallback) | M | A4 | ⬜ |
| 16 | F0 | אימות סביבה: vps2 מריץ את קוד 6.11, env, לוגים ל-Axiom | S | — | ⬜ 🧑 |
| 17 | F1 | סנכרון ה-Space בכל דפי הרקמה (לא רק split) | M | — | ✔ |
| 18 | F2 | התמדת היומן ב-relay | M | — | ✔ על הדיסק של ה-VPS (`RELAY_STATE_DIR`), פעיל מ-2026-12-16. הדרך המקורית (`spaceId` ב-`consent-event`, 1.0b) כבר לא נחוצה לזה |
| 19 | F3 | חתימה על מה שהשרת מבשיל לבד — באצוות | L | F1 | ✔ (אצווה 4 באפשרות ב', בלי שינוי פורמט) |
| 20 | F6 | היפוך הכתיבה + אכיפת חתימות | L+ | A5; תכנון מאושר | ⬜ 🧑 לא להתחיל |
| 21 | G1 | מטמון קריאה במכשיר — כל קריאת qid של הדפדפן נשמרת, ומוגשת כשהשרת לא עונה | M | — | ✔ |
| 22 | G1b | דפים עם load בשרת (`__data.json`) — אותו גיבוי דרך ה-service worker, לפי משתמש | M | G1 | ✔ |
| 23 | G1c | טעינה מהירה: ציור ראשון מהמטמון בדפי הרקמה (כמו ה-snapshot של הלב) | M | G1 | ✔ |
| 24 | G2 | חבילת רקמה חתומה ע"י הפלטפורמה — עותק שכל מכשיר יכול לאמת ולהעביר | M–L | G1 | ✔ (🧑 מפתח ב-env) |
| 25 | G3 | העברה בין מכשירי החברים (WebRTC, ‏`peer.ts` של פיילוט ה-P2P) של חבילת G2 | L | G2 | ✔ |
| 26 | G3b | אותו ערוץ לשרשרת (`SYNC_HEADS`/`SYNC_DIFF`, T8) | M | G3 | ✔ |
| — | D1 | Tauri R1 | L | PLAN_TAURI_MOBILE שלבים 1–2 | ⬜ חסום |
| — | E1 | R2 ליבת Rust | L+ | שער S3 + HANDOFF §8.3 | ⏸ |

---

## 4. כרטיסי משימה

### H0 — החתימה מכסה את תוכן ההסכמה
**למה**: `addVoteConsentSpec` חותם על `{what, why, order}` ועל המזהה של ההחלטה. כלומר
"חבר 12 אמר כן לסבב 2 של החלטה 340", בלי מה היה כתוב בסבב 2. מי שיכול לשנות את
הרשומה ב-Strapi יכול לשנות את מה שלכאורה הוסכם, והחתימה תישאר תקפה. בחלק מהסוגים
התוכן חתום באירוע הפתיחה (מכירה והצעה נגדית עליה, משימה, הגדרות רקמה). בהחלטות מאתר
מחובר (`question`) הוא לא חתום בשום מקום: רק ה"כן" נחתם, לא הפתיחה ולא הגרסה הנגדית.
**צעדים**: שדה אופציונלי ב-predicate של ההצבעה — hash של JSON קנוני של הגרסה שעל השולחן.
hash מלא דרך `canonical.ts`. בהצעה האישית יש רעיון דומה (`termsDigest`), אבל הוא מקוצר,
רץ בשרת ומוגדר שם במפורש כ"לא חתימה", ולכן לא משתמשים בו כאן.
**ה-hash מחושב במכשיר ממה שהמסך הציג**, לא ממה שהשרת החזיר אחרי ההצבעה. להתחיל
ב-`question` (הפרמטרים כבר מוגדרים, `src/lib/decision/question.ts`), כולל חתימה על
הפתיחה ועל הגרסה הנגדית; אחר כך שאר הסוגים. ה-reducer מתעלם מהשדה, ולכן ה-state root
לא זז. SPEC §4 + vector באותו commit.
**קבלה**: שינוי של ערך אחד בתוכן ⇒ ה-hash לא תואם; קול ישן בלי השדה נשאר תקף; vectors
קיימים ללא diff.

### H1 — דף אימות ציבורי
**למה**: היום רק החותם עצמו קורא אירוע חתום (`/api/consent/events/[id]`), ואין דף
שבודק חתימה. מי שמראים לו הסכמה צריך לסמוך עלינו.
**צעדים**:
1. **חבילת הוכחה** (JSON): תוכן ההסכמה, האירועים החתומים של כל מי שאישר, ופרטי הסבב.
   רק מי שהוא צד להסכמה יכול להפיק אותה.
2. **דף בלי כניסה** שמקבל את החבילה כקובץ או בחלק שאחרי ה-`#` בקישור, כך שהתוכן לא נשלח
   לשרת. האימות בדפדפן: `verifySignedObject` + ה-hash של H0.
3. **קריאת מפתח ציבורי בלי חשבון.** `keys/[userId]` דורש היום עוגייה ומחזיר גם את שם
   המכשיר; הקריאה הציבורית מחזירה רק מפתח, אלגוריתם ומועד ביטול.
4. **תשובה במילים פשוטות**: מי חתם, על מה, ובאיזו גרסה. לומר במפורש כשחסרה חתימה,
   כשהאישור היה בשתיקה, ושהשעה היא מה שמכשיר החותם רשם.
**הדף מאמת מה שהביאו אליו, ולא מחפש.** אין חיפוש לפי מזהה, אדם או רקמה: היסטוריה נראית
רק למי שעומד לסגור (PLAN_AGREEMENT_LAYER §5).
**קבלה**: חבילה תקינה מאומתת בדפדפן בלי חשבון; שינוי של תו אחד בתוכן או בחתימה נכשל
בהודעה ברורה; אין בקשת רשת שנושאת את התוכן; שמונה שפות, `check:i18n` ו-`check:dir`.
**🧑 לפני פרסום**: מה מותר להראות על הצד השני (שם, או רק "הצד השני") בלי הסכמה שלו.

### A0 — איפה ה-relay באמת רץ
**למה**: היומן של ה-relay הוא in-memory (HANDOFF §7.2). על Vercel serverless
כל cold start מנפיק `epoch` חדש ⇒ לקוחות מסנכרנים מ-0 שוב ושוב. לפני פיילוט
צריך לדעת איפה `/api/relay/[spaceId]` רץ בפועל.
**צעדים**: קרא `svelte.config.js` (בחירת adapter), `docker-compose.api.yml`,
`Dockerfile`, `vercel.json` אם קיים, ו-`src/lib/server/relay/`. ענה: לאיזה host
הדפדפן פונה עבור `/api/relay`, ומה קורה ליומן ולסמן הלקוח בכל אחד.
**תוצר**: סעיף "A0 — ממצאים" בכרטיס הזה + המלצה (להצמיד את ה-relay ל-VPS /
להתמיד את רצף ה-seq / לקבל full-pull בפיילוט). **בלי שינוי קוד.**
**קבלה**: המשתמש יכול להחליט מהממצא בלי לקרוא קוד.

#### A0 — ממצאים (2026-10-29)

**בשורה אחת**: בפרודקשן הווב ה-relay **כבר רץ על ה-VPS**, בקונטיינר יחיד —
לא על Vercel. החשש של HANDOFF §7.2 (epoch חדש בכל cold start) לא חל על הדפדפן.
אבל יש שני פערים שהפיילוט ייתקל בהם, ואחד מהם הוא באג.

**לאן הדפדפן פונה** — `relayClient.ts` קורא ל-`/api/relay/…` יחסי.
`installApiBasePatch()` (`src/routes/+layout.js` → `$lib/platform`) מעביר כל
`/api/*` אל `VITE_API_BASE`, שדלוק ב-Vercel עם `https://api.1lev1.com`
(PLAN_PROXY_SECURITY, "מה מחזיק את זה"). nginx (1.0b,
`nginx/default.conf.template`) מעביר `api.1lev1.com/api/` אל
`sveltekit-api:3000` — **קונטיינר אחד** (`docker-compose.api.yml`, adapter-node,
בלי replicas, בלי blue/green בצד ה-API). ה-wake של T1 יוצא משם ל-socket-server
ברשת הפנימית.

| מסלול | איפה ה-relay | היומן והסמן |
|---|---|---|
| ווב בפרודקשן | VPS, תהליך אחד | יציב בין deploys. כל deploy של ה-API = `logEpoch` חדש ⇒ כל רפליקה מסנכרנת פעם אחת מ-0 |
| ווב, deploy בלי `VITE_API_BASE` (למשל preview, אם אין בו את המשתנה) | Vercel lambdas | **split-brain**: כמה מופעים במקביל, לכל אחד יומן ו-epoch משלו; push שנחת במופע א' לא נראה במופע ב' |
| אפליקציית Tauri | `VITE_URL` = `https://1lev1.com` (PLAN_TAURI_MOBILE) = Vercel | אותו split-brain. לא פעיל היום — אין משתמשי מובייל עם הדגל |
| `npm run dev` | התהליך המקומי | `VITE_API_BASE` ריק ב-`.env` — יומן בזיכרון של ה-dev server |

**פער 1 — אחרי restart היומן הגלוי ריק.** `relayEnsureHydrated` טוען מהמראה רק
מעטפות **sealed** (T3). אירועים גלויים נכתבים ל-`consentStore`, אבל ה-collection
‏`consent-event` ב-Strapi ממופתח לפי `subjectType/subjectId` ואין בו `spaceId` —
אי אפשר לשלוף ממנו "את כל אירועי `project:X`". לכן אחרי deploy ה-relay מתמלא
מחדש רק כשרפליקה שמחזיקה את האירועים מסנכרנת ודוחפת את ה-diff. מכשיר חדש
שמגיע לפני שחבר ותיק פתח את האפליקציה — רואה space ריק. בפיילוט של 2–3 חברים
יומיים זה נסגר מעצמו תוך שעות; זה לא מקור אמת שאבד (הרפליקות וה-mirror מחזיקים).

**פער 2 — באג: דחיפה אחרי restart נכשלת מעל 200 אירועים.** אחרי restart ה-heads
ב-relay ריקים ⇒ `computeDiff` מחזיר את **כל** ההיסטוריה ⇒ `pushEvents` שולח
הכל בבקשה אחת ⇒ ה-route מחזיר 413 (`MAX_BATCH = 200`) ⇒ `sync()` זורק,
והרפליקה נשארת ב-`status: 'error'` בכל סבב, עד שמישהו אחר ממלא. היעד של A4
הוא 1,000 אירועים — הפיילוט **ייתקע** בדיוק ב-deploy הראשון אחרי 200.

**המלצה**:

1. **לפיילוט: לקבל full-pull על ה-VPS.** הטופולוגיה הנכונה כבר קיימת; לא צריך
   להעביר שום דבר. resync מ-0 בכל deploy של ה-API זול בקנה מידה של רקמה.
2. **לפני A4 — משימה A0b (S, קוד בלבד):** (א) `pushEvents` מחלק ל-chunks של
   ≤200; (ב) ה-route של ה-relay מסרב (503 `relay_not_on_this_host`) כשהוא רץ על
   Vercel (`VERCEL` ב-env) — כך deploy בלי `VITE_API_BASE` או אפליקציית מובייל
   מקבלים שגיאה גלויה במקום split-brain שקט.
3. **לא עכשיו — התמדת היומן הגלוי:** שדה `spaceId` ב-`consent-event` (1.0b,
   🧑 deploy) + טעינה עצלה כמו T3. נחוץ רק אם יתברר בפיילוט שפער 1 מורגש.
4. **מובייל (D1/Tauri):** ה-relay צריך לפנות ל-`api.1lev1.com` גם שם — לתקן
   כשמסלול ה-SPA מתקדם, לא קודם.

**אומת בפרודקשן (2026-10-29):** ב-`www.1lev1.com` ה-`fetch` מותקן, ו-
`fetch('/api/health')` נוחת ב-`https://api.1lev1.com/api/health` (200). **Preview
לא נבדק**: קריאת ה-env דרך ה-MCP של Vercel דורשת אישור גישה לצוות
`aviadams-projects`. A0b (ב) סוגר את הסיכון בכל מקרה.

### A0b — push מחולק + relay רק על ה-VPS
**למה**: פער 2 של A0 (413 אחרי restart מעל 200 אירועים — הפיילוט נתקע) והסיכון
ל-split-brain כש-`/api/relay` מגיע ל-Vercel.
**צעדים**: (א) `pushEvents` / `pushSealed` ב-`relayClient.ts` מחלקים ל-chunks של
`MAX_BATCH` (לייצא את הקבוע ממקום משותף, לא לשכפל 200), בסדר ש-`computeDiff`
החזיר; כישלון ב-chunk עוצר ומחזיר את הסיבה. (ב) ב-route, כש-`env.VERCEL` (דרך
`$env/dynamic/private`) — 503 `relay_not_on_this_host`, ל-GET ול-POST.
**קבלה**: טסט ש-push של 450 אירועים יוצא כ-3 בקשות ושה-relay מכיל את כולם; טסט
ל-503 תחת `VERCEL=1`; `syncRoundtrip.test.ts` ירוק.

### B1 — vectors ל-quorum ול-deltaCheck (O-4)
**למה**: במצב strict האימות כולל `verifyQuorum` ו-`checkDeltas`, ואין להם
vectors — מימוש שני יכול להתפצל בדיוק שם.
**צעדים**: ב-`src/lib/consent/vectors/build.ts` הוסף קובץ חמישי `quorum.json`:
לכל `rule.kind` ב-`quorum.ts` (unanimous, majority, k-of-n, agreers-only,
timeout, weighted-unanimous-positive, weighted-threshold) — מקרה עובר ומקרה
נכשל, עם אירועי הצבעה חתומים, `memberWeights` כמחרוזות, והתוצאה + ה-reason.
ולכל `Delta.kind` ב-`deltaCheck.ts` — לפני/אחרי/דלתא → ok או reason.
עדכן `VECTOR_FILES`, את `vectors.test.ts` (freeze + replay), `spec/consent-v1/README.md`,
ו-SPEC §10 + §12 (O-4 → סגור).
**קבלה**: `npx vitest run src/lib/consent/vectors` ירוק; `npm run vectors:consent`
פעמיים ⇒ אותם קבצים; ה-diff של הקבצים הקיימים **ריק**.

### B2 — ECDSA low-S (O-2)
**למה**: WebCrypto מחזיר S גבוה או נמוך באקראי; שתי הצורות מאומתות ⇒ אותה
חתימה בשני ids.
**צעדים**: ב-`signCanonical` (`src/lib/crypto/sign.ts`), לאלגוריתם `ECDSA-P256`
בלבד: אם `s > n/2` החלף ל-`n − s` (P1363: 32 בייט r ‖ 32 בייט s; BigInt).
**המאמת לא משתנה** (אירועים ישנים עם S גבוה נשארים תקפים). vector חדש
ב-`signatures.json`: חתימה עם S גבוה מאומתת; `signCanonical` מנרמל אותה.
SPEC §3 + §12 (O-2 → "חותם מנרמל; מאמת מקבל את שתיהן").
**קבלה**: טסט שחותם 50 פעם ב-P-256 ובודק ש-`s ≤ n/2` תמיד; freeze ללא diff בקיים.

### A1 — דגל Space לפי רקמה
**למה**: היום הדגל הוא localStorage בדפדפן — אי אפשר להריץ פיילוט על רקמה.
**צעדים**: env בשרת `SPACE_SYNC_PROJECTS` (רשימת project ids, ריק = כבוי;
דרך `$env/dynamic/private` — לא `process.env`, ראו זיכרון "vite dev doesn't fill
process.env"). חשוף אותו ללקוח דרך ה-layout data של `(reg)` (רשימה, לא סוד).
`spaceSyncEnabled(projectId?)` ב-`spaceStore.svelte.ts`: localStorage נשאר
override של מפתחים; אחרת — הפרויקט ברשימה. עדכן את הקוראים (`shadowSign.ts`,
`SpaceProjectionShadow.svelte`) להעביר projectId. עדכן `HOWTO_SPACE_SYNC.md`.
**קבלה**: טסט יחידה לשלושת המצבים; בלי env — התנהגות זהה להיום.

### A3 — טלמטריית אי-התאמות לשרת
**למה**: קריטריון היציאה מ-shadow (HANDOFF T2: 30 יום או 1,000 אירועים, 0
אי-התאמות לא מוסברות) לא ניתן למדידה כשהטלמטריה היא `console.log`.
**צעדים**: endpoint `POST /api/consent/telemetry` (מאומת, rate-limited) שמקבל
`{projectId, kind, chainValue, strapiValue}` בלי PII; אגרגציה לקובץ/לוג בשרת
בדפוס של `src/lib/p2p/telemetry.ts` + סקריפט דוח. `SpaceProjectionShadow`
שולח במקום/בנוסף ל-console. הוסף ל-`qidsAccess`/authz לפי `CLAUDE.md`.
**קבלה**: טסט ל-endpoint (מאומת בלבד, ולידציה); `npm run check:proxy` ירוק.

#### A3 — מה נבנה (2026-10-30)

- **צורה**: שורה אחת לכל **snapshot** של ההשוואה, לא לכל אי-התאמה:
  `{v:1, pid, events, compared, mismatches:[{kind:'balance', member, chain, strapi}]}`
  (אגורות כמחרוזת עשרונית). snapshot נקי הוא הראיה שנספרת ליציאה, ו-`events`
  הוא המונה של "1,000 אירועים". אין שם, אין אימייל, אין מזהה המדווח. `member`
  הוא מזהה החבר שהיתרה שלו שונה, כי זה מה שאי-התאמה מתארת. קוד משותף:
  `$lib/consent/shadowTelemetry.ts` (`validateShadowReport`, `shadowReportKey`).
- **שרת**: `POST /api/consent/telemetry` → `$lib/server/consent/shadowTelemetry.ts`.
  מחובר בלבד (`locals.uid`), JSON בלבד, 30 לדקה למשתמש (`RateLimiter` הקיים),
  שורה `[space-shadow-telemetry]` ב-stdout, ועל ה-VPS היא מגיעה ל-Axiom
  (`vps-docker`). JSONL אופציונלי ב-`CONSENT_TELEMETRY_FILE`.
- **לקוח**: `SpaceProjectionShadow` שולח רק כשהרפליקה `synced` (לוג שנמשך
  חלקית שונה מ-Strapi מעצם הגדרתו), וכל snapshot נשלח פעם אחת בסשן
  (`$lib/client/shadowTelemetry.ts`).
- **דוח**: `node scripts/space-shadow-report.mjs <jsonl | log | ייצוא Axiom> [--json]`
  — לכל רקמה: ימים, אירועים, snapshots נקיים, אי-התאמות ייחודיות (שלושה חברים
  שרואים אותו פער = אחת), והאם הקריטריון מתקיים (30 יום **וגם** 1,000 אירועים,
  ו-0 אי-התאמות).
- **authz**: ה-endpoint אינו qid ואינו action, ולכן אין לו מקום ב-`qidsAccess`.
  זה אותו דפוס כמו `/api/v1/p2p/telemetry`.
- **מה שהטלמטריה לא מבחינה בו**: פער בין נתוני ה-GraphQL שהדף טען לבין אירוע
  שנחתם אחריהם מופיע כאי-התאמה. בדוח הוא ייראה כאי-התאמה שנעלמה ב-snapshot
  הבא; ההסבר הוא עבודה של אדם.

### A2 — הרחבת חתימות ה-shadow (באצוות של 3–4 actions לסשן)
**למה**: 7 actions חותמים; פיילוט על projection שחסרות בו רוב הפעולות יראה
אי-התאמות שהן חוסר כיסוי, לא באגים.
**הדפוס הקיים**: `src/lib/consent/specs/s2b.ts` (מקור יחיד לצורת ה-predicate,
עם deriver שמשלב params + תוצאת action) ← `s2bShadowJobs` ←
`shadowSignForAction` ב-`src/lib/client/shadowSignRegistry.ts`. טסטים ב-`s2b.test.ts`.
**המועמדים** (יש reducer, אין חתימה) — אמת לכל אחד את ה-action המדויק לפני מיפוי:

| reducer | config מועמד |
|---|---|
| `tosplit.create` | `createTosplit` — ✔ אצווה 1 (ids בלבד: `halukaIds`, `saleIds`) |
| `haluka.approve` / `haluka.confirm` | `approveHaluka` / `confirmHaluka` — ✔ אצווה 1, **סטטוס בלבד** (הכסף נחתם ב-`tosplit.settle`, SPEC §6.7 — ראו "ממצא היתרות"; confirm רק ב-`kind:'receive'`) |
| `pgisha.create` / `pgisha.approve` | `createNewMeeting` / `approveMeeting` — **⏸ הוצא מהתור (2026-10-30)**: הפגישות עוברות לאתר נפרד (magik-meetings), שם הן MVP לתקשורת גם בלי שרת ועם אורחים. לאורח אין מפתח, ומי שחותם בשבילו הוא שאלת תכנון, לא אצווה. בנוסף, סשן אחר מעביר עכשיו את כל ה-UI של הפגישות. לחזור לזה רק אחרי שההעברה תסתיים, ובתכנון משותף עם magik-meetings |
| `time.tick` | `timerStart` / `timerStop` — ✔ אצווה 2 (ראו "טיימרים" למטה) |
| `pendm.vote` / `decision.vote` / `ask.vote` / `sheirutpend.vote` | ✔ אצווה 4: `voteOnPendm` → `pendm.vote`, `voteOnDecision` → `decision.vote` (חוץ מ-`saleClaim`, שנחתם כבר ב-`decisionMaking`). **לא**: `voteOnAskm`/`voteOnMaap`/`voteOnPmash` (בקשות ומשאבים, אין reducer), `approveSheirutpend` (עדכון ישיר ולא הצבעה, ואין לו קוראים) |
| `project.join` | `finalizeJoinAcceptance` — **לא מתאים כמו שהוא**: ה-reducer מוסיף את `ev.actor`, אבל ה-action מורץ ע"י החבר המאשר ולא ע"י המצטרף. צריך `predicate.member` ב-reducer (שינוי פורמט + vector) או חתימה בצד המצטרף |
| `mission.approve` | `closeFiniapruval` — ✔ אצווה 3, **בלי `amount`** (ראו "אישור משימה" למטה) |
| `project.amend` | ✔ A2b P1–P2: `updateProjectDetails` (רקמה של חבר אחד, קישורים משניים, הצעות) + ה-yes שסוגר ב-`voteOnDecision`. שתיקה = P3 |

לכל action: spec ב-`s2b.ts` + רישום + טסט שמוודא שה-predicate בדיוק בצורה
שה-reducer קורא (הרץ את האירוע דרך `project()` ובדוק את ה-state).
**קבלה לכל אצווה**: טסטים ירוקים; עדכון הטבלה כאן (✔ לכל שורה שנעשתה).

#### ממצא היתרות (2026-10-30) — ✔ הוכרע באותו יום

`User.hervachti` ב-Strapi הוא **מספר אחד למשתמש, על פני כל הרקמות שלו**. הוא
זז רק בשני מקומות: אישור חלוקה (`applyTosplitApproval`, ‏`hervachUpdates`) ואישור
קבלה של ההעברה האחרונה (`confirmHaluka`, מ-`Tosplit.hervachti`). מנגד:

1. **ההשוואה של T2/A3** מעמידה את `projection.balances` של רקמה **אחת** מול
   ה-`hervachti` **הגלובלי**. חבר בשתי רקמות עם חלוקות ⇒ אי-התאמה קבועה שאינה
   באג. רוב משתמשי הטסט (256/258/261) הם בדיוק כאלה.
2. **genesis (T6)** מייבא את אותו `hervachti` גלובלי כיתרת הפתיחה של הרקמה —
   אותה טעות, בעוגן החתום.
3. **`mission.approve`** מזכה את ה-balance בערך העבודה, ו-`hervachti` לא זז
   באישור משימה. לכן אלה שני מושגים שונים בשם אחד.

**מה צריך להכריע:** מה `balances` בפרויקציה אמור לייצג — כסף שהתקבל מחלוקות
ברקמה הזו (ואז ערך ההשוואה בצד Strapi = סכום רכיבי `Tosplit.hervachti` של
החלוקות שהסתיימו ברקמה, ו-`mission.approve` לא נוגע בו), או שווי שנצבר (ואז
ההשוואה מול `hervachti` שגויה מהיסוד ויש למצוא ערך אחר). עד ההחלטה: אצווה 1
חותמת סטטוס בלבד, והדוח של A3 יראה אי-התאמות יתרה שאינן באגים.

**ההחלטה (המשתמש, 2026-10-30): יתרה = כסף מחלוקות באותה רקמה בלבד.** ל-`hervachti`
הגלובלי יש ערך משלו: הוא יוצר "שרשרת" בין-רקמתית שמוודאת שהמספרים מסונכרנים בכל
מקום. אבל להשתמש בו פירושו שרקמה אחת מאומתת דרך רקמה אחרת, וזה לא רלוונטי
לריבונות של רקמה. לכן הבסיס הוא לפי רקמה. **מה מומש:**

- `$lib/consent/rikmaSplitBalances` (טהור) — שני הכללים של Strapi בדיוק: באישור
  חלוקה כל רשומה שאינה `noten`/`mekabel` (כמו `hervachDeltasFrom`); כשההעברה האחרונה
  מאושרת — רשומות הנותן והמקבל (כמו `confirmHaluka`). באגורות, עיגול לכל רשומה.
- `/api/consent/genesis/[projectId]` מחזיר עכשיו את היתרה **לפי רקמה** (מ-`/api/tosplits`
  דרך `$lib/server/consent/rikmaBalancesExport`), 0 לחבר שלא קיבל כלום, ו-
  `balanceSource: 'rikma-splits'`. genesis שנחתם לפני השינוי נושא את הערך הגלובלי;
  ברקמות הטסט זה לא משנה.
- `SpaceProjectionShadow` משווה מול אותו export (ולא מול `user_1s.hervachti`), טוען אותו
  מחדש כשהלוג גדל, ושולח טלמטריה רק כשהמספרים של Strapi שייכים לאותו גודל לוג.
- `mission.approve` ייחתם **בלי** `amount` — כשיגיע תורו (אצווה 3).
- **לא נבדק מול Strapi חי**: שאילתת ה-REST (populate של component + relation). אם
  היא נכשלת, ה-export מחזיר 502 והפאנל נשאר אפור. זה נראה מיד אחרי deploy.

#### טיימרים — אצווה 2 (2026-10-30)

- **ה-subject הוא הטיימר** (`timer:<id>`), לא המשימה: ב-stop אין מזהה משימה, ורשימת
  ה-intervals של הטיימר היא הרשומה ב-Strapi שמשווים אליה. ה-reducer ממפתח לפי
  id בלבד, ולכן לא השתנו פורמט או vector. ה-start נושא `mission` לקישור בהמשך.
- **`order` = זמן ה-interval** (start או stop, ב-ms). כך start ו-stop לא בולעים זה
  את זה, ו-stop חוזר על אותו interval (טאב שני, עדכון בוט כפול) מתקפל לראשון
  במקום להיספר פעמיים.
- **`sessionMs`** = סכום ה-intervals שה-stop סגר, כלומר אלה שמסתיימים בזמן העצירה
  האחרון (`closedByStop`). זה לא `totalHours`, שמעוגל לדקות.
- **החיבור**: הטיימרים בדפדפן שולחים ל-`/api/action` דרך `executeTimerAction`
  (`func/timers.js`), לא דרך `actionClient`, ולכן ה-hook נקרא שם.
- **השוואה**: `/api/consent/timers/[projectId]?ids=` מחזיר מ-Strapi את סכום
  ה-intervals הסגורים (ms מדויקים) לטיימרים שביקשו, ברקמה הזו בלבד, עד 100.
  הפאנל משווה רק טיימרים שה-start הראשון שלהם בשרשרת פתח טיימר חדש (`fresh`),
  כי לטיימר ישן שחודש יש שעות שהשרשרת לא ראתה. אי-התאמה נשלחת כ-`kind:'timer'`.
- **פערי כיסוי שיופיעו כאי-התאמת טיימר** (אלה פערים אמיתיים, לא רעש):
  - עריכת intervals ב-`TimeEditor`;
  - סגירת interval יתום בזמן resume או ב-`timerSave`;
  - start/stop מהשרת (בוט טלגרם, MCP `timerActionTool`, mastra) — **נסגר ברובו
    בחתימה משותפת של המכשיר** (למטה); נשאר פער רק כשאין מכשיר שיכול לחתום.
  טיימר ידני (`manual`) לא נחתם בכלל, כי השעות שלו מוקלדות.

#### חתימה משותפת של המכשיר — טיימר מערוץ חיצוני (2026-10-30)

לשרת אין מפתח של החבר, ולכן start/stop מטלגרם, מה-MCP או מהעוזר באתר לא נחתמו.
עכשיו השרת מבקש מהמכשירים של החבר לחתום, ובאותה הזדמנות מודיע לו שהשעון שלו זז
ומאיפה.

- **הזרימה**: `executeTimerAction` בשרת שולח `via` (‏`telegram` / `mcp` /
  `assistant`) → `/api/action` (רק לקורא פנימי, `isInternalRequest`) קורא ל-
  `requestDeviceCosign` (‏`$lib/server/consent/deviceCosign`) → push לכל
  ה-`machshirs` של החבר, עם `cosign` בתוך ההודעה ו-TTL של שעה → ה-service worker
  (`cosignInSw`, ‏`$lib/crypto/swCosign`) בודק, חותם במפתח המכשיר עם heads מקומיים,
  שומר ב-IDB + spaceIndex (כמו `replica.publish`) ומציע ל-relay. push שנכשל לא
  אובד: ה-sync הבא של טאב מציע אותו שוב.
- **מה החתימה הזו אומרת**: "המכשיר שלי ראה שהשרת דיווח את זה, סמוך לזמן שזה קרה".
  זה צר יותר מלחיצה במכשיר, ולכן `judgeCosignRequest` (‏`$lib/consent/cosign`,
  טהור) חותם רק על `time.tick` של החבר של המכשיר, עם `order` במרחק של עד שעה
  משעון המכשיר ו-`sessionMs` עד 7 ימים. האירוע נושא `via` ב-predicate, שדה
  אופציונלי שה-reducer מתעלם ממנו. ה-vector הוא `timer-cosigned-by-device`.
  **אסור להרחיב את רשימת הפעולות בלי לחשוב מחדש**: מכשיר שחותם על כל מה שהשרת
  מבקש מבטל את הערך של כל חתימה בשרשרת.
- **"לא אני"**: כפתור בהודעה שמוביל למקום שבו אפשר לבטל את הגישה של הערוץ
  (`/me/settings/mcp`, ולטלגרם `/me/settings`). זה עדיין **לא** אירוע מחלוקת חתום.
  אירוע כזה דורש פעולה חדשה, reducer ו-vector.
- **גבולות**: רק רקמות ב-`SPACE_SYNC_PROJECTS`. space עם E2E (יש בו `epoch.rotate`)
  לא נחתם מה-worker, כי אסור לשלוח בו טקסט גלוי, ולכן מוצגת רק ההודעה. מסירת
  push לא מובטחת: באייפון היא מגיעה רק ל-PWA מותקנת, ודפדפן סגור בדסקטופ לא יקבל
  אותה. חתימה כפולה מכמה מכשירים מתקפלת לאחת, כי ה-dedupe לפי `order`.
- **תוקן בדרך**: `swSign.openDb` פתח את ה-IDB בגרסה 1 בזמן שהדף כבר בגרסה 3,
  ולכן כל חתימה ב-worker נכשלה ב-VersionError. עכשיו הוא פותח בגרסה הקיימת.
  בנוסף, `missionTimers` (העוזר) העביר את `{summary, completedTasks}` כמזהה
  הפרויקט ל-`stopTimer`.
- **לא נבדק במכשיר אמיתי**: push → חתימה ב-worker → relay. זה דורש מנוי push
  חי ורקמה ברשימה.
- **לא נבדק מול Strapi חי**: שאילתת `/api/timers` (filter `id $in` + populate של
  component). אם היא נכשלת, השוואת הטיימרים פשוט לא סופרת כלום, וחצי היתרות
  ממשיך כרגיל.

#### אישור משימה — אצווה 3 (2026-11-06)

- **קריאה אחת, שני אירועים**: `closeFiniapruval` הוא גם ההצבעה וגם הסגירה. כל קריאה
  חותמת `mission.approve.vote` על `finiapruval:<id>` (‏`what`, ‏`why`, ‏`order` = הסבב
  העומד, `$lib/finiapruval/rounds`), וה-yes שסוגר אישור **סיום** חותם גם
  `mission.approve` על השלב (`mesimabetahalich`, כמו `mission.complete`), עם `payee`
  ו-`finiapruvalId` בלבד. **אין `amount`**, לפי החלטת היתרות.
- **אישור שעות** (`isTimerSave`: שמירת טיימר, חודש) חותם רק את ההצבעה. `mission.approve`
  שם היה סוגר בפרויקציה משימה שעדיין רצה.
- **מה ה-action מחזיר עכשיו**: `round`, ובסגירה גם `missionStageId` ו-`payee`. אלה
  נגזרים רק מנתונים שהשרת כבר קרא (qid 117), בלי שאילתה נוספת.
- **החיבור**: `fiappru.svelte` שולח ל-`/api/action` ישירות, ולכן ה-hook נקרא שם, כמו
  בטיימרים.
- **quorum**: `policy.ts` דורש QuorumProof ל-`mission.approve`. במצב `available`
  היעדרו הוא אזהרה בלבד, וה-evidence (ההצבעות) נמצא בשרשרת בשביל המאמת שיבנה אותו.
- **פערי כיסוי**: סגירה בשתיקה (timegrama, בצד השרת); counter (`counterFiniapruval`)
  לא נחתם; שעות שמוחזקות ללקוחה (`heldForCustomer`) חותמות את ההצבעה בלבד.
- **לא נבדק בדפדפן**: דורש הצבעה אמיתית ברקמה שב-`SPACE_SYNC_PROJECTS`.

#### הצבעות — אצווה 4 (2026-11-06)

- **אותה צורה כמו `addVote`**: `voteOnPendm` ו-`voteOnDecision` נחתמים דרך
  `addVoteConsentSpec` עצמו (subject `pend:<id>` / `decision:<id>`). כך הספירה
  ומפתח ה-dedupe משותפים, והצבעה שנחתמת פעמיים מתקפלת לאחת.
- **הסבב מהשרת**: `voteOnPendm` מחזיר עכשיו `order` (ה-`orderon` שהוא מחשב ולא מקבל
  מהלקוח). `voteOnDecision` כבר החזיר `order` בסוגים שיש בהם סבבים (ארכוב/עריכה,
  מלגה, מבצע), ובשאר הסוגים זה 0.
- **`saleClaim` נשאר בנקודת הקריאה** (`decisionMaking.svelte`, עם `standingOrder`),
  ולכן הוא מדולג ב-registry.
- **`project.amend` — ⏸ שאלה למשתמש** (הצעה ב-"A2b" למטה): `updateProjectDetails` משנה ישירות רק ברקמה
  של חבר אחד. ברקמה עם יותר חברים הוא פותח `Decision` לכל שדה, והשינוי נכנס רק
  כשההחלטה מבשילה: בהצבעה האחרונה, או בשתיקה בצד השרת. בנוסף, אוצר המילים של
  `path` לא הוגדר אף פעם: ה-vectors משתמשים ב-`restime` במילישניות, ו-Strapi שומר
  קוד (`'feh'`). צריך להחליט (א) מי חותם על השינוי ומתי, ו-(ב) רשימת paths וסוגי ערכים,
  ואז זה שינוי פורמט עם vector.

#### A2b — `project.amend` (2026-11-06; אושר, P1–P4 בוצעו)

**מה קיים היום.** `updateProjectDetails` משנה ישירות רק ברקמה של חבר אחד. ברקמה עם
יותר חברים הוא פותח `Decision` לכל שדה שהשתנה (12 סוגים: `name`, `pubdes`, `prides`,
`newFlink`, `newWlink`, `timtoM`, `pic`, `codeLicense`, `vallueadd`/`vallueles`,
`address`/`look`), ומעדכן קישורים משניים (github/discord/drive/twitter/whatsapp)
ישירות. ההחלטה מבשילה בשני מקומות שמחילים את אותו שינוי בקוד כפול: ה-yes האחרון
ב-`voteOnDecision`, או השתיקה ב-`/api/timegrama/decision`. היום שום שלב בזה לא נחתם,
חוץ מההצבעות (אצווה 4).

**העיקרון.** `project.amend` נחתם **כשהשינוי נכנס לתוקף**, לא כשהוא מוצע. ההצעה וההסכמה
נחתמות כ-`decision.create` + `decision.vote`, לפי "לרכוב על מודל ה-Decision". ה-reducer לא
משתנה, ולכן אין bump של `STATE_ROOT_VERSION`.

**1. אוצר ה-paths — רשימה סגורה (v1), ערך מלא ולא דלתא**

| path | ערך | מאיזה kind / שדה |
|---|---|---|
| `name` | מחרוזת | `name` |
| `publicDescription` / `descripFor` | מחרוזת או null | `pubdes` / `prides` |
| `links/website`, `links/facebook` | מחרוזת או null | `newWlink` / `newFlink` |
| `links/github`, `links/discord`, `links/drive`, `links/twitter`, `links/whatsapp` | מחרוזת או null | עדכון ישיר |
| `restime` | **הקוד של Strapi** (`'feh'`, …), לא מילישניות | `timtoM` |
| `pic` | מזהה upload כמחרוזת | `pic` |
| `codeLicense` | `{license, openYears}` | `codeLicense` |
| `values` | **כל הקבוצה אחרי השינוי**, ids ממוינים לפי code units | `vallueadd` / `vallueles` |
| `address` / `look` | הערך שהוחל אחרי הוולידציה מחדש | `address` / `look` |

- **ערך מלא**, כי `value.set` (deltaCheck) והשוואה מול Strapi עובדים על ערכים, ושני
  אירועים על אותו path מתקפלים לפי הסדר הטופולוגי בלי לדעת מה היה לפניהם.
- **`restime` כקוד**: זה אוצר המילים של הפלטפורמה; ממנו נגזרים המילישניות
  (`calcDeadlineMs`). ה-`restime: 172800000` שב-`events.json` הוא נתון לדוגמה ב-
  `project.create`, ששום reducer לא מפרש. SPEC יקבע שהערך הוא הקוד, וה-vector החדש
  ישתמש בקוד. ה-vector הקיים לא זז.
- **מקור יחיד**: פונקציה טהורה `decisionToAmend(kind, decisionAttrs, current?) →
  {path, value} | null` ב-`$lib/consent/specs/projectAmend.ts`. שני המחילים בשרת משתמשים
  בה במקום הקוד הכפול, וגם החותם בלקוח. ככה מה שנחתם הוא בדיוק מה שנכתב ל-Strapi.

**2. מי חותם ומתי — שלושה רגעים**

| רגע | מי חותם | מה נחתם |
|---|---|---|
| **רקמה של חבר אחד**, עריכה ישירה | העורך, מהלקוח, דרך ה-registry | `project.amend` לכל path שהשתנה. ה-action מחזיר `applied: [{path, value}]` |
| **קישורים משניים** ברקמה עם כמה חברים | אותו דבר | אותו דבר (הם לא עוברים Decision היום) |
| **פתיחת הצעה** | המציע | `decision.create` (`kind`, `ref` = ה-path, והערך המוצע) + ה-`decision.vote` שלו (השרת כבר כותב לו yes) |
| **ה-yes האחרון** | המצביע, מהלקוח | `decision.vote` (קיים) + `project.amend` עם `decisionId`. ‏`voteOnDecision` מחזיר `applied` בהבשלה |
| **הבשלה בשתיקה** | **ראו 3** | `consensus.timeout` + `project.amend` |

`decisionId` הוא שדה אופציונלי ב-predicate שה-reducer מתעלם ממנו (כמו `via` בטיימרים).
ההצבעות על `decision:<id>` הן ה-evidence ל-QuorumProof בעתיד (`unanimous`). עד strict
ההיעדר שלו הוא אזהרה.

**3. שתיקה — ההחלטה העיקרית שנדרשת ממך**

לשרת אין מפתח של אף חבר. שתי אפשרויות:

- **(א) חתימה עצלה — מומלץ.** הלקוח הראשון של חבר שפותח את הרקמה ורואה Decision
  שה-timegrama סגר (`archived`, בלי `project.amend` מתאים בשרשרת) חותם
  `consensus.timeout` (`attestedNow`, `expectedEnd`) ואחריו `project.amend`. זה בדיוק
  המודל של PLAN_restime_in_signed_chain §3.2: timeout הוא אירוע שכל מי שראה את
  הדדליין עובר יכול לחתום. המציע מועדף, אבל כל חבר רשאי. שתי חתימות מקבילות של אותו
  ערך לא מזיקות: ה-reducer קובע את אותו ערך. **מחיר**: עד שמישהו נכנס, ה-projection
  מפגר אחרי Strapi, ובטלמטריה זה נראה כ"אי-התאמה שנעלמת".
- **(ב) חתימה משותפת של מכשיר (push).** כמו בטיימרים. **לא מומלץ**: `judgeCosignRequest`
  צר בכוונה ("מכשיר שחותם על כל מה שהשרת מבקש מבטל את הערך של כל חתימה"). הרחבה
  שלו להגדרות רקמה היא בדיוק ההרחבה שהכרטיס של הטיימרים אוסר.

**4. השוואה (אחרי שזה נחתם)** — `SpaceProjectionShadow` משווה `settings` מול שדות
הרקמה ב-Strapi, רק ל-paths שיש להם `project.amend` בשרשרת (ל-genesis של T6 אין
settings). טלמטריה `kind:'setting'`.

**שלבים (אחרי אישור):** P1 מפרט + `decisionToAmend` + vector (S) · P2 חבר אחד, קישורים
משניים, `decision.create`, ה-yes האחרון, ואיחוד שני המחילים (M) · P3 שתיקה בחתימה עצלה (M) ·
P4 השוואה וטלמטריה (S).

**אושר (המשתמש, 2026-11-06):** `restime` כקוד, `values` כקבוצה מלאה, שתיקה = חתימה עצלה (א).

**P1–P2 — מה נבנה (2026-11-06)**
- `$lib/consent/specs/projectAmend.ts`: `AMEND_PATHS`, `decisionToAmend`, `identityAmend`,
  `directEditAmends`, `amendToStrapiWrite` ו-`amendOrder`, וגם ה-specs של `project.amend` ושל
  `decision.create` להצעת הגדרה. SPEC §6.6. vector `events.json › rikma-settings` (תוספת בלבד).
- **ממצא בבנייה: `order`.** מפתח ה-dedupe לא כולל את ה-path. בלי `order`, כל amend של
  אותו חבר היה מתקפל לאחרון שלו, ושינוי שם היה מוחק שינוי restime. לכן
  `order = "<path>#<decisionId | direct>"`. Decision שנחתם פעמיים עדיין מתקפל לאחד.
- **שני המחילים אוחדו**: `voteOnDecision` (ה-yes האחרון) ו-`/api/timegrama/decision`
  (שתיקה) מחילים את השינוי דרך `decisionToAmend` + `amendToStrapiWrite`. ב-timegrama
  זה מחליף GraphQL inline עם escaping ידני ב-qid עם משתנים (`strapiClient`, כמו מסלול
  הזהות שכבר היה שם). `applyIdentityDecision` מחזיר גם `amend`.
- **מה נחתם**: `updateProjectDetails` מחזיר `amends` (רקמה של חבר אחד, קישורים משניים)
  ו-`decisions[].path/value`. ה-registry חותם `project.amend`, `decision.create` וה-yes
  של המציע. `voteOnDecision` בהבשלה מחזיר `amend`, והמצביע חותם `project.amend`
  עם `decisionId`.
- **הבדלי התנהגות קטנים** (מכוונים): טקסט מ-Decision נכתב אחרי trim, ו-`vallues` נכתב ממוין.
**P3 — שתיקה, חתימה עצלה (2026-11-06)**
- **אין שדה חדש ב-Strapi.** מה ש-Decision של הגדרה שינה הוא פונקציה טהורה של השדות
  שלו (`decisionToAmend`). יש שני חריגים, ושניהם נפתרים מול הרקמה כפי שהיא עכשיו:
  - `values`: רק ה-Decision האחרון שהבשיל מדווח, עם הקבוצה של עכשיו. הערך הוא הקבוצה
    המלאה, ולכן דילוג על הקודמים לא מאבד כלום.
  - `address`: מדווח רק כל עוד הוא עדיין ה-slug, כי כתובת שנדחתה לא הוחלה.
- **שרת**: `GET /api/consent/settings/[projectId]` (חבר בלבד; REST כמו שאר ה-exports)
  → `$lib/server/consent/settingsMatured`. מחזיר את 50 ה-Decisions האחרונים, עם `amend`,
  `maturedBy` (‏`vote` כשכל החברים אמרו כן, אחרת `silence`), `maturedAt`, `expectedEnd`
  ו-`counted`.
- **לקוח**: `planLazySettingsSigns` (טהור, ב-`projectAmend.ts`) ו-`$lib/client/settingsLazySign`.
  הם רצים פעם אחת בסשן לכל רקמה, אחרי שה-replica הראשון ב-`SpaceProjectionShadow` מסונכרן.
  בשתיקה נחתם קודם `consensus.timeout` (‏`closingRound:0`, `attestedNow`) ואז ה-amend.
  כשההחלטה הבשילה בהצבעה שלא נחתמה, נחתם ה-amend בלבד.
- **ההגנה החשובה**: חתימה מאוחרת של Decision ישן נכנסת אחרי כל ה-heads, ולכן גוברת על
  מה שקדם לה. לכן נחתם **רק ה-Decision החדש ביותר לכל path**, ורק כשאין בשרשרת amend
  של אותו path שנחתם אחרי ש-`maturedAt` עבר.
- **מחיר ידוע**: עד שחבר פותח את דף החלוקה, השרשרת מפגרת אחרי Strapi. כרגע זה הדף היחיד
  שמסנכרן Space.
- **לא נבדק מול Strapi חי**: שאילתת ה-REST (‏`filters[kind][$in]`, ‏populate של `vots`
  ושל `timegrama`). אם היא נכשלת, ה-endpoint מחזיר 502 ושום דבר לא נחתם.
**P4 — השוואה וטלמטריה (2026-11-06)**
- `$lib/consent/settingsShadow` (טהור): משווה רק paths שיש להם `project.amend` בשרשרת.
  ל-genesis של T6 אין settings, ולכן path שהשרשרת לא ראתה הוא לא-ידוע, לא שגוי. ההשוואה
  ב-canonical JSON, ושני הצדדים בצורה הנורמלית של אוצר המילים
  (`settingsFromProjectAttrs` לצד של Strapi).
- **הטלמטריה לא נושאת ערכים.** תיאור הוא הטקסט של הרקמה, והפורמט מקבל ספרות בלבד. לכן
  `kind:'setting'`, ‏`member` = האינדקס של ה-path ב-`AMEND_PATHS`, ו-`chain`/`strapi` =
  טביעת FNV-1a של 32 ביט. לכן `AMEND_PATHS` **מוסיפים לסוף בלבד**. הדוח
  (`space-shadow-report.mjs`) מחזיק עותק שלו, וטסט מוודא ששניהם זהים.
- **מקור**: `/api/consent/settings/[projectId]` מחזיר גם `current`. הפאנל קורא אותו יחד
  עם היתרות והטיימרים, בכל פעם שהלוג גדל.
- **אי-התאמה צפויה שאינה באג**: מה-הבשלה בשתיקה ועד החתימה העצלה (P3) Strapi כבר
  מעודכן והשרשרת עוד לא. בדוח זה ייראה כאי-התאמה שנעלמת ב-snapshot הבא.
- **פערים**: `proposeProjectLink` ב-mastra קורא ל-action בצד השרת, ולכן אין
  מי שיחתום.
- **לא נבדק מול Strapi חי ולא בדפדפן**: הכתיבה של timegrama דרך `strapiClient`
  (`updateProjectDetails` / `43updateProfilePic` עם טוקן האדמין). זה אותו טוקן ואותה
  דרך שמסלול הזהות כבר משתמש בהן.

### B6 — אימות התחייבויות אינקרמנטלי
**למה**: `verifyCommitments` משחזר את כל סגור האבות לכל אירוע ⇒ O(n²) בסנכרון
(HANDOFF §8.3). היום לא מורגש (רק snapshots נושאים התחייבויות); ב-strict של S3b כן.
**צעדים**: cache של `ProjectState` לפי id של אירוע (או לפי קבוצת heads) בתוך
`commitment.ts`, עם מפתח שמכסה את הסגור; `projectFrom(base, tail)` כבר קיים
(T10). **הסמנטיקה לא משתנה** — אותו root בדיוק.
**קבלה**: טסט property (fast-check): תוצאות זהות עם ובלי cache על DAGs אקראיים;
benchmark: 500 אירועים עם התחייבויות — מספר קריאות ל-`applyEvent` לינארי; freeze ללא diff.

#### B6 — מה נבנה (2026-11-06)

- **הרעיון**: state של סגור-אבות הוא פונקציה טהורה של (projectId, ה-heads), כי id הוא
  hash של התוכן. לכן cache לפי heads אף פעם לא מתיישן. ה-state של אירוע = ה-state
  של ההורים + `applyEvent` אחד, כי האירוע הוא צאצא של כל השאר, ו-topoSort שם אותו
  אחרון בלי לשנות את סדר האחרים.
- **החריג**: אב עם אותו מפתח dedupe. אז ה-dedupe יכול להפיל אחד מהשניים, ורק replay
  מלא מדויק. גם state של הורה שלא נמצא ב-cache נופל ל-`project` מלא. הבדיקה
  שמרנית: היא סורקת את כל ה-pool, כך שהתנגשות עם ענף אחר עולה רק בביצועים.
- **איפה**: `stateAt` ו-`createCommitmentCache` (LRU, ברירת מחדל 256) ב-`commitment.ts`.
  בברירת מחדל ה-cache חי לקריאה אחת בלבד. `ingestEvent` ו-`verifyConsentEvent` (שרת)
  מעבירים את `defaultCommitmentCache` המשותף, **רק אחרי שהחתימה וה-id אומתו**: ה-cache
  ממופתח לפי ids, וטסטים עם ids מזויפים שחוזרים על עצמם היו מרעילים cache גלובלי.
- **קבלה**: property (fast-check, 40 DAGs אקראיים עם merges, התנגשויות dedupe ו-roots
  שקריים): אותן תוצאות עם ובלי cache, בסדר רגיל ובסדר הפוך, ועם cache קטן שמפנה.
  שרשרת של 500 אירועים: ‏≤2 replays מלאים ו-499 צעדים אינקרמנטליים (מאפס זה ~N²/2).
  ה-vectors ללא diff.

### C0 — Node 24 + גילוי יכולות PQ 🧑
**למה**: ML-DSA/ML-KEM ב-WebCrypto קיימים מ-Node 24.7. Vercel כבר על 24
(`engines`), ה-VPS (`Dockerfile`, `node:22-alpine`) ומכונת הפיתוח על 22.
**צעדים (הסוכן)**: עדכן `Dockerfile` ל-`node:24-alpine`; הוסף
`src/lib/crypto/pqCapabilities.ts` — `await crypto.subtle.supports?.(…)` /
ניסיון `generateKey({name:'ML-DSA-65'})` ו-`ML-KEM-768` עם catch → `{mldsa, mlkem}`;
טסט שמדלג (`it.skipIf`) כשאין תמיכה.
**🧑 המשתמש**: התקנת Node 24 מקומית, deploy של ה-VPS (קרא `deploy-api.ps1`
והזיכרון על compose v1 לפני). **הסוכן לא מבצע deploy.**
**קבלה**: build של ה-Docker image עובר מקומית (אם Docker זמין); הטסטים עוברים ב-22 וב-24.

**◐ (2026-11-06)**: `src/lib/crypto/pqCapabilities.ts` — `pqCapabilities()` → `{mldsa65, mlkem768}`
בניסיון `generateKey` (לא לפי גרסה), memo. טסט: ב-Node 22 שניהם false; ב-≥ 24.7 שניהם
true, ו-round-trip של ML-DSA-65 (ה-SPKI מעל 1,900 בייט) — מדולג ב-22. **לא נבדק על 24.**
**ה-`Dockerfile` לא שונה בכוונה**: ה-deploy הקרוב של ה-VPS מעלה 12 commits של השכבה,
ומעבר ל-`node:24-alpine` באותו deploy היה מערבב שני שינויים. שלב נפרד: Node 24 מקומית,
`npx vitest run src/lib/crypto/pqCapabilities.test.ts` ירוק עם round-trip, ורק אז
`Dockerfile` + deploy משלו.

**✔ (2026-11-27)**: Node 24.22.3 מותקן מקומית דרך nvm (`%NVM_HOME%24.22.3
ode.exe`), **בלי** `nvm use`: ברירת המחדל נשארה 22, כי שרת הפיתוח רץ עליה. הרצה תחת 24: `& "$env:NVM_HOME24.22.3
ode.exe" node_modules/vitest/vitest.mjs run <paths>`. ‏ML-KEM-768 ו-ML-DSA-65 זמינים (עם אזהרת experimental). `pqCapabilities.test.ts` רץ בלי דילוג, כולל ה-round-trip, וכל השכבה ירוקה תחת 24 (670) וגם תחת 22. **ממצא**: WebCrypto של Node 24 (OpenSSL 3.5) מחמיר בעצמו בקצוות של Ed25519, ודוחה 4 מקרים ש-22 מקבל. הכלל של B3 נותן את אותה תשובה בשתי הגרסאות. הטסט שמתעד את ההתנהגות של סביבת הריצה עבר לטבלה לפי גרסה ראשית, והטבלה ב-SPEC §3 קיבלה עמודה ל-24. ה-`Dockerfile` כבר על `node:24-alpine`; אם vps2 נבנה ממנו — שאלה של F0.

### B4 — מזהה מכשיר כטביעת אצבע (O-7)
**למה**: `device` = SPKI מלא; במפתח ML-DSA-65 זה ~2.6KB בכל אירוע.
**צעדים**: `deviceId(spki) = b64url(SHA-256(SPKI DER))` (43 תווים). המאמת מקבל
את שתי הצורות (מבחין לפי אורך/פענוח). `PubKeyResolver` + `consentStore` +
`peerKeys` מאתרים מפתח לפי טביעה. **חותמים ממשיכים לפלוט SPKI** עד דגל נפרד —
המשימה רק מאפשרת קריאה. `epoch.wraps` ממופה לפי `device` — בדוק שגם הוא סובל
את שתי הצורות. אם נדרש שדה/אינדקס ב-Strapi (1.0b) — 🧑, תעד ועצור.
מפרט §1 + §4 + vectors (אירוע עם `device` כטביעה, מאומת מול אותו מפתח).
**קבלה**: vectors חדשים עוברים; כל הקיימים ללא diff; טסט relay roundtrip עם שתי הצורות.

**✔ שלב הקריאה (2026-11-06)**:
- `src/lib/crypto/deviceId.ts` — `deviceFingerprint`, `isDeviceFingerprint` (43 תווים,
  b64url קנוני של 32 בייט; אין SPKI באורך הזה), `sameDevice`, `findDevice`.
- **בלי שינוי Strapi**: `consentStore.getKey` מקבל טביעה ומתאים אותה מול
  `getKeysForUser(actor)` (לכל משתמש מעט מפתחות); `resolvePeerKey` סורק את `peerKeys`
  של ה-actor, ממלא מהרשת פעם אחת (עם ה-negative cache הקיים). טביעה מאתרת רק מפתח של
  ה-actor עצמו, ומפתח מבוטל נשאר מבוטל.
- `verifyDeviceCert`: הכלל "`device` מציין את ה-parent" במקום שוויון מחרוזות;
  `devices/reset` (protest) מקבל את שתי הצורות.
- `epoch.wraps` ממופתח לפי ה-SPKI של המקבל מתוך מאגר המפתחות, לא לפי `device` של
  אירוע — לא מושפע (גם `vault` משווה recipients מהמאגר).
- vectors (`signatures.json`, תוספת בלבד): `deviceId` לכל מפתח + `deviceIdRule`;
  תקפים `device-id-event`, `device-cert-by-device-id`; פסולים
  `device-id-of-unknown-key`, `device-id-of-another-key`, `device-id-non-canonical-spelling`.
  SPEC §1, §3, §4, §10, §12 (O-7 ◐).

**⬜ שלב הפליטה (לא עכשיו)**: חותמים יפלטו `deviceId` רק אחרי שכל הלקוחות מריצים את
קוד הקריאה — לקוח ישן **מפיל** אירוע עם טביעה (`unknown_or_revoked_device`) ונשאר בלי
אותו בשרשרת שלו. לכן: deploy של הקריאה (Vercel + VPS), חלון של כמה שבועות, ורק אז מתג
(ברירת מחדל כבוי). זה רלוונטי באמת רק עם מפתחות ML-DSA (C1) — ב-Ed25519 החיסכון 16 תווים.

### C2 — KEM היברידי (O-9)
**למה**: תנאי (ד) לשער S3 (PLAN_serverless_p2p_data §1, SPEC §13.2).
**צעדים**: ב-`src/lib/space/e2e/kem.ts`: `WrappedKey` v2 = `{v:2, epk, kemCt, iv, ct}`;
`kek = HKDF-SHA256(ikm = ss_ecdh ‖ ss_mlkem, salt = 32×0, info = "freemates-epoch-wrap-v2")`.
מפתח KEM של מכשיר מתרחב לזוג (ECDH + ML-KEM-768); רישום ב-key registry.
`kemUnwrap` מבחין v1/v2; v1 קריא לנצח. **גילוי יכולות** (C0): בלי ML-KEM —
v1 בלבד, וזה נרשם (לא נופלים בשקט לקלאסי כשהנמען יודע v2).
**לא לפתור** חוסר ML-KEM בדפדפן במפתח בזיכרון — זה trade-off של שער S3 (SPEC §13.2), להשאיר כהחלטה.
vectors ב-`e2e.json` (נוצרים רק ב-Node ≥ 24.7).
**קבלה**: e2e tests ירוקים ב-v1 וב-v2; vector v2 עם ערכי ביניים (`ss_ecdh`, `ss_mlkem`, `kek`).

**◐ (2026-11-27)**: הפרימיטיב בנוי ב-`kem.ts`: ‏`kemWrapV2`, ‏`kemWrapFor` (בוחר v2 כשלנמען יש מפתח ML-KEM; אם אין ML-KEM בסביבה — v1 ושורת `[kem-downgrade]`), ‏`kemUnwrap` מבחין v1/v2 (בלי `v` = v1 לנצח, `v` לא מוכר נדחה, ‏`kemCt` שאינו 1,088 בייט נדחה). **הקשירה הוכרעה באותו יום (המשתמש)**: ה-salt של HKDF הוא SHA-256 של `lp(epk) ‖ lp(recipient.ecdh) ‖ lp(kemCt) ‖ lp(recipient.mlkem)`, בתוך v2 עצמה (עוד לא הייתה עטיפת v2 בעולם), ולכן הפתיחה צריכה גם את שני המפתחות הציבוריים של המכשיר (`kemPrivateOf` מעביר אותם). `ensureKemKeypair` מוסיף זוג ML-KEM (פרטי non-extractable) כשיש תמיכה, ומרחיב רשומה קיימת **בלי לגעת במפתח ה-ECDH** (ולכן לא ב-`kemPubSpkiB64` שנמצא ב-registry, בשחזור ובטביעת האצבע). שכבת ה-epoch עוטפת דרך `kemWrapFor` ופותחת עם הזוג (`kemPrivateOf`). ‏Vector ‏`e2e.json › kemWrapV2`: תוספת בלבד (38 שורות); רק `kemCt` קפוא, כל השאר נגזר מ-seed, וה-freeze יציב תחת 24 (פעמיים) ותחת 22. SPEC §9, ‏§12 (O-9 ◐) ו-§13.2 (הערת קשירה בסגנון X-Wing לסגירת O-9). **מה חסר כדי שזה יפעל בפועל**: מפתח ה-ML-KEM של מכשיר לא מתפרסם — ~~`EpochRecipient.mlkemPubSpkiB64` תמיד ריק עד שיהיה לו שדה ב-key registry~~ — **נסגר 2026-11-28 בלי שינוי ב-1.0b**: רשומת `user-key` שומרת את כל ה-`StoredPubKey` בשדה ה-JSON `payload` (כמו `recovery`; גם `kemPubSpkiB64` אינו עמודה), ולכן המפתח מתפרסם ב-`bootstrap`/`publish`/pairing, נבדק בצורתו בלבד (`mlkemKey.ts`: ‏SPKI של 1,206 בייט תחת כותרת ה-OID של ML-KEM-768) ונמסר ב-`fetchKemRecipients`/`fetchHealMembers`. מה שנשאר: בדפדפן אין ML-KEM, ולכן בפועל רק מכשירי Node 24 מקבלים v2. המפתח אינו קשור לטביעת האצבע או ל-DeviceCert — registry שמוחק אותו מוריד ל-v1 (רשום), ומי שמחליף אותו עדיין צריך את סוד ה-ECDH; קשירה ל-cert היא חלק מסגירת O-9.

**✔ (2026-12-22)**: אין עוד עבודה לסוכן כאן. הטבלה עוד אמרה שפרסום המפתח חסר; נבדק בקוד שהוא קיים
(`keys/register` → `keys/[userId]` → `epoch.ts`). הקשירה ל-DeviceCert נשארת ב-O-9, והכול נדלק רק אם שער S3 נפתח.

### B3 — קצוות Ed25519 (O-1)
**למה**: מימושים לא מסכימים על S לא קנוני, מפתח מסדר קטן, R לא קנוני.
**צעדים**: אסוף מקרי קצה ידועים (חפש "Taming the many EdDSAs" / test vectors של
ZIP-215), הרץ אותם מול `crypto.subtle.verify` של Node, תעד מה מתקבל. בחר כלל
(המלצה: מה ש-WebCrypto עושה + דחייה מפורשת של מפתח מסדר קטן ב-`register`).
vectors ב-`signatures.json` (`edge` cases) + SPEC §3/§12.
**קבלה**: כל מקרה מתועד עם התוצאה הצפויה; freeze ללא diff בקיים.

**✔ בוצע (2026-11-06)**: ניסוי מול Node 22 הראה ש-WebCrypto לבד **מקבל** מפתח מסדר קטן
(עם R = O, ‏S = 0 — כל הודעה), מפתח בקידוד לא קנוני, מפתח מסדר מעורב ו-R = O; דוחה רק
S ≥ L. הכלל (SPEC §3) מחמיר מההמלצה המקורית: לא רק דחייה ברישום אלא גם באימות, ו-A
בתת-החבורה מסדר ראשוני + R ≠ O — כך שכל מימוש (dalek `verify_strict`, OpenSSL, דפדפנים)
מגיע לאותה הכרעה. `src/lib/crypto/ed25519Strict.ts` (BigInt טהור, memo לפי מפתח);
`verify.ts`, `keys/register`, `devices/pair`. ‏`signatures.json › ed25519Edge`: 7 שלשות
(תוספת בלבד). טסט נפרד מתעד מה WebCrypto עושה לבד — אם עדכון Node משנה אותו, מעדכנים
את הטבלה ב-SPEC, לא את ה-vectors.

### C1 — `cosig` (O-8)
**צעדים**: לפי SPEC §13.3 — `cosig?: {device, alg, sig}[]`; כל cosig חותם על
הגוף בלי `id/sig/cosig`; `sig` על הגוף כולל `cosig`; `id` כמו היום. `verifySignedObject`
מאמת כל cosig. `alg: 'ML-DSA-65'` דרך WebCrypto (C0). מדיניות "עוגן חייב cosig
אחרי מועד מעבר" — **רק כקוד מוכן מאחורי קבוע תאריך null**, לא מופעל.
**קבלה**: vectors (Node ≥ 24.7); אירוע ישן בלי cosig — ללא diff; הסרת cosig ⇒ `bad_signature`.

### B5 — מזכר bump v3 🧑
**צעדים**: מזכר קצר (סעיף בכרטיס הזה) שמציע לאחד את O-3 (`eventId` ב-state),
O-5 (מפתח dedupe בלי escaping), O-6 (`Boolean("false")`) ל-bump אחד: מה משתנה,
איך מזהים אירוע ישן מול חדש (`v` של אירוע? `STATE_ROOT_VERSION`?), מה קורה ל-
snapshots/genesis קיימים. **בלי מימוש** עד אישור המשתמש.

**מזכר (2026-11-06) — ממתין לאישור.**

*מה כל אחד מהשלושה אומר בקוד היום:*
- **O-3**: `tosplitVote` ו-`stageVote` כותבים `eventId: ev.id` ל-`votes`, ו-`normalizeState`
  (v2) מכניס אותו ל-root. `id` כולל את החתימה, שחותמת על `stateRoot` ⇒ הצבעה לא יכולה
  להתחייב ל-root של עצמה. אף קורא לא צריך את השדה הזה ב-root (genesis קורא
  `snapshots[].eventId`, ש-`snapshots` מוחרג ממנו ממילא).
- **O-5**: `dedupeKey` = `${actor}|${type}:${id}|${action}|${order}`. ‏`subject.id` ו-`action`
  חופשיים, אז `id:"x|a", action:"b"` ו-`id:"x", action:"a|b"` מתנגשים — אותו actor בלבד
  (actor מספרי), כלומר אירוע של חבר מסתיר אירוע אחר **שלו**. גם `order: 0` ו-`order: "0"`
  מתנגשים. היום אף יצרן לא פולט `|` בשדות האלה או `order` מספרי כמחרוזת.
- **O-6**: `what` נקרא ב-`Boolean()` ⇒ `"false"` = כן. היום כל היצרנים פולטים boolean.

*ההצעה — bump אחד, מסומן ב-`v` של האירוע:*
1. **`v: 2` לאירוע** = "אני נקרא בכללים החדשים". ‏`v: 1` נשאר תקף ונקרא בכללים הישנים לנצח
   (אינווריאנט 1). ‏`isConsentEventShape` מקבל 1 ו-2.
2. **O-6 לפי אירוע**: ב-`v: 2` `what` חייב להיות boolean, אחרת האירוע לא תקף בצורה.
   ב-`v: 1` — `Boolean()` כמו היום.
3. **O-5 אחיד לכל הגרסאות**: `dedupeKey` = canonical JSON של
   `[actor, type, id, action, order]`. חייב להיות אחיד — אחרת הצבעת `v:1` והצבעה חוזרת
   ב-`v:2` של אותו חבר לא מתקפלות ושתיהן נספרות. השינוי משנה תוצאה **רק** לאירועים עם
   `|` באחד השדות או `order` מספרי-כמחרוזת; ב-vectors אין כאלה (ייבדק ב-diff), במראה
   בפרודקשן צריך סריקה אחת (🧑 — Strapi נעול לסקריפט, ראו הזיכרון).
4. **O-3 ב-`STATE_ROOT_VERSION = 3`**: `normalizeState` v3 משמיט את `eventId` מ-`votes`
   ומ-`stageVotes` (נשאר ב-state בזיכרון). ‏`normalizeStateV2` נשאר קפוא בקוד לנצח.
   התחייבות על אירוע `v:1` מאומתת ב-v2, על `v:2` ב-v3. snapshot/genesis נושאים `stateV`
   ממילא — `verifyGenesisPredicate` ו-`restoreState` יקבלו 2 ו-3, לפי השדה. genesis קיים
   (`stateV: 2`) נשאר תקף, לא צריך genesis חדש.
5. **פריסה כמו B4**: קודם קוראים (deploy של Vercel + VPS), חלון, ורק אז מתג שגורם לחותמים
   לפלוט `v: 2` — **אותו מתג** שמפעיל את פליטת `deviceId` (לקוח ישן מפיל את שניהם באותה
   סיבה). מתג אחד, חלון אחד.
6. vectors: תרחיש חדש עם שרשרת מעורבת `v:1`/`v:2` (הצבעה חוזרת שחוצה גרסאות, `what:"false"`
   בשתי הגרסאות, `|` ב-`subject.id`, התחייבות של הצבעה ל-root של עצמה). קיימים — ללא diff.
   גודל: M, ‏1–2 סשנים.

**✔ מומש (2026-11-06), עם שינוי אחד מהמזכר — O-5:** במימוש התברר ש-`events.json` מקבע את
מחרוזות המפתח עצמן (`dedupeKeys`), ש-`dedupe-tostring-and-dangling` מקבע `1 ≡ "1"`, ושב-Strapi
יש עמודת `dedupeKey`. מפתח JSON היה משנה vector קפוא. במקומו: **escaping** של `\\` ו-`|` (ושל
`:` ב-type) — הזהות על כל מפתח קיים, אותה הגנה מההתנגשות, אחיד לשתי הגרסאות. ה-ToString של
`order` נשאר קפוא.
- `emitFormat.ts` — המתג (`EMIT_FORMAT_V2 = false`): `v`, `device` כ-deviceId, ו-`stateV` של snapshots.
  `signEvent.emitEnvelope` משמש את `buildAndSignEvent` ואת `swSign`; עם המתג דלוק הוא מסרב
  לחתום `what` שאינו boolean.
- `event.ts`: `v: 1 | 2`, `isConsentEventShape` (v2: predicate אובייקט, `what` boolean),
  `voteWhat` (v1 `Boolean`, v2 `=== true`) — ב-`stageVote`, `tosplitVote`, `quorum`; `dedupeKey` עם escape.
- `stateRoot.ts`: `normalizeState`/`computeStateRoot`/`canonicalBytesOfState` מקבלים גרסה (2 | 3),
  `stateVersionForEvent`; `commitment.ts` לפי האירוע ולפי `stateV` של snapshot; `genesis.ts`,
  `compaction.ts`, `stateRestore.ts` מקבלים 2 ו-3, כל אחד בגרסה שלו.
- vectors: `format-v2-mixed` (10 אירועים: deviceId, `"false"` ב-v1, הצבעה חוזרת שחוצה גרסאות,
  התחייבות של הצבעה ל-root של עצמה, זוג המפתחות שהתנגשו) + `shapeRejects` (4) + `formatV2Rule`;
  `events.json` +600 שורות, 0 נמחקו, יציב בשתי הרצות.

*חלופות שנשקלו:*
- **שינוי במקום, בלי `v:2`** (כל עוד הכל shadow): הכי זול בקוד, אבל מזיז roots של vectors
  קפואים, פוסל genesis קיימים (`stateV: 2`), ומפר את אינווריאנט 1. לא מומלץ.
- **placeholder ל-id במקום להשמיט את `eventId`** (O-3): משאיר את השדה ב-root אבל מחייב
  כל מאמת לחשב root פעמיים (עם ובלי האירוע עצמו). מסובך יותר בלי תועלת — אף אחד לא קורא
  את השדה מה-root.
- **לדחות**: אפשרי כל עוד אף יצרן לא פולט `stateRoot` על הצבעה; אבל כל אירוע `v:1` שנוצר
  עד אז נושא את המוזרויות לנצח, ופורט ל-Rust יצטרך לשכפל אותן. כדאי לפני הפיילוט (A4).

### A4 — פיילוט 🧑
המשתמש בוחר רקמה פעילה (עדיף עם 2–3 חברים שמשתמשים כל יום), מגדיר
`SPACE_SYNC_PROJECTS` בפרודקשן (**ב-env של Vercel**: ה-load של `(reg)` רץ שם, לא
על ה-VPS; אחרי שינוי צריך redeploy), ועוקב בדוח של A3. הסוכן מכין
runbook: מה להפעיל, איך לכבות, מה בודקים בשבוע הראשון.

**הקריטריון שונה (המשתמש, 2026-12-16)**: במקום 30 יום — 1,000 אירועים, 0 אי-התאמות
לא מוסברות ואישור אחד בשתיקה, ברקמת בדיקה; אחר כך רקמה פעילה אחת לשבוע.
`scripts/space-shadow-report.mjs` עדיין מחשב לפי 30 יום.

**הריצה ברקמה 87** (שני משתמשי הבדיקה 256 ו-258, דפדפן לכל אחד, פרודקשן): 808
פעולות דרך `executeAction` של האתר, אף אחת לא נכשלה. 652 אירועי טיימר, 345 שינויי הגדרות, 13
החלטות עם 26 הצבעות, 34 קולות על שעות (כולל 12 הצעות נגדיות). בסוף: 36 ערכים
מושווים, 0 אי-התאמות בשני המכשירים.

| ממצא | מצב |
|---|---|
| **יתרות בחלוקה**: אף אירוע חתום לא הזיז `balances` ⇒ אי-התאמת `balance` קבועה בכל רקמה שסוגרת חלוקה אחרי genesis | ✔ תוקן ונפרס: `tosplit.settle` (SPEC §6.7). נבדק באתר החי ב-2026-12-20: אחרי קבלת הכסף בחלוקה 33 נחתם אירוע אחד, ושני המכשירים מראים 537.10 ו-377.90, כמו Strapi |
| **פערים רגעיים**: 202 מתוך 808 דיווחי טלמטריה בזמן הריצה נשאו אי-התאמה, וכולן נעלמו. 70 = השרת כבר עדכן והחתימה עוד בדרך. 132 = סכום הטיימר ב-Strapi היה **נמוך** מהשרשרת (45 מהם 0) | ההסבר הסביר ל-132: קריאה באמצע כתיבת ה-intervals, ש-Strapi מוחק וכותב מחדש. לאמת; אם נכון, גם `timerSave` עלול לקרוא רשימה חלקית. הטלמטריה צריכה לקרוא שוב לפני דיווח |
| **נתק של מכשיר**: relay חסום בזמן 28 אירועים מקומיים, ומכשיר שני offline לגמרי. שניהם השלימו בלי רענון, אחרי 85–87 שניות | עובד, איטי: הניסיון החוזר הוא כל 3 דקות (`SOCKET_FALLBACK_POLL_MS`) ואין מאזין ל-`online` |
| **אזהרת שווא בנתק**: הפאנל מציג "אימות נכשל", כי `strapi` לא נקרא מחדש כשהסטטוס `error` | פתוח, תצוגה בלבד |
| **הרשאות**: `GET` של `/api/consent/genesis`, `timers`, `events` ו-`events/[id]` ענו גם למי שאינו חבר | ✔ תוקן ונפרס (`readAccess.test.ts`); נבדק באתר החי: 401 לעוגייה מזויפת, 403 למי שאינו חבר |
| **אישור שעות/סיום בשתיקה מלאה לא נחתם**: אישור 191 נסגר בשרת בזמן, אבל אין לו אף אירוע בשרשרת. `planLazyApprovalSigns` חותם רק אם יש בשרשרת `mission.approve.vote`, וההסכמה של מי שהגיש אינה נחתמת ⇒ מדלגים דווקא כשאף אחד אחר לא הגיב. בשעות חסר רק התיעוד; בסיום משימה (לפי הקוד, לא הורץ) המשימה תישאר `completed` במקום `approved` | ✔ תוקן ונפרס, ואישור 191 נחתם באתר החי (1,080 אירועים): נחתם גם אישור שנפתח אחרי ה-genesis בלי שום הצבעה; `mission.approve` רק אם הסיום או הצבעה כבר בשרשרת |
| **פערי טיימר רגעיים** (132 דיווחים בהרצה, הסתדרו לבד): Strapi מחליף רשימת מקטעים בכמה פעולות בלי transaction, וקריאה באמצע מקבלת רשימה חלקית. אומת באתר החי: 13 מ-47 קריאות. אותו סיכון היה גם ב-`timerSave` וב-`flushRateChange`, שכותבים את הרשימה בחזרה | ✔ תוקן ונפרס; באתר החי 32 מ-32 קריאות מלאות, ושמירה בזמן כתיבה לא איבדה מקטע: `readSettled` (`src/lib/server/timers/settledRead.ts`) קורא שוב עד ש-`totalHours`/`isActive` מסכימים עם הרשימה |
| **"אימות נכשל" בלי רשת**: הפאנל השווה יומן שגדל מול קריאה ישנה של Strapi | ✔ תוקן ונפרס; באתר החי חזרה ל"מאומת" 3.2 שניות אחרי שהרשת חזרה: "בהמתנה" עד שיש קריאה לאורך היומן הנוכחי; חזרה לרשת מסנכרנת מיד |
| **הודעת עדכון שהולכת לאיבוד**: הודעה שהגיעה בזמן סנכרון הצטרפה אליו במקום לפתוח חדש ⇒ המכשיר מפגר עד 3 דקות ומציג "אימות נכשל" | ✔ תוקן בקוד, **לא נפרס**: `runFresh` (`src/lib/space/syncRunner.ts`) |

**האישור בשתיקה ברקמה 87** (2026-12-20): חלוקה 33 נסגרה בשרת 4 שניות אחרי המועד. החתימות
(`consensus.timeout`, `haluka.approve`) נוספו כשחבר פתח את הרקמה.

### G — גיבוי מבוזר (נפתח 2026-12-08)

**המטרה** (המשתמש, 8.12): גם כשהשרת נפל, וגם לטעינה מהירה — לקבל את רוב המידע
או את כולו מהמכשיר, ואחר כך ממכשירים אחרים. מסלולי A/F מגיעים לשם דרך השרשרת
החתומה, אבל היא מכסה רק חלק מהמידע (הסכמות, יתרות, הצבעות) ורק אחרי S2 המלא.
מסלול G מתחיל מהקצה השני: **מה שהמכשיר כבר הציג**, בלי שינוי פורמט ובלי deploy
ל-1.0b, ומשם מרחיב לעותקים שאפשר לאמת ולהעביר בין חברים.

**מה כל שלב נותן כשהשרת נפל:**

| שלב | מה נטען | מאיפה | אמון |
|---|---|---|---|
| G1 | כל מה שהדף קרא דרך `sendToSer` בצד הלקוח | המכשיר עצמו | התשובה האחרונה של השרת למשתמש הזה |
| G1b | דפים שה-load שלהם בשרת | המכשיר (service worker) | כנ"ל |
| G2 | תמונת הרקמה כולה, גם מה שהמכשיר לא ראה | השרת, כשהוא חי — ונשמר במכשיר | חתימת הפלטפורמה + חותמת זמן |
| G3 | G2 והשרשרת של חבר אחר | מכשיר של חבר ברקמה | אותה חתימה; השרשרת מאומתת כמו היום |

#### G1 — מטמון קריאה במכשיר (✔ 2026-12-08)

- **רשימת הקריאות**: `scripts/build-read-qids.mjs` → `$lib/offline/readQids.generated.js`
  (‏535 מתוך 903 qids). נכנס רק qid שהטקסט שלו `query` ואין בו `mutation` בכלל —
  תשובה שמורה של כתיבה הייתה מספרת למשתמש שמשהו נשמר כשלא. בחוץ גם כל qid שנוגע
  בטוקן, סוד, סיסמה, מפתח API, שחזור או כספת. `readQids.test.ts` מחזיק את הקובץ
  זהה למה שהסקריפט גוזר — **qid חדש ⇒ `node scripts/build-read-qids.mjs`**.
- **המדיניות** (`$lib/offline/readCachePolicy.ts`, טהור): מפתח = משתמש + qid +
  ארגומנטים ב-JSON ממוין; נשמרת רק תשובה עם `data` ובלי `errors`; מוגשת רק כשהשרת
  לא שם — fetch שזרק או 5xx (502/503/504 מ-nginx, 500 כש-Strapi נפל). **לעולם לא על
  4xx**: 401 הוא סשן שנגמר ו-403 גישה שנלקחה. TTL ‏30 יום, תקרה 20MB, תשובה מעל 2MB לא נשמרת.
- **האחסון** (`$lib/offline/readCache.ts`): ‏IndexedDB נפרד, `freemates-readcache`, כך
  שניקוי לא נוגע במפתחות או בשרשרת. **בעלים אחד**: כתיבה ראשונה של משתמש אחר מוחקת
  הכל, וקריאה של מי שאינו הבעלים מחטיאה — גם אם היציאה לא רצה. היציאה (`editBasic`)
  מנקה. כל כשל נבלע: המטמון תוספת, ודף לא נופל בגללו.
- **החיבור**: ב-`sendToSer` בלבד, בדפדפן בלבד, לא ב-`isSer`, ו-`options.cache:false`
  מכבה לקריאה אחת. החטאה מתנהגת בדיוק כמו קודם.
- **הבאנר**: `OfflineBanner` מקבל מצב שלישי (`ui.offline.cachedTitle/Body`, 6 שפות):
  "השרת לא עונה כרגע. מוצג המידע שנשמר במכשיר הזה מ-…". נעלם בקריאה הבאה שהשרת עונה עליה.
- **אומת** ב-Chrome על 5173 (משתמש מחובר): ‏/moach ו-/lev שומרים קריאות; עם `/api/send`
  חסום, `sendToSer` החזיר את העותק השמור והבאנר הוצג.

**מה G1 לא מכסה — ממצאים**:
1. **דפים שה-load שלהם בשרת** (‏`+page.server`/`+layout.server`, למשל `/moach`) לא
   עוברים ב-`sendToSer` של הדפדפן. כשה-API נופל, ה-load ב-Vercel מחזיר שגיאה. ⇒ G1b.
2. **הלב** כבר מחזיק snapshot משלו ב-localStorage (`levDataLoader`), ולכן הוא היחיד
   שנטען מיד גם היום. G1 לא נגע בו.
3. **ממצא פרטיות קיים**: ה-service worker שומר כל GET מאותו מקור — כולל
   `__data.json` של משתמש מחובר — לפי URL בלבד, ומנקה רק ב-deploy חדש. במכשיר משותף
   המשתמש הבא יכול לקבל אותו כשהרשת נופלת. ✔ נסגר ב-G1b.

#### G1b — דפים עם load בשרת (✔ 2026-12-08)

- **ה-handler** (`$lib/offline/swReadCache.ts`, בלי `$app/*`): ה-service worker רק מחבר אותו.
  ניווט (דף שלם) ו-`__data.json`: רשת קודם; כשהשרת לא שם — העותק של המשתמש.
- **"השרת לא שם" ב-`__data.json`**: SvelteKit מחזיר load שנכשל כ-**HTTP 200** עם node
  ‏`{type:'error', status}` — הסטטוס לבדו מסתיר את זה. נחשב כישלון: error בלי status
  (fetch שזרק, קריסה) או 5xx. ‏404/403/redirect עוברים כמו שהם. תשובה עם node של שגיאה
  לעולם לא נשמרת (כך עותק טוב לא נדרס בכישלון). תשובה זורמת (`text/sveltekit-data`)
  לא נשמרת.
- **בעלים**: worker לא קורא cookies, ולכן הדף מודיע (`readcache.owner`, ה-cookie `id`
  כמו ב-G1) בהפעלה, כשמתחלף worker, ולפני כל ניווט (`beforeNavigate` — כניסה עם `goto`
  מחליפה משתמש בלי reload). שם המטמון `user:<version>:<uid>`; בעלים חדש, אורח או יציאה
  מוחקים הכל. worker שהופעל מחדש קורא את הבעלים משם המטמון. עד שלא שמע — לא שומר ולא מגיש.
- **לפי deploy**: דף שמור מפנה לסקריפטים של ה-build שלו, ו-`__data.json` בנוי לפי ה-routes
  שלו — ולכן activate של worker חדש מוחק מטמוני משתמש של גרסאות קודמות. **מחיר**: מיד
  אחרי deploy אין עותקים עד שהדפים נפתחים שוב.
- **הבאנר**: ה-worker מודיע לטאב (`readcache.served`); לניווט — בתשובה להודעה הראשונה של
  הדף (`resultingClientId`), כי לפני זה אין למי לשלוח. הבאנר יורד רק כשאותו route נענה שוב
  (`readcache.fresh`) — **ממצא בבדיקה**: הורדה על כל הצלחה גרמה ל-preload של דף אחר
  להעלים אותו מיד. אותו כלל תוקן גם ב-G1: `sendToSer` מוריד רק באנר של אותו qid.
- **ממצא הפרטיות של G1 נסגר**: המטמון המשותף של ה-worker שומר עכשיו רק את ה-build ואת
  `static`; כל השאר עובר דרך מטמון המשתמש או לא נשמר. ה-activate של הגרסה הזו מוחק את
  המטמון הישן, ואיתו את מה שנשמר בו בלי מפתח.
- **אומת** ב-Chrome על 5173 עם מתג dev זמני ב-hooks (503 על `/me`, הוסר לפני ה-commit):
  טעינה מלאה של `/me` ‏⇒ הדף מהמכשיר + באנר; ניווט פנימי חזרה ל-`/me` ‏⇒ אותו דבר;
  `readcache.clear` ‏⇒ המטמון ריק וה-503 עובר כמו שהוא.

**פתוח**: load שתופס את השגיאה בעצמו ומחזיר רשימה ריקה נראה ל-worker כמו תשובה טובה — ונשמר
מעל העותק הטוב. אין דרך כללית לזהות את זה; אם יתגלה בדף מסוים, שה-load יזרוק במקום להחזיר ריק.
בפיתוח, worker חדש ממתין עד שכל טאבי 5173 נסגרים (אין `skipWaiting`, בכוונה).

#### G1c — טעינה מהירה (✔ 2026-12-08)
מדידה ב-production: כניסה לרקמה 50 מחכה ‎2.5s ל-`__data.json` של ה-layout, והדף עצמו
‎177ms. ה-`moachStore` כבר נשמר ב-localStorage, והלב כבר מצייר מ-snapshot — מה שחסר
הוא ה-layout בשרת. לכן G1c יושב ב-worker, לא ב-`sendToSer`:

- **רק בכניסה לרקמה** — `/moach/<id>` ו-`/moach/<id>/main` (`swrRouteOf`), ורק כשהמסכה
  של `x-sveltekit-invalidated` מריצה מחדש את ה-layout הראשי (ניווט). דפי הצבעה, חלוקה
  וכו' לא — שם עותק ישן מטעה.
- ה-worker מחזיר מיד את העותק (עד 7 ימים, `SWR_MAX_AGE_MS`) ושואל את השרת ברקע
  (`event.waitUntil`). אותה תשובה ⇒ שקט. תשובה אחרת ⇒ נשמרת, וה-worker שולח לטאב
  `readcache.updated` עם `app:moach:<id>` (= `moachBaseKey`).
- הדף (`swBridge` → `invalidate(key)` ב-layout הראשי) מריץ מחדש רק את ה-layout של
  הרקמה (מסכה `0010`), וה-worker עונה לריצה הזו **מהצמתים הטריים שכבר קיבל**, פעם
  אחת ותוך 15 שניות — בלי פנייה שנייה לשרת. ריצה מחדש אחרת (realtime) הולכת לשרת.
- השרת נפל מאחורי העותק ⇒ הבאנר של G1b. השרת עונה בסירוב (הוצאת מהרקמה, 403/404) ⇒
  העותק נמחק והדף רץ מחדש אל הסירוב.

אומת ב-Chrome (5173), רקמה 49: הכניסה השנייה צוירה מהמכשיר ב-‎2ms; אחרי שינוי מכוון
בעותק, תשובת השרת הגיעה ב-‎3.8s, נשלח `updated`, וריצת `0010` נענתה ב-‎1ms מהזיכרון.
**נשאר פתוח**: לחצנים ב-layout (הצבעה מהירה) חיים כמה שניות על נתון ישן עד הרענון —
הפעולה עצמה עוברת בשרת ונבדקת שם. hub ודפי `(regandnon)` עדיין לא בכניסה המהירה.

#### G2 — חבילת רקמה חתומה (✔ 2026-12-08)
**החלטות (לפי ההמלצה, אושרו "לך עם ההמלצות")**: מפתח Ed25519 חדש של הפלטפורמה,
`RIKMA_BUNDLE_SIGNING_KEY` (PKCS#8; `node scripts/gen-rikma-bundle-key.mjs`), ה-`kid`
נגזר מהמפתח הציבורי. בחבילה רק מה שכל חבר רואה בדפי הרקמה — ורשימת השדות ב-
`buildBundleBody` היא ההחלטה: פרטי הרקמה, חברים (שם ותמונה — בלי מייל ובלי שפה),
משימות פתוחות ובביצוע, משאבים, מה שממתין להצבעה, מוצרים, מכירות וחלוקות פתוחות.
טקסט עשיר נשמר כטקסט פשוט וחתוך ל-1200 תווים.

- `$lib/offline/bundle/rikmaBundle.ts` (טהור): בנייה, הבתים שנחתמים (JSON קנוני של
  SPEC_CONSENT_FORMAT §2), אימות עם אותם כללי Ed25519 קפדניים, `newerBundle`,
  `bundleAddress`.
- `GET /api/v1/rikma/:id/bundle`: לחברים בלבד, בסשן של החבר עצמו (אותן שלוש קריאות של
  דפי הרקמה); חלק שלא ענה ⇒ 503, אף פעם לא רשימה ריקה חתומה. התשובה נושאת גם את
  המפתח הציבורי — המכשיר לומד מפתח **רק מהשרת**. בלי מפתח ⇒ 404 עם `x-rikma-bundle: off`.
- `bundleStore.ts`: IndexedDB נפרד `freemates-bundles`, בעלים אחד, נמחק ביציאה; נשמרת
  רק חבילה מאומתת וחדשה מהקיימת (אין גלגול אחורה).
- ה-layout של הרקמה מבקש חבילה חדשה ברקע, לכל היותר כל 10 דקות.
- **המסך**: כשהשרת לא נותן רקמה (5xx), ‏`+error.svelte` מציג את `RikmaSnapshot` — הרקמה
  מהחבילה, מתי נחתמה, "לקריאה בלבד" — ובינתיים שואל את החברים בחדר (G3). אין חבילה ⇒
  מסך השגיאה הרגיל.

אומת ב-Chrome (5173, רקמה 49, מפתח dev ב-`.env`): החבילה (‎1.9KB, בלי שום כתובת
מייל) נשמרה עם ה-kid; עם מתג 503 זמני (הוסר) ובלי עותק ב-worker, המסך הציג את
הרקמה, החברים והמשימה בביצוע. ממצא בבדיקה: התיאור נשמר כ-HTML — עכשיו `plainText`.

#### G3 — ממכשירי החברים (✔ 2026-12-08, החבילה)
**החלטת ה-signaling (לפי ההמלצה)**: לא מוסיפים שרת. G3 עובד כשה-socket-server חי —
המקרה השכיח (Strapi הוא מה שנופל); כשכל ה-VPS נפל, המכשיר מציג את העותק שלו (G1/G2).

- `bundleRoom.ts`: יושב בחדר ה-P2P של הרקמה (אותו חדר ואותו wire של הפיילוט), מבקש
  את החבילה בכתובת קבועה (`bundleAddress` — hex של 64, כך שה-socket-server לא השתנה)
  ומקבל רק חבילה שהחתימה שלה תקפה תחת מפתח שהשרת שלו נתן, ורק אם היא חדשה יותר.
  חבר יכול למנוע, לא לזייף ולא להחזיר אחורה.
- `peer.ts`: ‏`fetchFromPeer` מקבל `verify` (חתימה במקום hash) ו-`maxBytes` (‏2MB).
- `roomRefs.ts`: הפיילוט וחדר החבילה חולקים חדר; רק המחזיק האחרון שולח `p2p:leave`.
- **כרטיס לחדר כש-Strapi נפל**: ‏`/api/v1/p2p/ticket` מקבל את החבילה החתומה כהוכחת
  חברות (חתומה כאן, הרקמה הזו, עד שבוע, החבר ברשימה) — `membershipProof.ts`. כרטיס
  שכבר בידי הטאב נשמר לשעה שלו.
- **זריעה**: כל חבר שהרקמה פתוחה אצלו ויש לו חבילה עונה לבקשות בחדר (החדר מכניס רק
  חברים; כתובת ה-IP נחשפת רק לחבר אחר באותה רקמה, וה-socket לא רואה בית אחד).

אומת ב-Chrome בדף אחד עם שני `RTCPeerConnection` אמיתיים (ב-localhost ה-socket לא
מאומת — כמו כל realtime ב-dev, אז ה-signaling עבר בצינור מקומי): חבילה כנה (‎1.9KB)
עברה ב-‎55ms ונשמרה במכשיר ריק; חבילה ששונתה נדחתה בהעברה ובחנות (`bad-signature`);
חבילה ישנה נדחתה (`not-newer`). **לא נבדק**: שני מכשירים אמיתיים דרך socket-server בפרודקשן.

#### G3b — השרשרת בין מכשירים (✔ 2026-12-08)
התלות ב-F2 הייתה שגויה: F2 הוא היומן **בשרת**; העברה בין מכשירים צריכה רק את מה שכבר
במכשירים. אותו חדר ואותו wire של החבילה:

- הבקשה (`req`) נושאת את ה-heads של המבקש (עד 8, מזהי אירוע בלבד; יותר ⇒ "שלח הכול").
  הזורע עונה ב-`computeDiff` — רק מה שמחוץ לעבר שלהם, הורים קודם — עד 2MB, עם `more`
  כשנחתך; כל חיתוך הוא קידומת שאפשר לקלוט, והמבקש שואל שוב (עד 5 סבבים).
- `replica.peerDiff` / `replica.ingestFromPeer` (`spaceStore`): אותו כלל כמו ה-relay —
  במרחב E2E רק אירועי מפתח עוברים בגלוי; כל אירוע שמגיע עובר את ה-ingest של ה-relay
  (חתימה, dedupe, commitments, שומר אירועי המפתח). חבר יכול למנוע, לא להשחיל.
- רק ברקמות שה-Space דלוק בהן (`spaceSyncEnabled`). מתי: במסך השגיאה של רקמה (אחרי
  החבילה), וכל 2 דקות בחדר — אם הסנכרון מול ה-relay נכשל, שואלים את החברים.

נבדק: טסט עם זהויות Ed25519 אמיתיות — מכשיר שנעדר משלים ממכשיר חבר ושניהם מקרינים
אותה חלוקה מאושרת; היסטוריה ארוכה עוברת בכמה תשובות חתוכות; אירוע ששונה בדרך נדחה
והכנים נקלטים. ב-Chrome, WebRTC אמיתי בדף אחד: ה-heads הגיעו לזורע והתשובה פוענחה.
**לא נבדק**: שני מכשירים אמיתיים דרך ה-socket בפרודקשן (כמו G3).

### A5 — דף ראשון מה-projection
אחרי שקריטריון היציאה של A4 מתקיים: דף אחד (הצעה: יתרות ב-split) מציג מה-
projection, עם fallback ל-Strapi כשה-Space ריק או לא מסונכרן.

---

## 5. ממתין למשתמש

| נושא | מה צריך | חוסם את |
|---|---|---|
| ממצאי A0 | ההמלצה: ה-VPS, כמו היום, עם full-pull אחרי deploy (הניתוב ל-VPS אומת בפרודקשן). לאשר | A4 |
| ~~C0~~ | ✔ מקומית 2026-11-27. נשאר רק לוודא ש-vps2 רץ על ה-image של 24 (חלק מ-F0) | — |
| ~~B5~~ | ✔ אושר 2026-11-06 ומומש (קריאה). נשאר: להדליק את `emitFormat.ts` אחרי deploy + חלון | — |
| A4 | ◐ 1,079 אירועים ברקמה 87, היתרות והחלוקה בשתיקה נבדקו. לפני רקמה פעילה: פריסת תיקון הודעת העדכון | A5 |
| ~~O-10~~ | ✔ הוכרע 2026-11-06: "לא" = יציאה מהקוורום, לא וטו; גם אחרי שיחה — רק מו"מ, לא "לא" מוחלט | — |
| שער S3 | ⏸ מחכה לדרישה אמיתית (§1.1); אחריה ההחלטה המוצרית (PLAN_serverless_p2p_data §1, תנאים א–ד) | S3, E1 |
| H1 | מה מותר להראות על הצד השני בדף האימות | פרסום H1 |
| G2 | להכניס `RIKMA_BUNDLE_SIGNING_KEY` ל-env (VPS + Vercel) — בלעדיו G2/G3 כבויים | G2, G3 |

---

## 6. יומן

> שורה לכל סשן: תאריך · ID · מה נעשה · טסטים · commit · הצעד הבא אם ◐.

- 2026-10-08 · R0 · מפרט SPEC_CONSENT_FORMAT + vectors (canonical/signatures/events/e2e); הקשחת canonical (NFC-sort, surrogate, b64url קנוני); מסקנות Rust ו-PQ בתכניות · 448 טסטים בשכבה + 14 vectors · לא בוצע commit · —
- 2026-10-29 · A0 · מיפוי ה-relay: בפרודקשן הווב הוא על ה-VPS (`VITE_API_BASE` → nginx → קונטיינר `sveltekit-api` יחיד); נמצאו פער rehydrate של אירועים גלויים (אין `spaceId` ב-`consent-event`) ובאג 413 בדחיפה אחרי restart מעל 200 אירועים ⇒ נפתחה A0b, ו-A4 תלויה בה · מסמכים בלבד, בלי שינוי קוד · commit `dist: A0` · הבא: A0b
- 2026-10-29 · A0b · `RELAY_MAX_BATCH` ב-`space/protocol.ts` (מקור יחיד ללקוח ול-route); `pushEvents`/`pushSealed` מחלקים ל-chunks בסדר ה-diff ועוצרים בכישלון הראשון; `relay/host.ts` + 503 `relay_not_on_this_host` ב-GET/POST כש-`VERCEL` מוגדר. ניתוב ה-`/api` של הדפדפן ל-`api.1lev1.com` אומת באתר החי; Preview לא נבדק (חסר אישור צוות ב-Vercel). נוסף `docs/inprogress/SPACE_RELAY_EXPLAINER.html` — הסבר לא-טכני · 442→450 בשכבה (8 חדשים ב-`pushChunked.test.ts`), 14 vectors ללא diff, check: ‏1315 שגיאות (מתחת לבסיס) ואף אחת בקבצים שנגעתי בהם · commit `dist: A0b` · הבא: A1 (או B1/B2 במסלול B)
- 2026-10-30 · A1 · `$lib/space/syncFlag.ts` (טהור: `decideSpaceSync`, `parseSpaceSyncProjects`); `(reg)/+layout.server.js` מעביר `spaceSyncProjects` מ-`SPACE_SYNC_PROJECTS` (`$env/dynamic/private`); `spaceSyncEnabled(projectId?)` קורא את `page.data` (‏`$app/state`, בלי תלות בסדר mount) וזוכר את הרשימה האחרונה; הקוראים (`shadowSign`, `SpaceProjectionShadow`, `startAutoSync`) מעבירים רקמה. **ה-env נכנס ל-Vercel, לא ל-VPS** — ה-load רץ שם. הוסר `console.log` דיבאג מ-`startAutoSync` · 450→458 (8 ב-`syncFlag.test.ts`), 14 vectors, check: ‏1315 שגיאות (ללא שינוי) ו-1286 אזהרות (מ-1287). לא נבדק בדפדפן: דורש dev server עם המשתנה וסשן מחובר מקומי · commit `dist: A1` · הבא: A3 (טלמטריה), או B1/B2
- 2026-10-30 · A1 (הפעלה) · לפי בקשת המשתמש: `SPACE_SYNC_PROJECTS` הוגדר ב-Vercel (פרויקט `1-0`, Production בלבד, plain) עם 19 רקמות הטסט מ-`hiddenProjects.ts` (`45,46,51,56,55,54,63,72,80,67,43,83,84,85,82,86,81,79,88`). זה שלב מקדים ל-A4, על רקמות טסט בלבד. **לכבות**: למחוק את המשתנה ב-Vercel ולעשות redeploy · נדחף יחד עם A1
- 2026-10-30 · A3 · `POST /api/consent/telemetry` (מחובר, 30 לדקה, ולידציה שמסירה כל שדה זר) + `SpaceProjectionShadow` שולח snapshot לכל מצב synced שונה + `scripts/space-shadow-report.mjs` שמחשב את קריטריון היציאה לכל רקמה. השורות נכנסות ל-Axiom דרך ה-VPS, ו-JSONL אופציונלי ב-`CONSENT_TELEMETRY_FILE` · 458→478 (20 ב-`server/consent/shadowTelemetry.test.ts`), 14 vectors, check:proxy ירוק, check: ‏1315/1286 ללא שינוי · commit `dist: A3` · **🧑 deploy ל-VPS** (ה-endpoint רץ שם) · הבא: A2 (הרחבת החתימות), או B1/B2
- 2026-10-30 · A2 אצווה 1 · מחזור החלוקה נחתם: `createTosplit` → `tosplit.create` (ids), `approveHaluka` → `haluka.approve` לכל העברה (סטטוס בלבד, בלי deltas), `confirmHaluka` (`kind:'receive'` בלבד) → `haluka.confirm`. **ממצא**: `User.hervachti` גלובלי למשתמש ⇒ השוואת היתרות של A3 ו-genesis של T6 משווים יתרת רקמה למספר על פני כל הרקמות; `mission.approve` לא נחתם עד החלטה (§5). `project.join` לא מתאים בלי שינוי reducer. פערי כיסוי ידועים: אישור חלוקה בשתיקה (timegrama, צד שרת) ו-`confirmHaluka` מדף `/deals` (fetch ישיר, לא `executeAction`) לא חותמים · 478→488, 14 vectors, check 1315/1286 · commit `dist: A2.1` · הבא: החלטת היתרות; אצווה 2 (`pgisha.*`, `time.tick`)
- 2026-10-30 · A2 החלטת היתרות · המשתמש הכריע: יתרה = כסף מחלוקות באותה רקמה. `rikmaSplitBalances` (שני הכללים של Strapi) + `rikmaBalancesExport` (REST, דפדוף); ה-export של genesis וההשוואה ב-`SpaceProjectionShadow` עברו ליתרה לפי רקמה; תוקנו בדרך `projectName` (נקרא משדה לא קיים) ו-`console.log` של כל תשובת Strapi. דיאגרמה נוספה ל-`SPACE_RELAY_EXPLAINER.html` (סשן הצד) · 12 טסטים חדשים, 511 בשכבה (כולל `server/haluka`), 14 vectors, check 1315/1286, check:proxy ירוק · שאילתת ה-REST לא נבדקה מול Strapi חי · commit `dist: A2 balances` · **🧑 deploy ל-VPS** (ה-export רץ שם) · הבא: אצווה 2 (`pgisha.*`, `time.tick`), ואז `mission.approve` בלי סכום
- 2026-10-30 · A2 אצווה 2 · **פגישות הוצאו מהתור** (החלטת המשתמש): הן עוברות ל-magik-meetings, יש שם שאלת אורחים בלי מפתח, וסשן אחר מעביר את ה-UI. **טיימרים נחתמים**: `timerStart`/`timerStop` → `time.tick` על `timer:<id>`, עם `order` = זמן ה-interval ו-`sessionMs` = מה שה-stop סגר. החיבור ב-`executeTimerAction` (`func/timers.js`), כי הטיימרים לא עוברים דרך `actionClient`. השוואה: `/api/consent/timers/[projectId]?ids=`, ו-`kind:'timer'` בטלמטריה, רק לטיימרים `fresh`. `strapiGet` הוצא ל-`$lib/server/consent/strapiRest`. פערי כיסוי: TimeEditor, intervals יתומים, start/stop מהשרת (בוט, MCP) · +16 טסטים (482 בשכבה, 200 ב-crypto/vault/timers), 14 vectors, check 1311/1277 (ללא שגיאות בקבצים שנגעתי), check:proxy ירוק · שאילתת `/api/timers` לא נבדקה מול Strapi חי · commit `dist: A2.2` · **🧑 deploy ל-VPS** (ה-endpoint רץ שם) · הבא: `mission.approve` בלי סכום (אצווה 3)
- 2026-10-30 · T6 תיקון (נמצא ברקמת טסט בפרודקשן) · כפתור הייסוד החזיר `verify:commitment:snapshot_upTo_not_ancestor:genesis`: `verifyCommitments` הריץ על genesis את כלל T10 (`upTo` חייב להיות אב), וזה תמיד נכשל, כי genesis הוא אירוע בלי הורים. ה-relay דחה אותו, ולכן הוא נשאר רק בדפדפן של המציע. עכשיו genesis נבדק לפי ה-state ה-inline שלו: בלי הורים, `restoreState` מצליח, וה-hash שווה ל-root. האירוע שנדחה יידחף מחדש בסנכרון הבא, דרך `computeDiff` · +4 ב-`commitment.test.ts`, ‏462 בשכבה, ה-vectors ללא diff · **🧑 deploy ל-VPS וגם ל-Vercel**, כי אותו אימות רץ גם ב-relay וגם ב-ingest של כל דפדפן
- 2026-11-06 · A2 אצווה 3 · `closeFiniapruval` → `mission.approve.vote` (כל הצבעה, על `finiapruval:<id>`, `order` = הסבב) + `mission.approve` (רק ה-yes שסוגר אישור סיום; payee, בלי `amount`). ה-action מחזיר `round`/`missionStageId`/`payee`; החיבור ב-`fiappru.svelte` (fetch ישיר). פערי כיסוי: סגירה בשתיקה, counter, שעות שמוחזקות ללקוחה · +5 ב-`s2b.test.ts` · לא נבדק בדפדפן · הבא ב-A2: הצבעות (`voteOnPendm`/… מול `addVote`), `project.amend`
- 2026-11-06 · B2 · `$lib/crypto/lowS` (‏`normalizeLowS`/`mirrorS`, BigInt על P1363); `signCanonical` מנרמל ECDSA-P256 לפני חישוב ה-id, המאמת לא השתנה. vector `ecdsa-p256-high-s-event` + `lowSSig`, נגזר מהחתימה הקפואה ולכן דטרמיניסטי. SPEC §3 + §12 (O-2 ✔) · +4 ב-`lowS.test.ts` (כולל 50 חתימות שכולן low-S), diff ב-`signatures.json` = 23 שורות תוספת בלבד, יציב בשתי הרצות
- 2026-11-06 · B1 · `spec/consent-v1/quorum.json`: 5 הצבעות חתומות, 22 מקרי quorum (לכל 7 הכללים עובר + נכשל, ועוד evidence חסר, מצביע לא זכאי, אירוע הקשר שמדולג, הצבעה חוזרת), 23 מקרי deltaCheck (כל 8 ה-kinds, completeness, `unchecked`). ה-state בקובץ = רק מה ש-`checkDeltas` קורא (`deltaStateFromJson`). **ממצא O-10**: `agreers-only` מקבל "לא" בניגוד להערה שלו; ה-vectors עוקפים את המקרה עד החלטה. SPEC §10 + §12 (O-4 ✔) · 549 בשכבה (היו 535), 19 vectors (היו 14), check: ‏1218 שגיאות (ביומן 1311; אין חדשות בקבצים שנגעתי) · commit `dist: A2.3 B1 B2` · הבא: B6 (מסלול B), או A2 (הצבעות)
- 2026-11-06 · A2 אצווה 4 · `voteOnPendm` → `pendm.vote` (הסבב מהשרת, `order` חדש בתוצאה), `voteOnDecision` → `decision.vote` (כל הסוגים חוץ מ-`saleClaim`, שכבר נחתם בנקודת הקריאה), דרך `addVoteConsentSpec` עצמו, ולכן אותה צורה ואותו dedupe. `project.amend` הוחזר כשאלה (§5): השינוי מבשיל בצד השרת, ואוצר ה-paths לא מוגדר · +4 ב-`s2b.test.ts` · לא נבדק בדפדפן
- 2026-11-06 · B6 · cache של `ProjectState` לפי heads ב-`commitment.ts` (`stateAt`, LRU); `applyEvent` אחד על ה-state של ההורים, ו-replay מלא רק כשיש התנגשות dedupe עם אב או כשאין state ב-cache. משותף רק ב-`ingestEvent` ובאימות בצד השרת, אחרי אימות החתימה · `commitmentCache.pbt.test.ts`: property על 40 DAGs + שרשרת 500 (≤2 replays מלאים), ‏555 בשכבה, 19 vectors ללא diff, check ‏1218 (ללא שינוי) · commit `dist: A2.4 B6` · הבא: C0 (🧑 Node 24) או B4 (מזהה מכשיר כטביעה), ו-A2 אחרי החלטת `project.amend`
- 2026-11-06 · A2b (תכנון) · הצעה ל-`project.amend`: רשימת paths סגורה עם ערכים מלאים, `decisionToAmend` כמקור יחיד שגם מאחד את שני המחילים בשרת, חתימה ברגע שהשינוי נכנס לתוקף (עריכה ישירה, ה-yes האחרון, ושתיקה בחתימה עצלה של `consensus.timeout`), ו-4 שלבים · מסמכים בלבד · ממתין לאישור (§5)
- 2026-11-06 · A2b P1–P2 · אוצר ה-paths (`projectAmend.ts`, SPEC §6.6, vector `rikma-settings`); **ממצא**: מפתח ה-dedupe בלי path מקפל את כל ה-amends של חבר, ולכן `order = "<path>#<decision|direct>"`; שני המחילים בשרת (`voteOnDecision`, `timegrama/decision`) אוחדו סביב `decisionToAmend` + `amendToStrapiWrite` (ב-timegrama: qid עם משתנים במקום GraphQL inline); חתימה של עריכה ישירה, הצעה + yes של המציע, וה-yes שסוגר · +13 ב-`projectAmend.test.ts`, +4 ב-`s2b.test.ts`, טסט הזהות עודכן לצורת ההחזרה. בשכבה הכל ירוק, `events.json` +493 שורות תוספת בלבד ויציב, check ‏1218, check:proxy ירוק. ב-configs נכשלים `proposeObjectArchive` (mock של `res.text`) ו-`updateTask`, שלא מייבאים שום דבר שנגעתי בו · commit `dist: A2b P1-P2` · **🧑 deploy ל-VPS** (‏`voteOnDecision`, `updateProjectDetails`; ו-timegrama, איפה שהוא רץ) · הבא: P3 (שתיקה, חתימה עצלה של `consensus.timeout`)
- 2026-11-06 · A2b P3 · שתיקה בחתימה עצלה: `/api/consent/settings/[projectId]` (חבר בלבד; ה-amend נגזר מה-Decision עצמו, בלי שדה חדש ב-Strapi; `values` רק האחרון, `address` רק כשהוא עדיין ה-slug) + `planLazySettingsSigns` (רק החדש ביותר לכל path, ורק כשאין amend מאוחר יותר) + חתימה פעם בסשן ב-`SpaceProjectionShadow` (‏`consensus.timeout` ואז `project.amend`) · +7 ב-`projectAmend.test.ts`, +5 ב-`settingsMatured.test.ts`; ‏593 בשכבה, vectors ללא diff, check ‏1218, check:proxy ירוק · REST לא נבדק מול Strapi חי, ולא בדפדפן · commit `dist: A2b P3` · **🧑 deploy ל-VPS** (ה-endpoint רץ שם) · הבא: P4 (השוואת settings מול Strapi + טלמטריה `kind:'setting'`)
- 2026-11-06 · A2b P4 · השוואת settings ב-`SpaceProjectionShadow` (רק paths שנחתמו, canonical JSON) + `kind:'setting'` בטלמטריה בלי ערכים (אינדקס path + טביעת FNV-1a); `current` ב-endpoint; הדוח מציג את שם ה-path, וטסט מקבע את העותק של `AMEND_PATHS` · +9 ב-`settingsShadow.test.ts`; ‏600 בשכבה, vectors ללא diff, check ‏1218, check:proxy ירוק · לא נבדק בדפדפן · commit `dist: A2b P4` · **A2 ✔**. הבא בתור: C0 (🧑 Node 24) או B4 (מזהה מכשיר כטביעה); פתוח מ-§5: O-10
- 2026-11-06 · B4 קריאה · `deviceId` = b64url(SHA-256(SPKI)) מתקבל בכל מאמת (שרת, לקוח, cert, reset) בלי שדה Strapi; vectors תוספת בלבד (5 אובייקטים + `deviceId` לכל מפתח), יציבים בשתי הרצות · +5 ב-`deviceId.test.ts`, +2 ב-`syncRoundtrip.test.ts` (שתי הצורות דרך ה-relay; טביעה של משתמש אחר; מבוטל), +2 ב-vectors; ‏607 בשכבה, check ‏1218, check:proxy ירוק · commit `dist: B4 read deviceId` · הבא: פליטה רק אחרי deploy + חלון; O-10 הוצג להכרעה
- 2026-11-06 · O-10 · הוכרע (המשתמש): "לא" ב-`agreers-only` = יציאה מהקוורום, לא וטו; גם אחרי שיחה — רק מו"מ. הקוד כבר כך — תוקנה ההערה ב-`quorum.ts`, ו-`SPEC_VOTING_SYSTEM` (tbd) יושר; vectors `agreers-only-no-leaves` + `-revote-no-leaves` (תוספת בלבד) · אין שינוי אימות
- 2026-11-06 · B3 · Ed25519 קפדני: A קנוני + בתת-החבורה מסדר ראשוני, S < L, R ≠ O, לפני `crypto.subtle.verify` — באימות וברישום. Node 22 לבד מקבל 5 מ-6 המקרים הפסולים (טבלה ב-SPEC §3) · `ed25519Edge` (7 שלשות, תוספת בלבד) · +12 ב-`ed25519Strict.test.ts`, +1 ב-vectors; ‏620 בשכבה, check ‏1218, check:proxy ירוק · O-1 ✔
- 2026-11-06 · B5 · מזכר bump v3 בכרטיס: `v:2` לאירוע (O-6 לפי אירוע), dedupe JSON אחיד לכל הגרסאות (O-5), `STATE_ROOT_VERSION 3` בלי `eventId` (O-3), אותו מתג כמו פליטת `deviceId` · ממתין לאישור, בלי מימוש
- 2026-11-06 · B5 מימוש (קריאה) · `v:2` (what boolean, roots ב-v3), state root v3 בלי `eventId` של הצבעות, dedupe עם escape (במקום JSON — המפתחות קפואים ב-`events.json`), מתג פליטה אחד כבוי ב-`emitFormat.ts` · `format-v2-mixed` + `shapeRejects`, תוספת בלבד · +12 ב-`formatV2.test.ts`, +4 ב-vectors; ‏636 בשכבה, check ‏1218, check:proxy ירוק · O-3/O-5/O-6 ✔ · הבא: להדליק את המתג אחרי deploy + חלון (B4+B5 יחד)
- 2026-11-06 · C0 (חלק הסוכן) + A4 runbook · `pqCapabilities.ts` (ניסיון generateKey, memo) + טסט שמדלג ב-22; ה-`Dockerfile` נשאר על 22 בכוונה (deploy נפרד). `RUNBOOK_SPACE_PILOT.md`: env בשני המקומות (Vercel ל-load, VPS ל-`deviceCosign`), genesis, דוח, אי-התאמות צפויות, כיבוי · הבא: 🧑 Node 24 מקומית → C2/C1; 🧑 בחירת רקמה ל-A4
- 2026-11-10 · F (תכנון) · נפתח מסלול F ב-[PLAN_S2_SUPPORTED_SERVER](./PLAN_S2_SUPPORTED_SERVER.md): F0–F6, הדרך המהירה ל-S2. F4 = A4 ו-F5 = A5 (אותן משימות, לא שורות חדשות). **ממצא**: ב-Axiom 10 דגימות `[space-shadow-telemetry]`, כולן מ-30.10 — ה-Space מסתנכרן רק בדף split ואיש לא נכנס, ולכן F1 קודם לפיילוט. **תיקון**: ה-`Dockerfile` כבר על `node:24-alpine` (כרטיס C0 מתאר 22); לא נבדק אם vps2 נבנה ממנו · מסמכים בלבד · לא בוצע commit · הבא: F1 (ו-F0 🧑)
- 2026-11-27 · F1 · ראו היומן ב-[PLAN_S2_SUPPORTED_SERVER](./PLAN_S2_SUPPORTED_SERVER.md) §6 · 631→638 בשכבה, vectors ללא diff, check ‏1218 · הבא: F3 אצווה 1 (ו-F0/F2 🧑)
- 2026-11-27 · F3 אצווה 1 · חלוקה שהבשילה בשתיקה נחתמת בעצלות (`consensus.timeout` + `haluka.approve`), פירוט ב-PLAN_S2_SUPPORTED_SERVER §6 · 638→650 בשכבה, vectors ללא diff, check ‏1218 · **🧑 deploy ל-VPS ול-Vercel** · הבא: F3 אצווה 2
- 2026-11-27 · F3 אצווה 2 · הצעת נגד על אישור סיום נחתמת כ-yes בסבב הבא; אישור שנסגר בשתיקה נחתם בעצלות (`consensus.timeout`, ולסיום גם `mission.approve` בלי סכום), פירוט ב-PLAN_S2_SUPPORTED_SERVER §6 · 650→663 בשכבה, vectors ללא diff, check ‏1218 · **🧑 deploy ל-VPS ול-Vercel** · הבא: F3 אצווה 3
- 2026-11-27 · F3 אצווה 3 · אישור קבלת כסף מ-`/deals` נחתם (`haluka.confirm`), חיבור ה-hook בלבד · check ‏1218 · **🧑 deploy ל-Vercel** · הבא: F3 אצווה 4 — שינוי פורמט, ממתין להחלטה
- 2026-11-27 · F3 אצווה 4 · הוכרע: אפשרות ב' — המצטרף חותם `project.join` משלו, בעצלות, אחרי genesis שהבשיל. בלי שינוי פורמט; פתוח רק מי שעזב וחזר · 669 בשכבה, vectors ללא diff, check ‏1218 · **F3 ✔** · **🧑 deploy ל-Vercel** · הבא: אין משימת סוכן פתוחה ב-F; ממתינים ל-F0/F2/F4 (🧑). במסלול B/C: C2/C1 חסומים על Node 24 מקומי
- 2026-11-27 · C0 · Node 24.22.3 מקומית (nvm, בלי להחליף ברירת מחדל); PQ זמין; השכבה ירוקה תחת 24 ותחת 22. ממצא: WebCrypto של 24 מחמיר בקצוות Ed25519, ולכן הטסט שמתעד את סביבת הריצה עבר לטבלה לפי גרסה, וגם SPEC §3 · commit `dist: C0` · **C2 נפתחה** (תלויה רק ב-C0)
- 2026-11-27 · C2 ◐ · ‏WrappedKey v2 (ECDH P-256 + ML-KEM-768, ‏`kek = HKDF(ss_ecdh ‖ ss_mlkem)`), בחירת גרסה עם downgrade רשום, הרחבת רשומת ה-KEM בלי לשנות את מפתח ה-ECDH, שכבת ה-epoch; vector `kemWrapV2` (תוספת בלבד, רק `kemCt` קפוא) · 24: ‏680 עוברים ו-2 מדולגים (ה-'בלי ML-KEM'); 22: ‏674 עוברים ו-8 מדולגים; freeze יציב בשתיהן; check ‏1218; check:proxy ירוק · commit `dist: C2` · **הבא**: 🧑 שדה `mlkemPubSpkiB64` ב-key registry (1.0b) + פרסום ב-`bootstrap`/`publish`/pairing; ‏C1 תלויה גם ב-B4 (פליטה)
- 2026-11-27 · C2 קשירה · הוכרע (המשתמש): ה-KEK קשור ל-transcript (`epk`, מפתח ה-ECDH של הנמען, `kemCt`, מפתח ה-ML-KEM של הנמען, עם קידומות אורך) כ-salt של HKDF, ה-combiner הכללי של draft-irtf-cfrg-hybrid-kems. בתוך v2, כי לא הייתה עטיפת v2 בעולם. ה-vector `kemWrapV2` השתנה (salt, kek, ct ושדה `transcript`; ה-`kemCt` הקפוא לא זז), ושאר ה-vectors בלי שינוי. בדיקה צולבת: ה-builder מחשב את ה-transcript בנפרד מ-`kem.ts` · 24: ‏681 עוברים ו-2 מדולגים, 22: ‏674 עוברים ו-9 מדולגים, freeze יציב, check ‏1218 · הבא: 🧑 שדה `mlkemPubSpkiB64` ב-key registry (1.0b)
- 2026-11-28 · C2 פרסום · `mlkemPubSpkiB64` עובר רישום → registry (‏`payload`, אין עמודה, אין שינוי ב-1.0b) → `/api/consent/keys/[userId]` → `EpochRecipient`; נשמר ב-re-register רק כל עוד מפתח ה-ECDH זהה; pairing/cert מעבירים אותו · 24: ‏556 עוברים ו-2 מדולגים ב-consent/space; check ‏1218 · הבא: ML-KEM בדפדפן (אין עדיין), קשירה ל-cert (O-9)
- 2026-12-08 · G1 · נפתח מסלול G (גיבוי מבוזר) לפי המטרה החדשה של המשתמש. מטמון קריאה במכשיר: ‏535 qids של קריאה (רשימה נגזרת + טסט freeze), ‏IndexedDB נפרד עם בעלים אחד, fallback ב-`sendToSer` על fetch שזרק / 5xx בלבד, ניקוי ביציאה, מצב שלישי ב-`OfflineBanner` (6 שפות). ממצאים: דפי load-בשרת לא מכוסים (G1b), וה-SW שומר `__data.json` בלי מפתח משתמש · +21 טסטים ב-`src/lib/offline`; בשכבה 726 עוברים (כשל אחד קיים ב-`levDataLoader`, נכשל גם בלי השינוי), check ‏764 שגיאות ואף אחת בקבצים חדשים, check:i18n/dir/proxy ירוקים · אומת ב-Chrome (5173) · **🧑 deploy ל-Vercel** (צד לקוח בלבד) · הבא: G1b
- 2026-12-08 · G1b · ה-service worker שומר דפים ו-`__data.json` לפי משתמש ולפי deploy (`$lib/offline/swReadCache`, ‏`swBridge`), מגיש אותם כשהשרת לא שם — כולל load שנכשל מאחורי HTTP 200 — ומודיע לטאב; המטמון המשותף מחזיק רק build+static (ממצא הפרטיות של G1 נסגר). ממצא בבדיקה: הבאנר ירד על כל הצלחה — עכשיו רק כשאותו route/qid נענה, גם ב-`sendToSer` · +22 טסטים ב-`src/lib/offline` (43 בסך הכל) · אומת ב-Chrome (5173) עם מתג 503 זמני שהוסר · `service-worker.js` נערך במקביל בסשן אחר (`self`→`sw`) — ה-commit מכיל רק את השינוי של G1b מעל HEAD · **🧑 deploy ל-Vercel** · הבא: G1c (טעינה מהירה) או החלטות G2
- 2026-12-08 · G1c · כניסה לרקמה מציירת מהמכשיר ושואלת את השרת ברקע (stale-while-revalidate ב-worker, `swrRouteOf` ל-`/moach/<id>` ו-`/main` בלבד); תשובה שונה ⇒ `readcache.updated` ⇒ `invalidate(app:moach:<id>)`, והריצה מחדש נענית מהצמתים הטריים בלי פנייה שנייה; סירוב ⇒ העותק נמחק · +13 טסטים (56 ב-`src/lib/offline`) · check ‏571 כמו קודם, i18n/dir/proxy/script ירוקים · אומת ב-Chrome (5173): ‎2ms במקום ~3.8s, ריצת `0010` ב-‎1ms · `service-worker.js` שוב רק השורה של G1c מעל HEAD · **🧑 deploy ל-Vercel** · הבא: החלטות G2
- 2026-12-08 · G2 · החלטות לפי ההמלצה (מפתח Ed25519 חדש, רק מה שכל חבר רואה). חבילה חתומה: `$lib/offline/bundle/` (בנייה/אימות טהורים, חנות IndexedDB בעלים-אחד, רענון ברקע מה-layout), ‏`GET /api/v1/rikma/:id/bundle`, ‏`$lib/server/rikmaBundle/signer`, ‏`scripts/gen-rikma-bundle-key.mjs`; ‏`RikmaSnapshot` במסך השגיאה של רקמה (6 שפות) · ממצא: תיאור ב-HTML ⇒ `plainText` · אומת ב-Chrome (5173) עם מתג 503 זמני שהוסר · **🧑 מפתח ב-env + deploy**
- 2026-12-08 · G3 · החבילה בין מכשירי חברים בחדר ה-P2P: כתובת קבועה, אימות חתימה במקום hash (`peer.ts` verify/maxBytes), חדר משותף עם הפיילוט (`roomRefs`), כרטיס לחדר עם החבילה כהוכחת חברות כש-Strapi נפל · signaling: בלי שרת נוסף (ההמלצה) · +25 טסטים (bundle + room), 107 ב-offline/p2p; check ‏571 כמו קודם, i18n/dir/proxy/script/ui-hebrew ירוקים · WebRTC אמיתי בדף אחד: כנה ‎55ms, מזויפת/ישנה נדחו · השרשרת → G3b אחרי F2
- 2026-12-08 · G3b · השרשרת בין מכשירי חברים באותו ערוץ: heads בבקשה (`wire.ts`, עד 8), diff חתוך ל-2MB עם `more`, `replica.peerDiff`/`ingestFromPeer` באותם כללים כמו ה-relay (E2E: רק אירועי מפתח; ingest מלא לכל אירוע) · התלות ב-F2 הוסרה — F2 הוא השרת, לא המכשירים · +5 טסטים עם חתימות אמיתיות; 251 עוברים ב-offline/p2p/space/relay; check ‏571 · WebRTC אמיתי: heads הגיעו לזורע · מסלול G גמור; לפריסה: מפתח ב-env
- 2026-12-09 · פריסה · נדחף (‎8805a8e6, Vercel READY); ב-1lev1.com: ה-worker החדש פעיל, ‏`/moach/2` נשמר ב-`user:<ver>:<uid>` וחזר מהמכשיר ב-‎4ms; `RIKMA_BUNDLE_SIGNING_KEY` הוכנס ל-Vercel ול-VPS — deploy מחדש מדליק את G2/G3/G3b
- 2026-12-09 · אימות בפרודקשן · Vercel + VPS ‏(`df1c2d11`, המפתח ב-env): החבילה מגיעה דרך הדף (ה-`/api/*` של הדפדפן עובר ל-`api.1lev1.com` — ה-VPS נחוץ), נשמרת במכשיר (‏2.8KB, בלי מיילים); כרטיס לחדר; בין שני חיבורי socket נפרדים ב-1lev1.com: peer אחד ענה, החבילה עברה ב-WebRTC ב-‎262ms ואומתה, מזויפת ⇒ `bad-signature`, רקמה אחרת ⇒ `other-rikma` · G3b בפרודקשן מחכה ל-`SPACE_SYNC_PROJECTS` (רקמה 2 לא בו) — לא הודלק לבדיקה
- 2026-12-09 · G3b בפרודקשן · `SPACE_SYNC_PROJECTS` כבר מכיל 20 רקמות טסט (נקרא מצומת ה-layout של `(reg)`); הצבעה אחת ב-43 נתנה ל-Space שני אירועים (`decision.create`, `decision.vote`, חתומים במכשיר); בין שני חיבורי socket: 2 peers ענו, השרשרת (‎930B) עברה ב-WebRTC ב-‎272ms, `syncChain` ‏answered=2 · תיקון `1ce20406`: חבילה לרקמה שאינך חבר בה ⇒ 403 ולא 503 (`wasRefused` ב-`sendReply.js`) · Vercel + VPS על `1ce20406`
- 2026-12-09 · שני מכשירים פיזיים · טלפון פתוח על רקמה 43 ו-Chrome במחשב, בלי טאבים אחרים: peer אחד (הטלפון — מועמדי host שאין למחשב) מסר את החבילה (‎2,021B, ‏420ms) ואת השרשרת (‎930B, ‏330ms) ב-WebRTC · אותה רשת ביתית (אותו NAT) — מעבר בין רשתות שונות לא נבדק · מזויף שלא מוחזק (id חדש: הצבעה שונה / nonce שונה / חתימה מזויפת) ⇒ 0 נקלטו, ה-heads לא זזו
- 2026-12-11 · A4 ◐ · המשתמש בחר את רקמה 43 (TESTT: שני חברים, אחד מהם חשבון טסט; restime ‏`feh`) לפיילוט. היא כבר ב-`SPACE_SYNC_PROJECTS` של Vercel (יומן 2026-12-09), כך שאין redeploy. **סיכון לקריטריון**: 1,000 אירועים ב-30 יום ברקמה של חבר פעיל אחד — לא סביר בלי שימוש יומי מכוון; אם הדוח לא מתקרב, להוסיף רקמה פעילה ולא להוריד את הרף · **🧑** env ב-VPS, genesis, ייצוא Axiom ל-`space-shadow-report.mjs` בכל יום בשבוע הראשון
- 2026-12-11 · A4 genesis · "1/2" אצל שני החברים = שני עולמות נפרדים, לא באג חתימה: חבר 1 על 1lev1.com (relay ב-VPS: ‏genesis ‏`dxO_eT` + הצבעה שלו), חבר 225 ב-Edge על `localhost:5173` (relay בזיכרון של שרת הפיתוח: genesis משלו ‏`WX2-b_` + הצבעה שלו). כל אחד הציע genesis כי לא ראה את של השני. **לתקן**: 225 חותם על `dxO_eT` מ-1lev1.com. **סיכון פתוח**: `genesisStatus` בוחר `snapshots.find(upTo==='genesis')` — אם שתי שרשראות genesis ייפגשו (G3b בין מכשירים, או relay שמתמלא מרפליקה של localhost) ההכרעה תלויה בסדר; צריך כלל דטרמיניסטי (למשל `compareIds` הקטן) · VPS (`sveltekit-api-a`, image ‏`8c200291`, כולל `1ce20406`): **`SPACE_SYNC_PROJECTS` לא מוגדר** — 🧑 להוסיף `43` (recreate מאפס את ה-relay שבזיכרון; הדפדפנים דוחפים מחדש)
- 2026-12-11 · A4 genesis ✔ · 225 חתם על `dxO_eT` מ-1lev1.com: ב-relay של ה-VPS 5 אירועים, הפאנל "ייסוד אושר ✓ 2/2", מאומת, synced — **הספירה של הפיילוט מתחילה היום**. ב-Vercel הדגל פעיל (הסנכרון רץ בפרודקשן); ב-VPS עדיין חסר `SPACE_SYNC_PROJECTS` (נבדק שוב ב-`docker inspect`) — משפיע רק על חתימה משותפת לטיימר מ-Telegram/MCP
- 2026-12-11 · A4 VPS · `SPACE_SYNC_PROJECTS` (אותן 20 רקמות כמו ב-Vercel, נקרא מצומת ה-layout בפרודקשן) נוסף ל-`~/api/.env` (גיבוי `.env.bak-space-20261211`); `api-switch.sh 8c200291` — מ-a ל-b בלי השבתה, health ‏5/5, scheduler ok. ה-relay התחיל ריק והתמלא מחדש מהדפדפן (5 אירועים, ‏2/2). Axiom: טלמטריה של 43 זורמת גם אחרי ההחלפה, ‏0 אי-התאמות (compared=3)
- 2026-12-11 · genesis כפול · **תיקון לשורה הקודמת**: הבחירה כבר דטרמיניסטית (`snapshots` בסדר topo, ה-reducer מייבא רק את הראשון). מה שתוקן: `genesisStatus` מעדיף genesis שהבשיל על פני genesis מוקדם שלא נחתם, כדי שמתחרה מאוחר לא יחזיר רקמה שהסכימה ל-"1/2" (תצוגה בלבד, stateRoot לא נגע) · +2 ב-`genesis.test.ts` (שני סדרי הגעה); 463 בשכבה עוברים · **פתוח**: שני genesis עם **אותו root** (אותו ייצוא — המקרה של 43) מתמזגים ל-mark אחד ב-reducer (idempotency), והקולות על השני נספרים ל-subject שאף אחד לא מציג. אם השרשרת של localhost (‏`WX2-b_`) תגיע לפרודקשן ותהיה מוקדמת ב-ts, הפאנל יחזור ל-1/2. מניעה: לנקות את ה-IndexedDB של localhost ב-Edge של 225 (שרת הפיתוח מתחבר ל-`socket.1lev1.com`, כך ש-G3b יכול לגשר). תיקון אמיתי: לספור קולות על כל genesis בעל אותו `stateRoot` כקולות על אותו תוכן — דורש לשמור את ה-id-ים שנבלעו
- 2026-12-11 · genesis זהה ✔ · הפער הפתוח מהשורה הקודמת נסגר: `snapshotCommit` שומר את ה-id של attestation זהה (אותו `upTo`+`stateRoot`) שנבלע ב-`SnapshotMark.sameAs` (סדר topo; מחוץ ל-stateRoot כמו כל ה-mark — vectors ללא diff). `markApprovals` / `isMarkMatured` ב-`compaction.ts` סופרים קולות על כל העותקים — לכל חבר הקול האחרון (ts, ואז `compareIds`); עותק שהבשיל לבד נשאר בשל. `genesisStatus` עובר דרכם. **לא שונו**: ה-tally לפי subject, ה-root, וגיזום T10 ב-`spaceStore` (עדיין לפי id — צריך רק את ה-mark עצמו) · +4 ב-`genesis.test.ts` (המקרה של 43 בשני סדרי הגעה, 2/3 לא בשל, חזרה מאוחרת גוברת); ‏504 ב-consent/space/client, ‏137 ב-offline/p2p/relay/vault (הכישלון היחיד — `READ_QIDS` — נובע מ-`qids.js` שכבר היה שונה בעץ העבודה, לא מכאן); check ‏568 (היה 571), אין שגיאות בקבצים שנגעתי · לא נפרס. ה-IndexedDB של localhost ב-Edge של 225 כבר לא מסוכן לתצוגה
- 2026-12-12 · F2 (דיסק) · ה-relay שומר יומן משלו לכל space ב-`$RELAY_STATE_DIR/<encodeURIComponent(spaceId)>.jsonl` (שורת JSON לכל פריט שהתקבל, גלוי או sealed, בסדר הקבלה; שרשרת כתיבה לכל space), ו-`relayEnsureHydrated` טוען אותו במגע הראשון אחרי אתחול — לפני המראה של sealed. בלי שינוי סכמה: ה-`consent-event` ב-Strapi לא נושא `spaceId`, ולכן הוא לא יכול לשמש לזה. שורה כפולה (שני צבעים חיים יחד ב-`api-switch.sh`) מתבטלת ב-dedupe, שורה קרועה בסוף מדולגת, כשל דיסק = relay בזיכרון כמו קודם + `[relay-disk]` בלוג. ה-epoch עדיין מתחלף בכל אתחול (הכלל של ה-cursor לא השתנה) — מה שהשתנה: ה-relay לא ריק עד שדפדפן דוחף שוב · `src/lib/server/relay/diskLog.ts` · +6 ב-`diskLog.test.ts` (אתחול מדומה עם תיקייה זמנית); ‏31 ב-relay, ‏616 ב-consent/space/offline/p2p/vault/client (הכישלון היחיד — `READ_QIDS` — מ-`qids.js` שכבר היה שונה בעץ העבודה); check ‏568 · **🧑 להדלקה**: `RELAY_STATE_DIR=/data/space-docs/relay` ב-`~/api/.env` (הווליום `api_space-docs` כבר מחובר — בלי שינוי compose) + deploy של image חדש. אחרי זה: לבדוק ש-`api-switch.sh` משאיר את רקמה 43 עם 5 אירועים בלי שאף דפדפן נכנס
- 2026-12-16 · F2 פעיל · מאז שהדפים עברו ל-VPS הדפדפן פנה ל-`/api/relay` ב-www, ו-nginx שלח אותו ל-`sveltekit-web-*`, שמסרבים (`RELAY_HOST=0`, ‏503) — ולכן שום אירוע לא הגיע ליומן. תוקן ב-1.0b (`/api/relay/` ב-www → `sveltekit-api`). נבדק: 4 אירועים של רקמה 43 נכתבו, והקובץ זהה (sha256) אחרי `api-switch.sh`; טעינה מהדיסק אחרי restart נבדקה בקונטיינר מבודד על אותו image · **הרשאות** (`1f77da30`, ממתין לפריסה): ה-relay הסתפק בקיום עוגיית `jwt`, גם מזויפת; עכשיו נדרשים `locals.uid` וחברות ברקמה של ה-space (`src/lib/server/relay/access.ts`; תשובת "כן" נשמרת 60 שניות)
- 2026-12-16 · A4 ברקמה 87 · genesis ‏2/2, ‏1,076 אירועים ברצף אחד, מצב סופי בלי אי-התאמות; שני ניתוקים הושלמו לבד. נמצא פער יתרות בחלוקה (חוסם). נסגרה גישת לא-חברים ל-`/api/consent` (קוד בלבד, ממתין לפריסה) — הפירוט בכרטיס A4
- 2026-12-17 · יתרות בחלוקה · פעולה חדשה `tosplit.settle` (SPEC §6.7): שלב אחד של חלוקה (`approved` / `received`) עם הסכומים באגורות, נספר פעם אחת לכל (חלוקה, שלב) בלי קשר לחותם; הסימון הוא `rounds` סגור, ולכן מבנה ה-state לא השתנה. `splitPhaseAmounts` הוא מקור אחד לשני הכללים, גם לייצוא וגם לחתימה. `GET /api/consent/settlements/[projectId]` (חברים בלבד), `planSettleSigns` (חלוקה שנוצרה לפני ה-genesis נחתמת רק אם החשבון משאיר תשובה אחת), `signSettledSplits` בכל פעם שהיתרות לא תואמות · `settleLazy.test.ts` חדש, vector `split-settled` (תוספת בלבד) · לא נפרס. **נשאר**: קבלת כסף דרך `transferAct` לא מסמנת את ה-haluka בשרשרת כ-`confirmed` (סטטוס בלבד, היתרה נכונה)
- 2026-12-20 · A4 ברקמה 87 · באתר החי: חלוקה 33 אושרה בשתיקה ונחתמה, קבלת הכסף הזיזה את היתרות בשני המכשירים כמו ב-Strapi, 1,079 אירועים ו-0 אי-התאמות. **נמצא**: אישור שעות שאף אחד לא הגיב עליו נסגר בשרת בלי חתימה בשרשרת (`planLazyApprovalSigns`). תוקן באותו יום (+3 ב-`approvalLazy.test.ts`), נפרס, ואישור 191 נחתם. תוקנו גם פערי הטיימרים ואזהרת השווא בנתק (נפרס, נבדק). נמצאה ותוקנה הודעת עדכון שהולכת לאיבוד בזמן סנכרון (לא נפרס)
- 2026-12-22 · סדר עדיפויות · §1.1: מסלול H (H0, H1) ראשון; הצפנת E2E ו-E1 ב-⏸ עד דרישה אמיתית. C2 סומן ✔ אחרי בדיקה בקוד; C1 לא נבנה. **נמצא**: קול על החלטה חותם על המזהה והסבב, לא על התוכן (H0, SPEC O-12) · מסמכים בלבד · הבא: H0
