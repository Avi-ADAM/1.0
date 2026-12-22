# מסלול מהיר ל-S2 — רקמה שחיה על ה-Space, והשרת לצידה כתומך

> **מה פתוח ובאיזה סדר: [PLAN_DISTRIBUTED_EXECUTION](./PLAN_DISTRIBUTED_EXECUTION.md).** המסמך
> הזה נשאר כרקע לתכנון של F5 (דפים מהשרשרת) ו-F6 (היפוך הכתיבה).

> נכתב 2026-11-10. מסלול **F** ב-[PLAN_DISTRIBUTED_EXECUTION](./PLAN_DISTRIBUTED_EXECUTION.md):
> המשימות כאן רשומות בתור שם (§3), והפרוטוקול לסשן (§0 שם) חל עליהן במלואו,
> כולל הכללים הקשיחים (freeze של vectors, שום דגל בפרודקשן, commit של הקבצים שלך בלבד).
> רקע: [PLAN_serverless_p2p_data](./PLAN_serverless_p2p_data.md) §1 (סולם ההדחה),
> [RUNBOOK_SPACE_PILOT](../done/RUNBOOK_SPACE_PILOT.md), [HANDOFF_DISTRIBUTED_DB](./HANDOFF_DISTRIBUTED_DB.md).

---

## 1. היעד

**S2**: נתוני הרקמה חיים בשרשרת החתומה אצל החברים, הדפים קוראים מה-projection
המקומי, והשרת נשאר לצידם בתפקידי תמיכה בלבד.

| נשאר בשרת התומך | יוצא ממנו |
|---|---|
| relay (תיבת דואר) + גיבוי היומן | הסמכות על מצב הרקמה |
| שעון השתיקה (timegrama) | הקריאה של דפי הרקמה |
| push, מיילים | — |
| חיפוש, שוק, התאמות (קטגוריה ג') | — |
| Strapi כ-read-model לכל מה שעוד לא עבר | — |

**מחוץ ליעד** (לא לגעת במסגרת המסלול הזה): הצפנת E2E (שער S3), WebRTC, ליבת Rust,
KEM היברידי ו-`cosig` (C1/C2), מתג `emitFormat` (B4/B5), Tauri, "קופסת החבר התורן" (S4).

## 2. איפה זה עומד (2026-11-10)

- **הקוד כמעט כולו בנוי**: חתימות shadow על רוב הפעולות (A2 ✔), relay על ה-VPS,
  reducers, genesis, טלמטריה ודוח יציאה.
- **בפועל שום דבר לא רץ.** ב-Axiom (`vps-docker`, `[space-shadow-telemetry]`) יש 10
  דגימות השוואה, כולן מ-30.10, ואפס מאז — אף שהדגל דלוק על 19 רקמות הטסט. הסיבה:
  ה-Space מסתנכרן רק מ-`SpaceProjectionShadow` בדף `/moach/<id>/split`, ואיש לא נכנס אליו.
- **לא נבדק**: האם ה-VPS החדש (vps2, מ-8.11) מריץ את ה-commits של 6.11, והאם הלוגים
  שלו מגיעים ל-Axiom.
- **תיקון למסמך התור**: ה-`Dockerfile` כבר על `node:24-alpine`; כרטיס C0 שם עדיין
  מתאר אותו כ-22.

## 3. הפערים בין "shadow" ל"שרת תומך"

1. **השרשרת לא מצטברת** — רק דף אחד מסנכרן.
2. **ה-relay שוכח את היומן הגלוי בכל restart** (A0, פער 1): ב-`consent-event` אין
   `spaceId`, ולכן אי אפשר לטעון ממנו את אירועי `project:X`. מכשיר חדש רואה Space
   ריק עד שחבר ותיק מתחבר. ב-shadow זה נסבל; כשדף קורא מה-projection — לא.
3. **פעולות שהשרת מבצע לבד לא נחתמות**: אישור חלוקה בשתיקה, סגירת אישור סיום
   בשתיקה, `counterFiniapruval`, `confirmHaluka` מדף `/deals` (fetch ישיר),
   `project.join` (ה-reducer מוסיף את `ev.actor`, אבל ה-action רץ אצל המאשר).
4. **אף דף לא קורא מה-projection** (A5).
5. **כיוון הכתיבה הפוך**: קודם Strapi ואז חתימה. S2 מלא = האירוע החתום ראשון,
   והשרת מממש אותו ל-Strapi. אין לזה תכנון.

## 4. השלבים

מקרא כמו בתור: 🧑 = דורש את המשתמש (deploy / env / החלטה).

| ID | משימה | גודל | תלוי ב- |
|---|---|---|---|
| F0 | אימות סביבה: vps2 מריץ את קוד 6.11, env, לוגים ל-Axiom | S | — 🧑 |
| F1 | סנכרון ה-Space בכל דפי הרקמה ✔ (27.11) | M | — |
| F2 | התמדת היומן הגלוי ב-relay | M | — (🧑 deploy 1.0b) |
| F3 | חתימה על מה שהשרת מבשיל לבד — באצוות ✔ (27.11) | L | F1 |
| F4 | פיילוט על רקמה אמיתית = A4 | — | F0, F1 🧑 |
| F5 | דפים קוראים מה-projection = A5, ואחריו דף אחר דף | M לדף | F2, F4 |
| F6 | היפוך הכתיבה + אכיפת חתימות | L+ | F5; תכנון מאושר 🧑 |

F1–F3 רצים כבר עכשיו על רקמות הטסט, במקביל ל-F4.

### F0 — אימות סביבה 🧑
**למה**: כל השאר נמדד דרך ה-VPS, והוא הוחלף ב-8.11.
**צעדים**: (א) ב-vps2: ה-image של `sveltekit-api` נבנה מ-commit שכולל את `19898be8`
ומעלה; (ב) `SPACE_SYNC_PROJECTS` מוגדר ב-env של הקונטיינר (נחוץ ל-`deviceCosign`),
בנוסף ל-Vercel; (ג) חבר ברקמת טסט פותח `/moach/<id>/split`, הפאנל מראה `synced`,
ותוך דקות מופיעה שורת `[space-shadow-telemetry]` ב-Axiom.
**קבלה**: שורה טרייה ב-Axiom. אם לא — לתקן את משלוח הלוגים לפני כל דבר אחר.

### F1 — סנכרון בכל דפי הרקמה
**למה**: פער 1. בלי זה אין אירועים, אין השוואות, והפיילוט לא סופר.
**צעדים**: להוציא מ-`SpaceProjectionShadow.svelte` את הלוגיקה שאינה תצוגה (פתיחת
הרפליקה, `startAutoSync`, ההשוואה מול ה-exports, שליחת הטלמטריה, החתימה העצלה של
ההגדרות) למודול ב-`$lib/client/`, ולהפעיל אותו מה-layout של
`(reg)/moach/[projectId]` כש-`spaceSyncEnabled(projectId)`. הפאנל ב-split נשאר
כתצוגה של אותו מצב — לא מופע שני. genesis: כשהרקמה ברשימה ואין עדיין genesis,
הודעה קטנה ב-layout שמובילה לפאנל (טקסט דרך `$t()`, בחמש השפות).
**להיזהר**: רפליקה אחת לכל רקמה לכל טאב; לא להוסיף `setInterval` (השעון המשותף);
ההשוואה רצה רק כשהרפליקה `synced` ורק כשנתוני Strapi שייכים לאותו גודל לוג — כמו היום.
**קבלה**: טסט יחידה למודול (מופעל/כבוי לפי הדגל, snapshot נשלח פעם אחת); בדפדפן
(5173): כניסה לדף כלשהו של רקמת טסט ⇒ בקשת relay ב-Network. בלי הדגל — אפס בקשות.

### F2 — התמדת היומן הגלוי
**למה**: פער 2. זה מה שהופך את השרת מ"מראה" ל"גיבוי": מכשיר חדש מקבל את כל
השרשרת גם כשאף חבר לא מחובר.
**צעדים**: (א) 1.0b: שדה `spaceId` (string, אינדקס) ב-`consent-event` 🧑 deploy;
(ב) `consentStore` כותב אותו בכל אירוע שנכנס דרך ה-relay; (ג) `relayEnsureHydrated`
טוען גם אירועים גלויים לפי `spaceId`, עצלה ובדפדוף, כמו מעטפות T3; (ד) backfill
חד-פעמי לאירועים קיימים — סקריפט שמסיק `spaceId` מה-subject, או ויתור מתועד
(הרפליקות ידחפו מחדש).
**להיזהר**: ה-API token צריך הרשאה לשדה (הזיכרון על שתי ההרשאות); אין סינון על
שדה private; אירוע נטען מהמראה עובר אימות חתימה כמו אירוע שנדחף.
**קבלה**: טסט ב-`src/lib/server/relay`: push → איפוס היומן בזיכרון → pull ממכשיר
ריק מחזיר הכל, באותו סדר; `syncRoundtrip.test.ts` ירוק.

### F3 — חתימה על מה שהשרת מבשיל לבד
**למה**: פער 3. כל אחד מאלה הוא אי-התאמה קבועה בדוח.
**הדפוס**: החתימה העצלה של A2b P3 — endpoint שמחזיר מה הבשיל, `plan…` טהור שמחליט
מה לחתום, `consensus.timeout` ואחריו אירוע התוצאה, פעם בסשן אחרי `synced`. **לא**
להרחיב את `judgeCosignRequest` (ראו האזהרה בכרטיס הטיימרים).

| אצווה | מה | הערה |
|---|---|---|
| 1 ✔ | אישור חלוקה בשתיקה → `consensus.timeout` + `haluka.approve` | סטטוס בלבד, כמו אצווה 1 של A2. גם חלוקה שנסגרה בהצבעה בלי חתימה של הלקוח |
| 2 ✔ | סגירת אישור סיום בשתיקה → `consensus.timeout` + `mission.approve`; `counterFiniapruval` → הצבעה בסבב הבא | בלי `amount`. אישור שעות מקבל רק את ה-timeout |
| 3 ✔ | `confirmHaluka` מ-`/deals` | רק חיבור ה-hook; ה-spec קיים |
| 4 ✔ | `project.join` — ~~`predicate.member` ב-reducer~~ **אפשרות ב' (הוכרע 27.11)**: המצטרף חותם בעצמו, בעצלות | **בלי שינוי פורמט**. פתוח: חבר שעזב וחזר (מפתח ה-dedupe מקפל את ההצטרפות החדשה לישנה) — דורש את אפשרות א' |
| 5 ✔ | הכסף של חלוקה → `tosplit.settle` (SPEC §6.7), בכל דרך שבה השרת סגר אותה | פעולה חדשה, בלי שינוי במבנה ה-state. נחתם כשהיתרות לא תואמות, לא פעם בסשן |

**קבלה לכל אצווה**: טסט שמריץ את האירוע דרך `project()` ובודק state; vectors ללא
diff בקיים; עדכון הטבלה כאן.

### F4 — פיילוט על רקמה אמיתית 🧑
זו A4, לפי ה-runbook. **החלטה פתוחה**: הקריטריון הוא 30 יום וגם 1,000 אירועים.
ההצעה: ברקמות הטסט 14 יום נקיים מספיקים כדי להתחיל את F5 (שנשאר עם fallback),
ו-30 הימים נשמרים לרקמה האמיתית.

### F5 — דפים קוראים מה-projection
זו A5 (יתרות ב-split, עם fallback ל-Strapi כשה-Space ריק או לא מסונכרן), ואחריה
דף אחר דף לפי כיסוי ה-reducers: הצבעות, טיימרים, הגדרות. כל דף: מקור אחד נבחר
במקום אחד (`synced` + genesis מאושר ⇒ projection, אחרת Strapi), וסימון גלוי למפתחים
מאיזה מקור הדף נטען.

### F6 — היפוך הכתיבה 🧑
**לא להתחיל בלי תכנון מאושר.** השאלות שהתכנון צריך לענות: איפה רץ ה-materializer
(ב-relay, אחרי אימות, דרך ה-action configs הקיימים?); מה קורה לאירוע תקף
ש-Strapi דוחה; איך נמנעת כתיבה כפולה בזמן המעבר (action שכותב + אירוע שמתממש);
ומתי `CONSENT_MIRROR` עובר מ-shadow לאכיפה. ראו
[PLAN_action_migration_vs_p2p](./PLAN_action_migration_vs_p2p.md) §6.

## 5. ממתין למשתמש

| נושא | מה צריך | חוסם את |
|---|---|---|
| F0 | אימות vps2 + env + Axiom | F4, וכל מדידה |
| F2 | deploy של 1.0b עם `spaceId` | F5 |
| F4 | בחירת רקמה; הכרעה על קיצור הקריטריון | F5 |
| F6 | אישור תכנון | F6 |

## 6. יומן

- 2026-11-10 · תכנון · המסמך נכתב אחרי מעבר על התכניות והקוד; ממצא Axiom (10 דגימות, כולן 30.10) · בלי שינוי קוד · הבא: F1
- 2026-11-27 · F1 · `$lib/client/spaceShadow.svelte.ts`: סשן אחד לכל רקמה לכל טאב (ספירת הפניות, `SvelteMap` כדי שהפאנל יראה אותו גם אם ה-effect של ה-layout רץ אחריו). הוא מריץ hydrate, `startAutoSync` (בלי interval חדש), חתימה עצלה של ההגדרות, קריאה מחדש של Strapi כשהיומן המסונכרן גדל (תשובה מאוחרת של יומן ישן לא דורסת), וטלמטריה רק כש-`strapiForEvents === eventCount`. ההשוואה עברה כמו שהיא ל-`$lib/consent/shadowCompare.ts`. ה-layout של `moach/[projectId]` מחזיק את הסשן (`acquireSpaceShadow` ב-untrack, כדי שניווט לא ישחרר וייצור אותו מחדש), ומציג הודעה קטנה (`moach.space.*`, 5 שפות) כשהשרשרת `synced` ואין genesis, חוץ מבדף split. `SpaceProjectionShadow` הוא עכשיו תצוגה בלבד של אותו סשן (עם `id="space-genesis"`) · +4 ב-`spaceShadow.svelte.test.ts`, +3 ב-`shadowCompare.test.ts`; ‏638 בשכבה (היו 631), vectors ללא diff, check ‏1218 (ללא שינוי), check:i18n ו-check:dir ירוקים · **בדפדפן (5173, רקמה 51, override מקומי)**: בדף `main` יש `GET /api/relay/project:51?since=0` ו-`/api/consent/settings/51`, והודעת ה-genesis מופיעה; ב-split הפאנל מראה `synced` בלי הודעה; בלי ה-override אין אף בקשת relay ואין הודעה. ההשוואה עצמה לא נבדקה בדפדפן, כי היומן המקומי ריק · הבא: F3 אצווה 1 (אישור חלוקה בשתיקה). 🧑 כדי שזה ימדוד בפרודקשן: deploy ל-Vercel, ו-F0
- 2026-11-27 · F3 אצווה 1 · `GET /api/consent/splits/[projectId]` (חבר בלבד; `$lib/server/consent/splitsMatured`: ‏Tosplit עם `finished`, החלוקות `ushar`, הסבב הסוגר = ה-`order` הגבוה בהצבעות, ו-yes נספר רק בו) + `planLazySplitSigns` הטהור (`$lib/consent/specs/splitLazy`: מדלג על חלוקה שאין לה `tosplit.create` בשרשרת, `consensus.timeout` על ה-tosplit רק בשתיקה עם שעון, `haluka.approve` רק להעברה שנוצרה בשרשרת ולא אושרה) + `signMaturedSplits` פעם בסשן מתוך הסשן של F1. **בלי שינוי פורמט**: שתי הפעולות וה-reducers קיימים. ה-tosplit עצמו לא מסומן `approved` בשתיקה (ה-reducer סופר רק הצבעות), וזה פתוח ל-F5 · +5 ב-`splitsMatured.test.ts`, +5 ב-`splitLazy.test.ts` (כולל קבלה דרך `project()`: ההעברות עוברות ל-approved, היתרות לא זזות, וחבר שני לא חותם שוב), +2 ב-`splitsLazySign.test.ts`; ‏650 בשכבה, vectors ללא diff, check ‏1218, check:proxy ירוק · ה-endpoint נבדק מול Strapi החי דרך 5173: 200 לחבר, 403 למי שלא, וברקמות 45/46/54 יש חלוקות שהבשילו בשתיקה (17, 26, 28). החתימה עצמה לא נבדקה בדפדפן · **🧑 deploy ל-VPS** (ה-endpoint רץ שם) **ול-Vercel** (הלקוח) · הבא: F3 אצווה 2 (סגירת אישור סיום בשתיקה, `counterFiniapruval`)
- 2026-11-27 · F3 אצווה 2 · (א) **counter**: ‏`counterFiniapruval` ברשימת ה-registry ⇒ `mission.approve.vote` עם yes בסבב החדש (`order` מהתוצאה) ו-`why` = ‏`encodeCounter(from→hours | note)`, בדיוק המחרוזת ש-Strapi שמר; החיבור ב-`fiappru.svelte` (fetch ישיר, כמו ה-close). (ב) **שתיקה**: `GET /api/consent/approvals/[projectId]` (חבר בלבד; `$lib/server/consent/approvalsMatured`: ‏Finiapruval עם `archived`, סינון דרך `mesimabetahalich.project`; הסבב, ה-yes וסוג האישור נקראים מ-`$lib/finiapruval/rounds` ו-`kind`, אותם כללים כמו ה-action; שעות שמוחזקות ללקוחה לא מסומנות `archived` ולכן לא נחתמות) + `planLazyApprovalSigns` (`$lib/consent/specs/approvalLazy`: רק אישור שיש לו `mission.approve.vote` בשרשרת, כדי לא לשתול mission stub; ‏timeout רק בשתיקה עם שעון; ‏`mission.approve` רק לאישור **סיום**, עם payee ו-`finiapruvalId`, בלי `amount`). צד הלקוח אוחד ל-`createLazySigner` (`$lib/client/lazySign.ts`) שמשמש גם את החלוקות; `projectMembersQuery` משותף לשני ה-endpoints. **בלי שינוי פורמט** · +3 ב-`s2b.test.ts`, +5 ב-`approvalsMatured.test.ts`, +4 ב-`approvalLazy.test.ts` (קבלה דרך `project()`: המשימה approved, ה-payee חבר, יתרות לא זזות, ואין חתימה שנייה), +1 ב-`splitsLazySign.test.ts`; ‏663 בשכבה, vectors ללא diff, check ‏1218, check:proxy ירוק · ה-endpoint נבדק מול Strapi החי: ברקמות 45/46/54 יש 11 אישורים סגורים, 10 מהם בשתיקה, שעות וסיום מזוהים נכון; 403 למי שלא חבר. החתימה עצמה לא נבדקה בדפדפן · **🧑 deploy ל-VPS** (ה-endpoint) **ול-Vercel** · הבא: F3 אצווה 3 (`confirmHaluka` מ-`/deals`)
- 2026-11-27 · F3 אצווה 3 · `confirmTransfer` ב-`deals/[id]/+page.svelte` קורא ל-`shadowSignForAction('confirmHaluka', …)` אחרי הצלחה (הדף שולח ל-`/api/action` בעצמו ולכן לא עבר ב-hook של `actionClient`). רק שם, ולא ב-`runAction` הכללי, כדי לא להתחיל לחתום בשקט על פעולות אחרות בדף. ה-spec והטסטים קיימים (כולל `projectId` ריק ⇒ מראה); ה-`projectId` מגיע מה-tosplit (`splitCarriage`), ולכן בדרך כלל קיים · check ‏1218, ‏39 ב-`s2b.test.ts` · לא נבדק בדפדפן: לחיצה היא כתיבה אמיתית על מצב כסף · **🧑 deploy ל-Vercel** · הבא: F3 אצווה 4 (`project.join`) — **שינוי פורמט, עוצרים ושואלים**
- 2026-11-27 · F3 אצווה 4 · **הכרעה (המשתמש): אפשרות ב'** — לא `predicate.member`, אלא המצטרף חותם `project.join` משלו. `planLazyJoin` (`$lib/consent/specs/joinLazy`) חותם רק כש: השרת מונה אותו כחבר (`memberIds` מה-layout של moach, שמחזיר 403 למי שלא), ה-genesis הבשיל (לפניו ה-genesis עצמו מייבא את כל החברים), השרשרת לא מונה אותו, ואין לו `project.join` קודם ברקמה. פעם בסשן, מתוך הסשן של F1 (`acquireSpaceShadow(projectId, { memberIds })`). **פתוח**: מי שעזב וחזר — מפתח ה-dedupe (`actor|project:<id>|project.join|0`) יקפל את ההצטרפות החדשה לישנה; זה דורש את אפשרות א'. ה-policy מבקש QuorumProof, וב-`available` היעדרו אזהרה (כמו `mission.approve`) · +4 ב-`joinLazy.test.ts` (כולל קבלה דרך `project()`: החותם, כלומר המצטרף, נכנס לחברים), +2 ב-`spaceShadow.svelte.test.ts`; ‏669 בשכבה, vectors ללא diff, check ‏1218, check:proxy ירוק · בדפדפן (51, override): relay, ושלושת החותמים העצלים קוראים את ה-endpoints שלהם (200), ואין join כי אין genesis · **F3 ✔** · **🧑 deploy ל-Vercel** · הבא: F2 (🧑 deploy 1.0b) ו-F0/F4 (🧑); בלי עבודת סוכן פתוחה במסלול F עד אז
