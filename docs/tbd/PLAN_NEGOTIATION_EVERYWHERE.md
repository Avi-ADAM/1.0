# אסטרטגיה: מו"מ מובנה בכל מקום שעדיין יש בו "לא"

> מצב: **tbd**, מסמך אסטרטגי. נכתב 2026-11-30.
> נקרא לפני: `CLAUDE.md` §"Consent & decisions", `docs/inprogress/PLAN_NEGOTIATION_POLARITY.md`,
> `docs/tbd/PLAN_DEADLOCK_PREVENTION.md`, `docs/done/PLAN_OBJECT_ARCHIVAL.md`.

---

## 0. תקציר

עקרון העל של הפלטפורמה: **אין "לא" מוחלט.** על כל דבר שדורש הסכמה של מישהו אחר עונים ב**אישור**,
ב**שיחה** או ב**הצעה נגדית**, ושתיקה עד סוף ה-`restime` מאשרת את הגרסה שעל השולחן.

היום העיקרון מיושם עד הסוף רק בחלק מהזרימות: מכירה (`saleClaim`), ארכוב/עריכה, מלגה, מבצעים, אישור שעות,
מועמדויות, הצעות בקונסיירז' ועוד. בכל שאר המקומות עדיין יש **כפתור "לא" אדום** (`what:false`), והוא
**סוגר את השעון בלי להחיל כלום**. ההצעה פשוט מתה, ולמי שהתנגד אין דרך לומר "כן, אבל ככה".

הכיוון המוצע הוא **מנוע סבבים גנרי אחד** לכל ה-`Decision`-ים הפשוטים, שבנוי על אותו דפוס שכבר הוכיח את
עצמו (`vots.order` = סבב, "הגרסה העומדת", הצעה נגדית פותחת סבב חדש ומאפסת את השעון). בתוכו, "לא" הופך
ל**התנגדות לסבב** שמחייבת הצעה נגדית או שיחה, ולעולם לא סוגרת את ההחלטה.

---

## 1. מפת המצב: איפה יש מו"מ ואיפה אין

### 1.1 מה שכבר עובד, ואפשר להעתיק ממנו

| זרימה | איפה | מה עושה "לא" |
|---|---|---|
| `saleClaim` (מחזיק הכסף) | `counterSaleClaim.ts`, `negom` | אין "לא". רק "לחדד", סבב חדש |
| `archiveObject` / `editObject` | `counterObjectChange.ts`, `negoarch` | הצעה נגדית `keep`/`archive` |
| `stipendPledge` / `stipendProgram` | `counterStipendTerms.ts`, `negostip` | הצעה נגדית על תנאים |
| `promotion` / `promoPolicy` | `negopromo`, `signPromoDecision` | סבבים |
| `rikmaStake` | `rikmaStake.ts` | סבבים ושתי רקמות |
| `fulfillmentRule` | `server/fulfillment/consent.ts` | עריכה = סבב, ונשאל יכול להשהות |
| `dealReceipt` | `server/deal/receipt.ts` | "מה חסר" = סבב שעוצר את השעון |
| `Finiapruval` (שעות) | `counterFiniapruval.ts`, `finiapruval/rounds.ts` | הצעה נגדית של שעות, 0 כולל |
| Ask / Askm / Maap (מועמדות) | `counterOnAsk*`, `candidateCounterOnAsk*`, `negoGate.ts` | "לא" מוחזק רק נגד הסבב הנוכחי |
| pendm / pmash | `submitNegoMission/Mash`, `negoM.svelte` | מו"מ ליד הכפתור האדום |
| הצעות משאלה | `counterRatsonProposal.ts`, `hideRatsonProposal.ts` | נגדית, או הסתרה במקום דחייה |
| עריכת עסקה ומתכון | `counterDealEdit.ts`, `counterDealRecipe.ts` | הלקוחה מציעה גרסה משלה |
| `splitRule` | `counterSplitRule` ב-`splitSchedule.ts` | סבב חדש. **אבל** ראו 1.2 |
| `playbook` | `playbooks.ts` | הצעה חדשה מחליפה את הקודמת. **אבל** ראו 1.2 |

### 1.2 הפער המרכזי: `Decision` "פשוט", כן/לא בלבד

נוצרים ב-`updateProjectDetails.ts`, `proposeRikmaIdentity.ts` ו-`events.ts`. מבשילים ב-
`src/routes/api/timegrama/decision.svelte:440`:

```js
const hasOk = vots.some((v) => v.what === true);
const hasNo = vots.some((v) => v.what === false);
if (hasOk && !hasNo) await applyDecisionKind(id, a);
return markDone();          // ← "לא" אחד = ההחלטה מתה, בלי שום מוצא
```

ובכרטיס (`lev/cards/hachlata.svelte:1140`) מופיע כפתור `<No />` אדום לכל kind שאינו `saleClaim`/`askwants`.

| kind | מה משתנה | אופי הערך | איך נראית הצעה נגדית טבעית |
|---|---|---|---|
| `name` | שם הרקמה | טקסט קצר | שם חלופי |
| `pubdes` | **תיאור ציבורי** | טקסט ארוך | נוסח חלופי, או עריכה על גבי ההצעה (diff) |
| `prides` | תיאור פנימי (`descripFor`) | טקסט ארוך | כנ"ל |
| `newFlink` / `newWlink` | קישורי פייסבוק/אתר | URL | קישור אחר, או "להשאיר את הקיים" |
| `timtoM` | **`restime` עצמו** | enum / משך | משך אחר (יש לזה קוטביות, ראו §4) |
| `pic` | לוגו | קובץ | תמונה חלופית |
| `codeLicense` | רישיון ושנים עד פתיחה | enum + מספר | רישיון אחר / מספר שנים אחר |
| `vallueadd` / `vallueles` | ערכים | קבוצה (diff) | תת-קבוצה ("כן ל-2 מתוך 3") |
| `address` / `look` | כתובת ומראה הדף | slug / JSON | slug אחר / מראה אחר |
| `event` | פרסום אירוע | אובייקט | תאריך/תוכן אחר |
| `splitRule` | חוק החלוקה | JSON | **יש** `counterSplitRule`, אבל כפתור ה"לא" הגנרי עדיין הורג אותו |
| `playbook` | ספר הנהלים | טקסט | **יש** החלפה, אבל ה"לא" עדיין הורג |

> **סכמה כבר הכינה מקום:** ל-`Decision` יש `negodes` (`ComponentProjectsNegodes { des }`), רכיב שאף קוד
> לא משתמש בו. זה שריד של כוונה מוקדמת לנהל מו"מ על תיאור.

### 1.3 עוד מקומות עם "לא" שסוגר

| זרימה | איפה | מה קורה | הערה |
|---|---|---|---|
| **חלוקת רווחים** (`tosplit`) | `halukaask.svelte`, `timegrama/tosplit.svelte:106` | `what:false` סוגר את השעון | קיים רק `counterTosplitDate`, על התאריך. **על הסכומים אין הצעה נגדית** |
| **אישור קבלת כסף** (`haluka`) | `didigetCard.svelte` | אין "לא", אבל גם אין "לא קיבלתי": רק אישור או שיחה. (ה-`what:false` הגולמי שהיה ב-`didiget.svelte` היה קוד מת ונמחק) | "לא קיבלתי" צריך להיות **הצעה נגדית של סכום 0**. ההעברה עצמה (שעון, איחור, חלקי, מחלוקת): [PLAN_MONEY_TRANSFER_CONSENT.md](./PLAN_MONEY_TRANSFER_CONSENT.md) |
| **בקשת מוצר** (`sheirutpend`) | `rejectSheirutpend.ts`, `timegrama/sheirutpend.svelte:111` | דחייה, והתנגדות סוגרת | לקוח מבקש ורקמה דוחה. זה בדיוק המקום ל"כן, אבל במחיר/מועד אחר" |
| **דחיית מועמד** | `declineMissionRequest.ts` (`OpenMission.declined`) | המועמד מסומן כנדחה | צריך להפוך להצעה נגדית או להסתרה בסגנון `hideRatsonProposal` |
| **דחיית הצעת משאב** | `declineSpForMashaabim.ts` (`Sp.declinedm`) | ההצעה נדחית | כנ"ל |
| **Askm ברקמה של אחד** | `declineAskmRequest.ts` | ארכוב מיידי | ברקמה גדולה זה כבר מתוקן (`voteOnAskm`). כאן נשאר וטו |
| **דחיית הצעה בקונסיירז'** | `rejectRatsonProposal.ts` | `rejected` | כבר יש `hide`. צריך לוודא שאין UI שעדיין קורא ל-reject |
| **אישור מוצר למכירה** | `approveMatanot.ts` | מתג ידני, בלי הצבעה | "MVP". מוצר חדש צריך לעבור הסכמה כמו כל אובייקט |
| **פגישה** | `approveMeeting.ts` | אישור בלבד | אין זמן חלופי. מו"מ על מועד הוא הטבעי ביותר |

### 1.4 "לא" לגיטימי, ריבוני, ונשאר

אלה לא וטו על מישהו אחר. הן ויתור על **התחייבות שלי**, וזה ה"לא" היחיד שהמודל מתיר:

`declineOpenMission` (לא מעניין אותי), `withdrawCandidacy`, `cancelResourceBooking`, `withdrawFromRule`,
`declineWishOffer` (ספק שלא רוצה לקבל הזמנה), ו-`dismissSelfNomination` (הסרת הצעה חיצונית, שהוגדרה במפורש
ככזו). **ההבחנה הזו צריכה להיכתב כחוק**: "לא" מותר רק כשהוא חל על המחויבות של האומר עצמו.

---

## 2. אבחנה: למה זה קורה

1. **כל kind עם רכיב מו"מ משלו.** `negom`, `negoarch`, `negostip`, `negopromo`, `negodes`, ועוד שדה `new*` לכל
   kind פשוט. להוסיף מו"מ ל-kind חדש עולה רכיב Strapi, deploy של 1.0b, counter action, ענף ב-
   `voteOnDecision` וענף ב-timegrama. לכן ה-kinds הזולים נשארו בכן/לא.
2. **שני הגיונות הבשלה.** הבשלה לפי סבב (`standingOrder`) מול `hasNo` גלובלי. ה-kinds הפשוטים נפלו לשני.
3. **הכרטיס הגנרי (`hachlata.svelte`) מכיר רק `saleClaim`** כ-kind שיש לו "חדד". לכל השאר הוא מציג "לא".
4. **קוד מורשת** כתב `what:false` ישירות ל-GraphQL, בלי Action System (`didiget.svelte`; התברר כקוד מת ונמחק 2026-11-30).

---

## 3. הכיוון: מנוע סבבים גנרי אחד ("Proposal Rounds")

### 3.1 העיקרון

כל `Decision` הוא **רצף גרסאות**. לכל גרסה יש סבב (`order`), מחבר, תנאים (`terms`) ונימוק. הצבעה שייכת
לסבב. רק **הגרסה העומדת** (הסבב הגבוה) יכולה להבשיל, בשני מסלולים: כל מי שצריך חתם, או שה-`restime` עבר.
זה בדיוק מה ש-`archiveObject` ו-`stipend` כבר עושים. ההצעה היא להוציא את זה ממימושים נפרדים למודול אחד.

### 3.2 שלוש תשובות, ולא יותר

| כפתור | מה נכתב | השפעה על השעון |
|---|---|---|
| **מאשר/ת** | `vots{what:true, order:L}` | אם כולם חתמו, מוחל מיד |
| **בואו נדבר** | פתיחת/הצטרפות ל-`forums` של ההחלטה (קיים, `ensureVoteForum`) | **לא** עוצר את השעון. שיחה איננה הצבעה |
| **מציע/ה גרסה אחרת** | סבב `L+1` עם `terms` חדשים וחתימת המציע | מאפס את השעון |

**ומה עם מי שבאמת לא רוצה, ואין לו גרסה אחרת?** לכל kind יש **גרסת "השאר כמו שזה"**, וזו הצעה נגדית
לגיטימית: לתיאור זה "התיאור הנוכחי", לערכים זו "קבוצה ריקה של שינויים", לרישיון "הרישיון הקיים". הדבר מקביל
ל-"קיבלתי 0" בכסף ול-`mode:'keep'` בארכוב. היא **לא** וטו: היא גרסה, והרקמה יכולה לאשר אותה, לתת לה להבשיל
בשתיקה או להציע גרסה שלישית. בכרטיס היא יכולה להיות כפתור מקוצר ("להשאיר כמו היום"), אבל מאחוריו עומד סבב.

כך כפתור ה-`<No />` נעלם מ-`hachlata.svelte`, ו-`what:false` מפסיק להיווצר בקוד חדש.

### 3.3 מודל נתונים

**אפשרות A (מומלצת): שדה JSON אחד `Decision.rounds`**

```ts
type Round<T> = { order: number; by: string; at: string; terms: T; why?: string; mode?: 'change' | 'keep' };
```

- שדה אחד ב-1.0b לכל ה-kinds הפשוטים, בלי רכיב חדש לכל kind.
- סבב 1 = הערכים שב-`new*` הקיימים, ונקרא מהם כשאין עדיין `rounds` (legacy).
- `vots` נשאר כמו שהוא, עם `order`. זה כבר מקור האמת לחתימות בכל המנגנונים.
- `negodes` יוצא משימוש באופן רשמי, או מוסב אם רוצים להשאיר רכיב טיפוסי.

אפשרות B, רכיב טיפוסי לכל kind, יקרה ואיטית יותר. היא שווה רק ל-kinds עם הרבה שדות מספריים (מלגה, מבצע),
ושם היא כבר קיימת.

### 3.4 קוד: מודול טהור אחד ו-registry של kinds

```
src/lib/decision/rounds.ts          // טהור: standingRound, standingTerms, signersOf, roundComplete, diff
src/lib/decision/kinds/*.ts         // לכל kind: termsSchema, normalize, diff(a,b), apply(terms), keepTerms(current), polarity?
src/lib/server/decision/counter.ts  // counterDecision(decisionId, terms, why): סבב חדש + איפוס timegrama
```

- `voteOnDecision` מקבל ענף גנרי אחד ("kind רשום ב-registry? הצבעה לפי סבב").
- `timegrama/decision.svelte` מקבל ענף גנרי אחד: "הגרסה העומדת מבשילה". `hasNo` נמחק עבור kinds רשומים.
- `applyDecisionKind`/`decisionToAmend` מקבלים `terms` במקום לקרוא `new*` ישירות.
- action אחד `counterDecision` במקום `counterX` חדש לכל kind. ה-counter-ים הקיימים נשארים עד שיהיה כדאי לאחד.
- חתימת `project.amend` (`$lib/consent/specs/projectAmend`) חותמת על `terms` של הסבב שהבשיל.

### 3.5 UI

- **רכיב אחד, `DecisionRounds.svelte`**: היסטוריית סבבים זה לצד זה (כבר קיים ל-`saleClaim` ב-`hachlata.svelte:156`;
  להוציא לרכיב משותף), סימון "מוסכם / במחלוקת" לכל שדה, ושלושת הכפתורים.
- **עורך הצעה נגדית לכל אופי ערך** (לא לכל kind):
  - טקסט ארוך (`pubdes`, `prides`, `playbook`): עורך שמתחיל מהגרסה העומדת, עם diff מול הגרסה הנוכחית ומול
    הגרסה העומדת. אפשרות לבחור פסקאות מכל גרסה.
  - טקסט קצר / URL / slug: שדה עם הגרסה העומדת וכפתור "השאר כמו היום".
  - קבוצה (`vallueadd/les`): צ'קבוקסים על ה-diff, "כן לאלה, לא לאלה".
  - enum + מספר (`timtoM`, `codeLicense`): בורר.
  - תמונה (`pic`, `look`): העלאה חלופית, או "השאר".
- כרטיס הלב, עמוד ההצבעה במוח (`/moach/[pid]/votes/decision/[id]`) וכלי MCP (`getDecisionTool`) קוראים כולם
  מאותו `standingTerms`.

---

## 4. מנגנונים משלימים, שכבר מתוכננים

- **קוטביות** (`PLAN_NEGOTIATION_POLARITY.md`): ל-`timtoM` ול-`codeLicense years` יש כיוון ברור, ולסכומי
  `tosplit` בוודאי. כשהצעות מצטלבות, נסגר בלי סבב נוסף. בטקסט אין קוטביות, ונשאר `none`.
- **מניעת livelock** (`PLAN_DEADLOCK_PREVENTION.md`): כשכל הצעה נגדית מאפסת את השעון, מי שרוצה לעכב מרוויח
  מפינג-פונג. המנוע הגנרי הוא המקום היחיד שבו צריך לממש את ההגנות: הצעה נגדית זהה לקודמת נדחית, מגבלת סבבים
  לפני מעבר לגישור באתר הקונצנזוס, ושדות מוסכמים ננעלים.
- **גשר לקונצנזוס** (`negoPend`/`negoM` → consensus.1lev1.com): "בואו נדבר" על החלטה גנרית יכול להוביל לאותו
  דיון מעמיק.

---

## 5. הצעת שלבים

| שלב | מה | 1.0b? | ערך |
|---|---|---|---|
| **N0** ✅ | חוק כתוב ב-CLAUDE.md: "לא" רק על המחויבות של האומר. בדיקה `check:no-veto` שמתריעה על `what: false` חדש מחוץ לרשימה מותרת | לא | עוצר רגרסיה |
| **N1** ✅ | `src/lib/decision/rounds.ts` + `terms.ts` הטהורים, עם בדיקות | לא | תשתית |
| **N2** ✅ | `counterDecision`, הצבעה והבשלה לפי סבב, כפתור "גרסה אחרת" במקום "לא". **בלי 1.0b**: הגרסה העומדת נשארת בשדות `new*`, וההיסטוריה ב-`negodes` הקיים. כל ה-kinds של `updateProjectDetails` | לא | הפער הבולט |
| **N3** | שאר ה-kinds של `updateProjectDetails` ו-`proposeRikmaIdentity`, ו-`splitRule`/`playbook`: הסרת ה-`hasNo` הגנרי שעדיין הורג אותם | לא (אחרי N2) | סגירת 1.2 |
| **N4** | **כסף**: הצעה נגדית על סכומי `tosplit` (שורות החלוקה), ו"קיבלתי X" (כולל 0) נוסף ל-`didiget`. **צד ההעברה** (מי נותן למי, מתי, ומה קורה כשמשהו לא תקין) מתוכנן בנפרד ב-[PLAN_MONEY_TRANSFER_CONSENT.md](./PLAN_MONEY_TRANSFER_CONSENT.md) | כנראה (שדה סבבים ל-Tosplit) | הכי רגיש, אבל גם הכי מסוכן להשאיר |
| **N5** | `sheirutpend`: במקום `rejectSheirutpend`, הצעה נגדית על מחיר, כמות ומועד (לקוח מול רקמה, דו-צדדי). `declineMissionRequest`/`declineSpForMashaabim`: הסתרה + הצעה נגדית בסגנון `hideRatsonProposal`. `declineAskmRequest` ברקמה של אחד: מיושר ל-`voteOnAskm` | חלקי | צד הלקוחות והמועמדים |
| **N6** | `approveMatanot` עובר להסכמה רגילה (מוצר חדש = אובייקט, כמו ב-`OBJECT_ARCHIVAL`). `approveMeeting`: מועד חלופי | כן | השלמה |
| **N7** | קוטביות ו-livelock מוטמעים במנוע הגנרי | לפי התכניות שלהם | איכות |

**סדר מומלץ:** N0 ו-N1 מיד, כי הם זולים ובלי deploy. אחריהם N2 על `pubdes`, כ-pilot שמוכיח את המנוע. N4 לפני
N3, כי "לא" על כסף פוגע יותר מ"לא" על לוגו.

---

### מה נבנה (2026-11-30): N1 + N2, ההחלטות הפנימיות בין חברי רקמה

החלטה חשובה ששונתה מ-§3.3: **לא נוסף שדה `Decision.rounds`**. הגרסה שעל השולחן נשארת בשדות
`new*` (`newpubdes`, `newname`, `timtoM`…), ולכן כל המחילים הקיימים (`decisionToAmend`, `applyDecisionKind`,
חתימת `project.amend`) עובדים בלי שינוי. הגרסאות שהוחלפו נשמרות ב-`Decision.negodes`, רכיב שכבר קיים
ב-1.0b ולא היה בשימוש, כ-JSON ב-`rechdes` (`encodeRound`/`decodeRounds`). התוצאה: אין deploy של 1.0b.

| מה | איפה |
|---|---|
| סבבים: גרסה עומדת, מי חתם עליה, מה מבשיל בשתיקה | `src/lib/decision/rounds.ts` |
| תנאים לכל kind: קריאה, "להשאיר כמו היום", אימות, כתיבה, היסטוריה | `src/lib/decision/terms.ts` |
| הצעה נגדית (סבב חדש, חתימת המציע, איפוס השעון, התראה לחברים) | `counterDecision.ts` + qids `decisionRoundRead`/`decisionRoundCounter` |
| הצבעה לפי הסבב העומד, והיסטוריית ההצבעות נשמרת | `voteOnDecision.ts` (הענף הגנרי) |
| הבשלה: רק הסבב העומד. התנגדות לסבב ישן כבר לא הורגת | `timegrama/decision.svelte` |
| ספירה בכרטיס לפי הסבב העומד | `processDecisions` ב-`levProcessors.ts` |
| הכרטיס: "לא" → "הצעת גרסה אחרת" + שיחה; חלון עם עורך לפי סוג הערך, "להשאיר כמו היום" וגרסאות קודמות | `hachlata.svelte`, `decisionMaking.svelte`, `DecisionCounter.svelte` |

**מספור סבבים:** הצבעות ישנות הן ב-`order` 0, ו-`order` 1 הוא סימון ישן של "שינה הצבעה" שהכרטיס תמיד השמיט.
לכן סבב נגדי ראשון הוא 2 (`nextOrder`). גם `counterSplitRule` עבר לאותו מספור. הצעת חוק חלוקה פתוחה
שכבר קיבלה הצעה נגדית ב-`order` 1 לפני השינוי תיראה "בלי גיבוי" ולא תבשיל. צריך להציע אותה שוב.

**מה עוד לא:** לוגו (`pic`). אפשר להציע "להשאיר את הנוכחי", אבל העלאת לוגו חלופי מתוך החלון עדיין לא קיימת.
`address`/`look`/`event`/`playbook`/`splitRule` נהנים מההבשלה לפי סבב, אבל עדיין אין להם כפתור גרסה אחרת
בכרטיס (ל-`splitRule` יש במסך החלוקה). קוטביות ו-livelock (N7) עוד לא חלים על המנוע.

### מה נבנה (2026-12-04): N0, החוק והבדיקה

- **החוק** ב-`CLAUDE.md` §"Consent & decisions": "לא" מותר רק על מחויבות של האומר עצמו. "לא" על הצעה של מישהו
  אחר הוא לכל היותר התנגדות לסבב העומד, עם הצעה נגדית לידה, ולעולם לא סוגר את השעון.
- **הבדיקה** `npm run check:no-veto` (`scripts/check-no-veto.mjs`) עובדת מול קו בסיס, כך שרק "לא" **חדש** נכשל:
  1. `what: false` מילולי ב-`src/`. כל קובץ שכבר יש בו כזה רשום ב-`WHAT_FALSE` עם מספר המופעים והסיבה:
     התנגדות לסבב (pendm, pmash, maap, askm, השהיית fulfillment) או **חוב** עם השלב שמסיר אותו. חריג מכוון
     מסומן `veto-ok: <why>`.
  2. action בשם `reject*`/`decline*`/`veto*`/`deny*`/`refuse*` חייב להיות ב-`SOVEREIGN` (מחויבות של האומר)
     או ב-`DEBT` (וטו על אחר, עם השלב שמחליף אותו בהצעה נגדית).
  
  רשומה שכבר לא תואמת כלום גם היא נכשלת. כשסוגרים חוב, מוחקים את השורה שלו. הרשימה רק מתקצרת.
- **החובות שנשארו (7):** `halukaask.svelte` (N4, "לא" על חלוקה סוגר את השעון), `declineAskmRequest` (N5,
  בקוד וב-action), `rejectSheirutpend`, `declineMissionRequest`, `declineSpForMashaabim`,
  `rejectRatsonProposal` (כולם N5).

**הצעד הבא לפי הסדר המומלץ:** N4 לפני N3, הצעה נגדית על סכומי `tosplit`. N3 קטן יותר (כפתור "גרסה אחרת"
ל-`address`/`look`/`event`/`playbook`/`splitRule`/`pic` בכרטיס) ואפשר לעשות אותו קודם אם רוצים ניצחון מהיר.

## 6. שאלות פתוחות, להחלטה שלך

1. **מה עושים עם `what:false` היסטוריים** על החלטות פתוחות כשהמנוע עולה? הצעה: להתייחס אליהם כ"התנגדות לסבב
   1". ההחלטה לא מבשילה עד שמישהו מציע סבב 2, וזה בדיוק `voteOnAskm`.
2. **האם "בואו נדבר" עוצר את השעון?** ההמלצה היא שלא (שתיקה היא הסכמה, ושיחה איננה עמדה). אבל ייתכן שצריך
   "בקשת הארכה" חד-פעמית, שגם היא סבב.
3. **גרסת "השאר כמו היום" שהבשילה בשתיקה**: האם ההחלטה נסגרת בלי שינוי (כן), והאם אפשר להציע את אותו שינוי
   שוב מיד? (מגבלת חזרה, קשור ל-livelock.)
4. **טקסט ארוך**: עורך חופשי מול בחירת פסקאות. בחירת פסקאות נותנת "ליבה מוסכמת" אמיתית, אבל היא מורכבת יותר.
5. **`updateProjectDetails` פותח החלטה לכל שדה.** האם להשאיר כך (הצעה נגדית ממוקדת) או לאחד לחבילה אחת?
   ההמלצה היא להשאיר נפרד.
