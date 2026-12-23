# ארכוב ועריכה של אובייקטים ברקמה (Object Archival & Edit)

> **סטטוס: אושרה (סבב 1) — ביישום.** כל שמונה נקודות ההכרעה נענו; ראו
> "החלטות שהתקבלו" בסוף המסמך. השינוי המהותי מול הטיוטה הראשונה: זמן
> הרדימות הפך לפרמטר שנקבע ברמת הרקמה **וברמת המשימה** (סעיף 5), והוא
> פותח הצעת שחרור אוטומטית — ראו "רדימות".

## Context — למה זה נבנה

לרקמה יש היום תהליך יצירה מובנה ומוסכם לכל אובייקט:

| אובייקט | ישות pending | הצבעות | נגו | timegrama | קלף לב |
|---|---|---|---|---|---|
| משימה פתוחה | `pendm` | `users` (`projects.vots`) | `negopendmission` | ✔ | `pandingMesima` |
| משאב פתוח | `pmash` | `users` | `nego-mash` | ✔ | `pmas` |
| מתנה/מוצר | `matanotpend` | — | `nego` | ✔ | — |

אבל **אחרי** שהאובייקט נוצר אין שום תהליך מובנה להסרה או לעריכה שלו. מי
שרוצה להסיר משימה פתוחה שכבר לא רלוונטית, לסגור משימה בתהליך שנתקעה, או
להוריד מוצר מהמדף — אין לו דרך. ברקמה של אדם אחד זה לא נורא (הכול שלו,
הכול מיידי), אבל ברקמה של כמה אנשים **הסרת אובייקט היא שינוי בחוזה
המשותף** ולכן חייבת לעבור את אותו שער הסכמה שהיצירה עברה.

### עקרון — הסרה = פתיחת קיום האובייקט לדיון

> ארכוב אינו פעולה חד-צדדית, הוא **הצעה**: "אני מציע שהאובייקט הזה יחדל
> להיות צורך של הרקמה". בהתאם לעקרונות-העל:
>
> - **אין "לא" מוחלט.** לחבר רקמה יש שלוש דרכים להגיב להצעת ארכוב:
>   **אישור** (תמיכה מלאה בהסרה) · **צ'אט** (בירור דרך ה-`forums` של
>   ה-Decision) · **משא-ומתן** — שימוש ברכיבי ה-nego כדי להציע נוסחה
>   חליפית: *האובייקט לא יוסר, אבל פרטיו ישתנו*. "אני מתנגד להסרה" מתבטא
>   כסבב נגדי במצב `keep`, לא כווטו.
> - **שתיקה היא הסכמה, בקצב הרקמה.** הצעת הארכוב עומדת ל-`restime` של
>   הפרויקט דרך `timegrama`. אין תגובה ⇒ הגרסה העומדת מבשילה. סבב נגדי
>   מאפס את השעון.
> - **רוכבים על `Decision`.** לא מומצא מודל הצבעה חדש ולא נוצרת קולקציית
>   pending חדשה: שני `kind` חדשים (`archiveObject`, `editObject`) על
>   `Decision` הקיים, עם ה-`vots`/`votes`, ה-`timegrama`, ה-`forums`
>   וצינור הקלפים של עמוד הלב שכבר קיימים.
> - **רקמת יחיד = מיידי.** כשקבוצת המסכימים פרט ליוזם ריקה, הפעולה מוחלת
>   ישירות בלי Decision בכלל (אותו כלל שכבר מתקיים דה-פקטו ב-`voteOnPendm`
>   כש-`totalMembers === 1`).

### שתי צירים שחשוב לא לבלבל ביניהם

| ציר | מי בעליו | מי מסכים |
|---|---|---|
| **המחויבות שלי** — משימה/משאב בתהליך שרשומים על שמי | אני | ריבוני: אני יכול להשתחרר (`release`) |
| **הצורך של הרקמה** — שהאובייקט בכלל קיים | הרקמה | הסכמת כלל החברים |

לכן `scope: 'release'` (משימה בתהליך חוזרת לבריכה הפתוחה — הצורך נשאר)
נבדל מ-`scope: 'archive'` (האובייקט מפסיק להיות צורך). לשחרור של משימה
**בלי שעות שנצברו** אין למי להסכים חוץ מהמבצע עצמו — זו הצהרה ריבונית
מיידית, כמו "הכסף אצלי" ב-saleClaim. ברגע שנצברו שעות — גם השחרור הופך
לדיון, כי יש לו השלכה כספית על הרקמה.

---

## מיפוי המצב הקיים

### למה `archived` תפוס ואסור למחזר אותו

השדה `archived` קיים כבר על רוב האובייקטים, אבל **משמעותו "לא בבריכה
הפתוחה", לא "הוסר"**:

- `open-mission.archived = true` נכתב כשההצעה **נתפסה**:
  `finalizeAskAcceptance.ts:164`, `finalizeJoinAcceptance.ts:202`,
  `applyToMission.ts:248`, ובמסלול ההצעה-לאדם-ספציפי גם ברגע היצירה
  (`voteOnPendm.ts` — `isRishon: true, rishon: …, archived: true`).
- `pendm.archived` / `pmash.archived` = ההצבעה הסתיימה (בהסכמה או בדחייה).
- `decision.archived` = ההחלטה הבשילה.
- `matanot.archived` = כבר בשימוש ל-soft-delete ריבוני של מוצר אישי
  (`archivePersonalMatanot.ts`, qid `255setMatanotArchived`).

מיחזור השדה ליעד ארכוב ייצור התנגשות ישירה: משימה שנתפסה תיראה כמוסרת,
ומשימה שהוסרה תיראה כנתפסה. לכן — **שדה חדש ונפרד**.

### תשתיות קיימות שהתכנית נשענת עליהן

**Decision:** `kind` enum, `vots` (`projects.vots` עם `order` = סבב),
`votes` (קולקציית `vote`), `negom` (component `desision.negom`),
`negodes` (component `projects.negodes` — כבר מכיל `newHours`!),
`timegrama` (oneToOne), `forums` (manyToMany), `archived`, ו-`moreHours`
+ `newHours` — שרידים של תהליך "עוד שעות" שנבנה חלקית ומעולם לא חובר
ל-`kind`. התכנית הזו סוגרת אותו כ-`editObject`.

**קונסנזוס:** `voteOnDecision.ts` (מפוצל per-kind, עם התקדים הדו-צדדי של
`saleClaim`), `getDecisionDetails.ts`, `addVote` עם `type:'decision'`.

**שתיקה כהסכמה:** `/api/timegrama/+server.js` → `whatami === 'decision'`
→ `src/routes/api/timegrama/decision.svelte`. הענף הגנרי שם כבר מיישם
"לפחות כן אחד ואף לא מפורש ⇒ מחילים", והענף של `saleClaim` מיישם
"הגרסה העומדת מבשילה". שני הענפים הם התבנית לשני ה-kinds החדשים.

**נגו (UI):** `src/lib/components/prPr/negoPend.svelte` +
`negoM.svelte` + רכיבי `src/lib/components/conf/` (`text`, `number`,
`dateNego`, `kindOfnego`, `barb`, `VersionHistory`, `actsNego`) — עריכת
שדה-שדה עם הגרסה הקודמת כ-reference, ניהול `ordern` ואיפוס `timegrama`.

**עמוד הלב:** `extractDecisions` (`levDataExtractors.ts:1062`),
slice `decisions` (qid `87levSliceDecisions`, `levSliceRegistry.ts:130`,
ani `hachla`), `decisionMaking.svelte`, קלף `cards/hachlata.svelte`.
`saleClaim` הוסיף אליהם payload ייעודי בלי לפתוח ani חדש — אותה גישה כאן.

**סילוק שעות:** `closeFiniapruval.ts` יודע כבר להמיר שעות שנצברו
ל-`finnished-mission` (qids `113createFinnishedMissionForTimerSave`,
`114updateFinnishedMissionHours`, `115updateMissionTotalHoursSaved`) —
זה בדיוק מנגנון ה-`credit` שהתכנית צריכה, ואין לשכפל אותו.

**restime:** `Project.restime` + `calcDeadlineMs` ב-`configs/actionUtils.js`
(ו-`calcX` המקומי ב-`completeMission.ts`).

---

## מודל הנתונים

### 1. שדה מחזור-חיים חדש — `lifecycle`

**שדה סקלרי אחד** על כל אובייקט שניתן לארכב (לא קומפוננטה — כדי שאפשר
יהיה לסנן עליו בזול בכל שאילתה):

```
lifecycle: enumeration [ active, archiveProposed, archived, released ]
           # ללא default; null = legacy = פעיל
```

על: `open-mission`, `mesimabetahalich`, `open-mashaabim`,
`mashabetahalich`, `matanot`.

בנוסף `archiveEffectiveFrom: datetime` על אותן חמש — לארכוב שנכנס לתוקף
בסוף המחזור הנוכחי (משאב מתחדש / מוצר עם מנויים, ראו `endOfCycle`).

- `null` / `active` — פעיל. כל האובייקטים הקיימים היום (grandfathering).
- `archiveProposed` — יש Decision פתוח. האובייקט **עדיין פעיל לכל דבר**,
  אבל מוצג עם chip "בדיון להסרה" ואי-אפשר לפתוח עליו הצעת ארכוב שנייה.
- `archived` — הוסר. לא מופיע ברשימות, לא נשלף למאצ'ינג, לא ניתן לפעולה.
  אף פעם לא נמחק — כל ההיסטוריה (`finnished-mission`, `sale`, `haluka`)
  ממשיכה להצביע עליו.
- `released` — רק ל-`mesimabetahalich`/`mashabetahalich`: המבצע השתחרר,
  הצורך חזר לבריכה הפתוחה.

`mashabetahalich.status_mashab` (`draft|active|paused|closed|cancelled`)
**נשאר תפעולי** — `lifecycle` הוא ציר נפרד ובלעדי לארכוב.

### 2. Decision — שני kinds חדשים + יעד

```
kind        += 'archiveObject'   # הצעה להסיר
            += 'editObject'      # הצעה לשנות פרטים (כולל "עוד שעות")
            += 'dormtoM'         # שינוי זמן הרדימות של הרקמה (אחות ל-timtoM)

targetKind   enumeration [ openMission, missionInProgress,
                           openResource, resourceInProgress, matanot ]
archWhy      text                # נימוק היוזם
archScope    enumeration [ archive, release ]
archSource   enumeration [ user, dormancy ]   # מי פתח: אדם או שעון הרדימות
newDormancyDays  integer         # ל-kind 'dormtoM'
archEndsMembership  boolean      # אישור ההצעה מסיים גם חברות ברקמה
archMember   relation oneToOne → users-permissions.user   # של מי (חד-צדדי)

# יעד — relation אחד לכל טיפוס, בדיוק כמו התבנית של timegrama.whatami
archOpenMission       manyToOne → api::open-mission.open-mission
archMesimabetahalich  manyToOne → api::mesimabetahalich.mesimabetahalich
archOpenMashaabim     manyToOne → api::open-mashaabim.open-mashaabim
archMashabetahalich   manyToOne → api::mashabetahalich.mashabetahalich
archMatanot           manyToOne → api::matanot.matanot

negoarch     component desision.negoarch (repeatable)   # הסבבים
```

הצד ההופכי בכל אחת מחמש הקולקציות: `archive_decisions` (oneToMany →
decision, `mappedBy` המתאים). oneToMany ולא oneToOne — כדי שאפשר יהיה
לפתוח הצעה שנייה בעתיד אחרי שהראשונה הבשילה ל-`keep`.

> **למה relation לכל טיפוס ולא polymorphic:** Strapi v4 לא תומך בזה
> נורמלית, וזו כבר התבנית של `timegrama` (relation לכל יעד + `whatami`
> כדיסקרימינטור) ושל `Decision` עצמו (`sale`, `matanot`, `moreHours`).

### 3. קומפוננטת הסבבים — `desision.negoarch`

מודלת לפי `desision.negom` (שמשמש את `pmash` ואת `saleClaim`), בתוספת
השדות הייחודיים לארכוב:

```
ordern         integer                       # מספר הסבב
mode           enumeration [ archive, keep ] # ארכוב מלא / השארה עם שינוי
why            text                          # למה הסבב הזה
proposedBy     relation oneToOne → users-permissions.user
zman           datetime

# הערכים המוצעים כש-mode = keep
name           string
descrip        text
hm             decimal      # שעות / כמות
price          decimal      # perhour / מחיר ליחידה
kindOf         enumeration [ total, monthly, yearly, perUnit, rent ]
sqadualed      datetime
sqadualedf     datetime

# סילוק שעות/מסירות שנצברו (רק לאובייקט בתהליך)
hoursOutcome   enumeration [ credit, waive, transfer, endOfCycle ]
hoursToCredit  decimal
transferTo     relation oneToOne → api::mesimabetahalich.mesimabetahalich
effectiveFrom  datetime          # ל-endOfCycle: מתי הארכוב נכנס לתוקף
```

`endOfCycle` הוא ה-outcome של **התחייבות מתחדשת** (משאב עם
`recurring: true` + `cycleSize`, או מוצר עם `monter` פעילים): המחזור
הנוכחי מסולק כרגיל והארכוב נכנס לתוקף ב-`effectiveFrom`. בהבשלה נכתב
`archiveEffectiveFrom` על היעד ונפתח `timegrama` לתאריך הזה שיהפוך את
ה-`lifecycle` ל-`archived` — בלי מנגנון חדש.

**סבב 1** נוצר תמיד על-ידי היוזם: `mode: 'archive'` בהצעת ארכוב,
`mode: 'keep'` בהצעת עריכה. **סבב נגדי** של חבר אחר יכול להפוך את ה-mode
לשני הכיוונים — וזה בדיוק המנגנון שהמשתמש ביקש: "מו״מ = האובייקט לא יוסר
אבל הפרטים ישתנו".

**כלל ההבשלה** (זהה ל-`voteOnPendm` + saleClaim): הגרסה העומדת היא סבב
`max(ordern)`. היא מבשילה כשכל חברי הרקמה חתומים על אותו `order`
ב-`vots`, או כשה-`timegrama` פוקע בלי "לא" מפורש. הצעת סבב = הסכמת המציע
לאותו סבב.

### 4. זמן רדימות — פרמטר של הרקמה ושל המשימה

```
Project.dormancyDays            integer   # ברירת המחדל של הרקמה; null → 30
open-mission.dormancyDays       integer   # דריסה לכל משימה
pendm.dormancyDays              integer   # נקבע כבר בהצעה, ונתון למו״מ ביצירה
mesimabetahalich.dormancyDays   integer   # יורש מה-open-mission בהשמה
open-mashaabim / pmash / mashabetahalich .dormancyDays   integer
```

הערך האפקטיבי: `object.dormancyDays ?? project.dormancyDays ?? 30`.

- **ברמת הרקמה** — נקבע ביצירת הרקמה (לצד `restime`) ונערך אחר כך דרך
  `Decision` `kind: 'dormtoM'` + `newDormancyDays`, בדיוק כמו ש-`timtoM`
  משנה את ה-`restime` (ענף קיים ב-`applyDecisionKind`, ב-
  `timegrama/decision.svelte`).
- **ברמת המשימה** — כי יש משימות דחופות שרוצות לו״ז צפוף יותר וביטול
  השמה מהיר. השדה נקבע בטופס יצירת המשימה, נכנס ל-`pendm`, ניתן למו״מ
  בסבבי היצירה הקיימים, ועובר ל-`mesimabetahalich` בהשמה.

### 5. Timegrama — שתי תוספות בלבד

```
timegrama.open_mission      oneToOne → api::open-mission.open-mission
timegrama.open_mashaabim    oneToOne → api::open-mashaabim.open-mashaabim
```

(`timegrama.mesimabetahalich` **כבר קיים** — `timegramas` בצד השני —
ולכן שעון הרדימות של משימה בתהליך לא דורש סכימה חדשה בכלל.)
ה-dispatcher ב-`/api/timegrama/+server.js` שולף `element.attributes[whatami]`
כשם relation, ולכן כל יעד חדש חייב relation משלו — זו הסיבה לשתי
התוספות ולא לשדה `stage` חופשי.

`decision.vots`, `decision.votes`, `timegrama.decision`,
`decision.forums` — קיימים ומחווטים. אפס עבודה.

### 6. אחרי השינויים ב-1.0b

`npm run types:update` ב-`1.0` (מעדכן `src/generated/graphql.ts`,
`STRAPI_SCHEMA_REFERENCE.md`, `src/lib/generated/contentTypes.d.ts`,
`components.d.ts`).

---

## מה קורה בהבשלה — לפי סוג יעד

מודול משותף אחד: **`src/lib/server/archive/apply.ts`**, שמקבל
`exec(query, variables)` כפרמטר כדי ששלושת מסלולי ההפעלה ישתמשו בו:
(1) הענף ב-`voteOnDecision`, (2) ה-handler של ה-timegrama
(`decision.svelte`, שרץ מול `SendToAdmin`+`ADMINMONTHER`), (3) המסלול
המיידי של רקמת יחיד. שכפול הלוגיקה בין השלושה הוא באג שמחכה לקרות.

### `openMission` — משימה פתוחה

`mode: archive` → `lifecycle: 'archived'` + סגירת הזנב:
`ask`ים פתוחים עליה נסגרים (`archived`) וה-`timegrama` שלהם `done`;
`match-suggestion`ים נמחקים/מסומנים; המועמדים מקבלים התראה מנומקת;
`negopendmission` פתוחים נסגרים. **`archived` לא נגעים בו.**
`mode: keep` → החלת הערכים (`name`, `descrip`, `noofhours`, `perhour`,
`sqadualed`, `dates`).

### `missionInProgress` — משימה בתהליך (`mesimabetahalich`)

לפני הכול: אם יש `activeTimer` — הוא נעצר ונשמר; `finiapruval` פתוח
נסגר. אחר כך לפי `hoursOutcome` של הסבב העומד:

| outcome | מה קורה |
|---|---|
| `credit` | יצירת/עדכון `finnished-mission` על `hoursToCredit` × `perhour` המוסכם (אותו מסלול של `closeFiniapruval` isTimerSave — qids 113/114/115), עדכון `totalHoursSaved`, ואז `lifecycle: 'archived'` |
| `waive` | ויתור מוסכם — אין `finnished-mission`, `lifecycle: 'archived'` |
| `transfer` | השעות נזקפות ל-`transferTo` (משימה בתהליך אחרת של אותו מבצע), ואז `lifecycle: 'archived'` |

`scope: 'release'` → `lifecycle: 'released'` + החזרת הצורך לבריכה:
ה-`open_mission` המקורי (אם קיים) חוזר ל-`archived: false, isRishon:
false, rishon: null`, אחרת נוצרת משימה פתוחה חדשה מהשדות של המשימה
בתהליך. השעות מסולקות באותם שלושה outcomes.

`mode: keep` (= `editObject`, וגם "מו״מ שמנצח" על הצעת ארכוב) → החלת
`hm`→`hoursassinged`, `price`→`perhour`, `name`, `descrip`,
`sqadualed`/`sqadualedf`→`start`/`dates`.

### שינוי שווי שעה על משימה בתהליך — חיתוך עידני תעריף ✅ יושם

**מיושם** — `src/lib/timers/rate.ts` (החשבון הטהור),
`src/lib/server/timers/flushRateChange.ts` (החיתוך עצמו).

שעה שווה מה שהמשימה שווה **כשהיא נעבדה**, לא מה שהיא שווה כשמישהו סוף
סוף מאשר אותה. עד כאן התעריף נקרא מהמשימה ברגע הסגירה בארבעה מקומות, ולכן
`editObject` **אחד** שאושר תימחר מחדש כל שעה שהמשימה צברה אי־פעם — כולל
שעות שהרקמה חתמה עליהן חודשים קודם.

**חותמת שנוסעת עם השעות.** `Timer.rate` → `Finiapruval.perhour` →
`FinnishedMission.perhour`. בסגירה קוראים את הראשונה שקיימת
(`resolveRate`), ורק רשומה מלפני החותמת נופלת חזרה לשווי הנוכחי של
המשימה — כלומר **null = legacy = בדיוק ההתנהגות של היום שבו היא נכתבה**.

**שורה אחת לכל עידן תעריף.** שעות שנעבדו ב-₪50 מגדילות את שורת ה-₪50;
שעות ב-₪80 פותחות שורה חדשה (`pickRateRow`). ה-`total` מחושב מהתעריף של
**השורה**, לא מזה של המשימה. בסיום משימה השורות מקופלות לפי
`Σ (שעות × התעריף שלהן)` ולא `Σ שעות × התעריף האחרון`, וה-`perhour` של
השורה הסופית הוא הממוצע המשוקלל — היחיד ששומר על
`noofhours × perhour === total`.

**החיתוך עצמו, בתוך ההחלה.** כשסבב `keep` על `missionInProgress` מזיז את
`price`, לפני שנכתב השווי החדש:

1. הסגמנט הפתוח של הטיימר נסגר ברגע `T`, והטיימר מסומן `saved`.
2. המונה החודשי של המשימה סופג את חלקו של החודש, ו-`activeTimer` משתחרר.
3. השעות נשלחות לאישור ב**שווי הישן** — `finiapruval` עם `perhour` חתום
   ו-timegrama לפי ה-restime; ברקמת יחיד הן נזקפות ישירות לשורה של אותו
   עידן.
4. רק עכשיו נכתב ה-`perhour` החדש.
5. אם הטיימר רץ — נפתח טיימר חדש עם `start: T` (אותה חותמת זמן, אפס שניות
   אבודות) ו-`rate` = השווי החדש.

ה-`finiapruval` שנפתח **לא חוסם** את העריכה: מכיוון שהתעריף חתום עליו, הוא
יכול להמתין להצבעה בזמן שהשווי החדש כבר חי. החתימה הראשונה עליו היא של
מי שהשעות שלו — לא של מי שהחלטתו הבשילה.

**טיימר נשמר פעם אחת.** ה-store של הטיימרים בדפדפן מתרענן רק על הודעת
`timer*` בסוקט, וההודעה על הבשלת החלטה היא `voteUpdate` — כלומר הטאב של
בעל המשימה יכול להישאר עם מזהה הטיימר הישן אחרי החיתוך. לכן `timerSave`
קורא את הטיימר **לפני** שהוא נוגע בו, ואם הוא כבר `saved` הוא חוזר
`alreadySaved` בלי לפתוח `finiapruval` שני על אותן שעות. אותה קריאה מחזירה
גם את ה-`rate` החתום, כך שגם שמירה מטאב ישן מתומחרת בשווי הנכון.

מה שלא נחתך: שינוי שעות בלבד, שווי שנרשם מחדש ללא שינוי, ומשאב בתהליך —
המחזורים שלו (`maap`→`rikmash`) כבר צוברים כל אחד את הסכום שדווח עליו,
ולכן אין שם תמחור רטרואקטיבי מלכתחילה.

**נאמר לפני החתימה**, כמו `archEndsMembership`: `archive.edit.rateNote`
במגירת ההצעה ו-`archive.card.rateNote` בקלף ההצבעה.

**טאב שלא ראה את החיתוך.** החיתוך מפרסם `timer:<בעל המשימה>` ו-`mission:<id>`
(`rateFlushScopes`) מכל שלושת המסלולים — החלה מיידית ברקמת יחיד
(`proposeObjectEdit`), הצבעה אחרונה (`voteOnDecision`), ובשלות בשתיקה
(`timegrama/decision`) — כך שהטאב הפתוח טוען מחדש ומוצא את הטיימר החדש.
ואם בכל זאת נלחץ "עצור" על הטיימר הישן: `timerStop` קורא קודם, ועל טיימר
`saved` הוא לא כותב — אחרת הקטע הפתוח היה נסגר ב*עכשיו* ושעות שאחרי `T`
היו נרשמות גם על הטיימר הישן, בשווי הישן.

**מוצג אחרי החתימה.** כשלמשימה יש יותר משווי שעה אחד, כל פירוט אומר באיזה
שווי נספרות השעות שלו (`rateEras` / `timerRate` ב-`rate.ts`):
יומן ההפעלות (`TimerSessions` — סיכום לכל עידן ותג שווי על כל שורה), רשימת
הטיימרים (`TimersPanel`), אישורי השעות ושורות הארכיון של משימה שהסתיימה
(`ProcessLifecycle` — שורה לכל עידן וסה״כ, `chain.finnishedMissions`), וקלף
האישור בלב, שמציג את השווי החתום על האישור ולא את שווי המשימה היום.

### `openResource` / `resourceInProgress`

מקבילים: משאב פתוח → `lifecycle: 'archived'` + סגירת `askm`/`hatzaa`
פתוחים. משאב בתהליך → סילוק `quantityDelivered`/שעות שנצברו באותם שלושה
outcomes (הצד המקביל ל-`finnished-mission` הוא `maap`), ואז ארכוב.

> ⚠️ **נקודה לאישור**: מסלול הסילוק של משאב בתהליך פחות ממופה מזה של
> משימה. אם זה מסבך — פאזה 3 יכולה לצאת עם משימות בלבד ולהוסיף משאבים
> בפאזה 3ב'.

### עריכה של אובייקט שכבר הגישו אליו מועמדות

**מיושם** — `src/lib/server/archive/pendingOffers.ts`.

משימה פתוחה / משאב פתוח יכולים לשאת מועמדויות תלויות: `ask`/`askm` שבעליו
אמר "אני לוקח" על **התנאים כפי שהיו כשהגיש**. הצעת `editObject` מוכרעת
בידי חברי הרקמה בלבד — המועמד אינו חבר ואינו מצביע עליה — ולכן אישורה
משנה בשקט את מה שהמועמד הסכים לו. בלי טיפול, השעון של המועמדות מבשיל על
*שתיקתו* ורושם עליו התחייבות שמעולם לא לקח: 40 שעות במקום ה-10 שהציע.

התיקון אינו מנגנון חדש אלא בדיוק זה שהרקמה כבר משתמשת בו — **סבב נגדי**.
כשהתנאים זזים מהותית, כל מועמדות תלויה מקבלת סבב צד-פרויקט
(`proposedBy: 'project'`) ב-`ordern + 1` הנושא את התנאים החדשים, חתום
בשם מי שעומד מאחורי הגרסה שהוחלה (proposing is agreeing, כמו
`counterOnAsk`). משם `computeNegoGate` עושה את השאר: הסבב העומד אינו סבב
שהמועמד חתם עליו, ולכן `takerYes` שקר ושום דבר לא מבשיל עד שיאשר בעצמו
או יציע נגד. השעון שלו מאופס כדי שיקבל restime מלא, והוא מקבל מייל שאומר
מה השתנה ומה התנאים כעת.

**מה נחשב "מהותי"**: רק שדה שבאמת *שונה* מהערך שאליו הוגשה המועמדות —
`name`, `descrip`, `hm`, `price`, `sqadualed`, `sqadualedf`. טופס העריכה
נפתח עם השעות והתמורה של היום, ולכן סבב ש*נושא* ערך לא בהכרח שינה משהו;
בלי ההשוואה הזו כל תיקון־טעות־כתיב בתיאור היה מבטל כל מועמדות ברקמה.
המצב נקרא **לפני** הכתיבה (`readOfferSnapshot`) — אחריה אין למה להשוות.

**גם מסלול האישור המפורש נסגר.** `evaluateAskAcceptance` חסם עד כה רק
הצעה מוקצית (`isRishon`); כעת הוא חוסם בכל מקרה שבו `takerYes` שקר, ולכן
חבר שלוחץ "אשר" אחרי עריכה מקבל `awaitingAssigneeConsent` — הצבעתו
נרשמת בסבב העומד וממתינה, במקום להתממש על תנאים שהמועמד לא ראה. אותו
שער נוסף ל-`finalizeAskmAcceptance`, שעד כה לא היה מגודר כלל בצד השרת.

### `matanot` — מתנה / מוצר

`lifecycle: 'archived'`. **מכירות קיימות ממשיכות להצביע עליו** — לעולם
לא מחיקה. מוצר אישי (`origin: 'personal'` + `owner_user` = אני) נשאר
ריבוני-מיידי דרך `archivePersonalMatanot` הקיים; רק מוצר של רקמה עובר
את ה-Decision. אם יש `monter` פעילים (מנויים) — הם נסגרים והלקוחות
מקבלים התראה, וזה נכנס לטקסט הקלף ("3 מנויים פעילים ייסגרו").

---

## כשהארכוב מסיים גם חברות ברקמה

אדם יכול להצטרף לרקמה בשביל דבר אחד בדיוק. אם זו המשימה (או המשאב)
היחידה שלו ברקמה **ולא נצברו בה שעות**, ביטולה מסיר את הקשר האחרון שלו
לרקמה — ולהשאיר אותו ברשימת החברים זה שקר: הוא ימשיך להיספר בכל קוורום
עתידי, ברקמה שאין לו בה שום נתח.

לכן: **ארכוב או שחרור של הקשר האחרון מסיים גם את החברות.**

**תנאי ה-0 שעות הוא מה שהופך את זה לבטוח.** חבר עם שעות רשומות,
`finnished-mission`, משאב שהרקמה כבר קיבלה, מכירה או חלוקה — צבר ערך
ברקמה, וזה עצמו קשר. חבר כזה לעולם לא יוסר במסלול הזה.

**מה נספר כקשר** (`assessMembership`, שאילתה אחת עם aliases):
משימה בתהליך אחרת · משאב בתהליך אחר · `finnished-mission` בפרויקט ·
`rikmash` — משאב שלו שהרקמה כבר קיבלה (נותן נתח, כמו שעות שאושרו) ·
`sale` שהוא מחזיק · `haluka` ששלח או קיבל (שאושרה, התקבלה, או
שייכת לחלוקה — לא טיוטה שנשארה מחלוקה שלא נשלחה; כאן נכלל גם מממן קצבה,
כי כל תשלום קצבה נרשם עם העברה מאושרת) · `ask`/`askm` פתוחים שממתינים לו.
אחד מאלה ⇒ החברות נשארת, רק האובייקט מתארכב.

**שקיפות לפני הכול.** ההשלכה נקבעת כבר בפתיחת ההצעה ונשמרת על ה-Decision
(`archEndsMembership` + `archMember`), כדי שהקלף וההתראה יאמרו את זה
במפורש לפני שמישהו חותם: *"זו המשימה היחידה של X ברקמה ולא נצברו בה
שעות — אישור ההצעה יסיים גם את חברותו"*. הסרה של אדם מרקמה לא תתגלה
בדיעבד.

**הסכמת הנוגע בדבר מובנית.** הקונסנזוס כאן פה-אחד, ולכן חתימתו של החבר
שחברותו על הפרק נדרשת ממילא — אין צורך בכלל מיוחד.

**נבדק מחדש בהבשלה.** ה-flag על ה-Decision הוא הצהרה לממשק; ההחלטה
בפועל נלקחת שוב ב-`apply.ts` ברגע ההחלה, כי במהלך ה-restime החבר עשוי
היה לקחת על עצמו משהו נוסף — ואז הוא נשאר.

**שני מעצורים:**
- **רקמה לא מתרוקנת** — החבר האחרון לעולם לא מוסר (`isOnlyMember`).
- **כישלון בבדיקה לא מבטל ארכוב** — אם בדיקת החברות נופלת, האובייקט
  מתארכב בכל זאת והחבר נשאר ברשימה: מצב שניתן לתקן, בשונה מאיבוד הארכוב.

## רדימות — שעון שמבטל השמה בלי שאיש יצטרך לפעול

הפרדה שביקשת: משימה בתהליך שנצברו בה שעות ⇐ הדיון הוא גם על מה עושים עם
השעות; משימה שרק אושרה ולא קרה בה כלום זמן רב ⇐ יוצאת בלי סיבוך.

**הגדרת "רדום"** (`src/lib/archive/dormancy.ts`):

```
dormant = howmanyhoursalready ∈ {0, null}
        && finnished_missions.length === 0
        && activeTimer == null
        && אין פעילות מזה dormancyDays אפקטיביים
```

### השעון — timegrama על ה-mesimabetahalich

`timegrama.mesimabetahalich` כבר קיים, ולכן:

1. **בהשמה** (`createMesimabetahalich.js`, `finalizeAskAcceptance`,
   `finalizeJoinAcceptance`, `applyToMission`) נוצר timegrama
   `whatami: 'mesimabetahalich'`, `date = now + dormancyDays`.
2. **כל פעילות אמיתית דוחפת את השעון קדימה** — `touchDormancy(mId)`
   ב-`src/lib/server/archive/touch.ts`, שנקרא מ-`timerStart/Stop/Save`,
   `timerLogUpdate`, `updateMissionStatus`, `updateTask`, `addDiunEntry`,
   `completeMission`. זו ההגדרה התפעולית של "לא נעשתה פעילות": שדה תאריך
   אחד שנדחף, במקום סריקה יקרה.
3. **כשהשעון פוקע** — הוא **לא מבטל את ההשמה על המקום**. הוא פותח את
   ההצעה הסטנדרטית: `Decision` `kind:'archiveObject'`,
   `archScope:'release'`, `archSource:'dormancy'`,
   `archWhy` אוטומטי ("לא נרשמה פעילות במשך {N} ימים"), ו-`timegrama`
   רגיל ל-`restime`.

**וזה בדיוק "ביטול השמה אוטומטי"**: אף אחד לא צריך לעשות כלום כדי
שההשמה תבוטל — שתיקה מבשילה אותה. אבל למבצע יש `restime` להגיב: לפתוח
מו״מ עם `mode:'keep'` ("אני עליה, הנה לו״ז חדש"), או לענות בצ'אט. אין
הפתעות, ואין צורך במנגנון חדש — הכול נופל לתוך אותו קלף, אותה הצבעה,
אותו שעון.

- **שעות > 0** ⇒ אותו מסלול בדיוק, רק שהקלף כולל את בלוק סילוק השעות.
  ההבדל בין "רדום" ל"לא רדום" הוא בטופס ובניסוח, לא במכניקה.
- **המבצע עצמו** יכול תמיד לשחרר משימה רדומה ללא שעות **מיידית**
  (הצהרה ריבונית — הוא מוותר על מחויבות שלו, הצורך חוזר לבריכה). בטופס
  השחרור יש גם תיבה "והצע לסגור את הצורך לגמריי" — השחרור מיידי, והצעת
  הסגירה נפתחת כ-Decision רגיל להצבעת הרקמה.
- **קלף הלב** של הצעה רדומה מוצג בגרסה מקוצרת ובעדיפות נמוכה יותר, כי
  אין לה דחיפות כספית.
- **משימה/משאב פתוחים** מקבלים שעון זהה דרך `timegrama.open_mission` /
  `timegrama.open_mashaabim` החדשים (פאזה 3ג׳) — משימה פתוחה שאיש לא
  ניגש אליה זמן רב פותחת הצעת ארכוב.

---

## פאזות יישום

### פאזה 0 — סכימה וטיפוסים

**1.0b (branch `claude/object-archival-process-sdo5a2` מ-`origin/shabab`):**
- `src/api/decision/content-types/decision/schema.json`: שלושת ה-kinds,
  `targetKind`, `archWhy`, `archScope`, `archSource`, `newDormancyDays`,
  חמשת ה-relations, `negoarch`.
- `src/components/desision/negoarch.json` — קומפוננטה חדשה.
- `lifecycle` + `archiveEffectiveFrom` + `archive_decisions` בחמש
  הקולקציות.
- `dormancyDays` על `project`, `open-mission`, `pendm`,
  `mesimabetahalich`, `open-mashaabim`, `pmash`, `mashabetahalich`.
- `timegrama.open_mission` + `timegrama.open_mashaabim` (+ הצד ההופכי).
- **חותמת התעריף** (ראו "חיתוך עידני תעריף"): `timer.rate` (decimal,
  `localized: false`) ו-`finiapruval.perhour` (decimal). שני שדות בלבד,
  ותוספת שדה לקולקציה קיימת לא דורשת שינוי הרשאות. עד שהם עולים כל
  הקריאות נופלות ל-fallback ומתנהגות כמו קודם.

**1.0:** `npm run types:update`, ואז `npm run check`.

**Exit:** הסכימה עולה, ה-codegen עובר, `STRAPI_SCHEMA_REFERENCE.md` מעודכן.

### פאזה 1 — פתיחת הצעה + רקמת יחיד + כיבוד `lifecycle` בסינון ✅ יושמה

**מה נכתב בפועל:**
`src/lib/archive/dormancy.ts` (טהור, משותף) ·
`src/lib/server/archive/{gql,targets,apply,decision,exec,membership}.ts` ·
`configs/proposeObjectArchive.ts` · `configs/proposeObjectEdit.ts` ·
סריקת הסינון ב-`qids.js` (58 אתרים + שאילתות ה-match-suggestion) ·
80 טסטים.

**הערה על ה-`Exec`:** המודול מדבר מחרוזות GraphQL גולמיות ומקבל
`exec` בהזרקה, כדי ששלושת מסלולי ההפעלה (הצבעה, cron של timegrama,
המסלול המיידי) יריצו *בדיוק* אותה לוגיקת הבשלה. זו הסיבה שלא נוספו qids
לכתיבה — רק הסינון ב-qids הקיימים.


**Actions חדשים:**

`proposeObjectArchive.ts`
```
params: { targetKind, targetId, projectId, scope: 'archive'|'release',
          why?, hoursOutcome?, hoursToCredit?, transferToId? }
authRules: [ jwt, projectMember(projectIdParam:'projectId') ]
```
1. שליפת היעד (qid לפי `targetKind`) + אימות שהוא `active`/`null`
   ושאין עליו Decision פתוח.
2. ולידציה: `why` חובה כשיש שעות שנצברו; `hoursOutcome` חובה לאובייקט
   בתהליך שאינו רדום; `transferTo` חייב להיות משימה בתהליך של אותו מבצע.
3. **מסלול מיידי**: אם `members.length === 1` (או `scope === 'release'`
   על אובייקט רדום שהיוזם הוא המבצע) → קריאה ישירה ל-`archive/apply.ts`,
   `lifecycle` סופי, בלי Decision.
4. אחרת: `Decision` (`kind: 'archiveObject'`, `targetKind`, relation
   ליעד, `archWhy`) + `negoarch[0]` (`ordern: 1`, `mode: 'archive'`,
   `proposedBy`, `hoursOutcome`…) + `vots: [{what:true, order:1, …}]`
   של היוזם + `timegrama { whatami:'decision', date: now +
   calcDeadlineMs(restime) }` + `lifecycle: 'archiveProposed'` על היעד.
5. Notification לכלל חברי הרקמה (`channels: socket, push`,
   `metadata.url: 'lev'`), ולמבצע האובייקט בנפרד בעדיפות גבוהה.

`proposeObjectEdit.ts` — אותו דבר עם `kind: 'editObject'` ו-
`negoarch[0].mode = 'keep'` + הערכים המוצעים. פתוח לבעל האובייקט
(`users_permissions_user`) ולכל חבר רקמה.

**סינון — הסריקה שאסור לפספס.** בכל מקום שמציג אובייקטים חיים צריך
`lifecycle: { ne: "archived" }` (ו-`released` היכן שרלוונטי). רשימת
המשפחות לבדיקה:
- `src/routes/api/send/qids.js` — כל שאילתות `openMissions`,
  `mesimabetahaliches`, `openMashaabims`, `mashabetahaliches`,
  `matanots` (כולל ה-slices של הלב `87lev*` ו-`209levMatchSuggestions`).
- `src/lib/server/matching/engine.ts` — לא לייצר match-suggestion
  לאובייקט מארוכב, ולנקות suggestions קיימים בהבשלה.
- `moach`: `open/`, `progress/`, `main/`, `kanban/`, `gantt/`,
  `planningBoards.ts`, `loadCatalog.ts`.
- `hamatanot.svelte` + דפי המתנה הציבוריים.
- `levProcessors.ts` / `levMissionProcessors.js` — סינון הגנתי גם בצד
  הלקוח (snapshot ישן יכול להחזיק אובייקט שכבר אורכב).

**Exit:** אפשר לפתוח הצעת ארכוב; ברקמת יחיד האובייקט נעלם מיד; ברקמה
מרובה נוצר Decision פתוח והאובייקט מסומן "בדיון".

> ⚠️ **סדר פריסה — חובה.** מרגע שפאזה 1 בענף, `qids.js` מסנן על
> `lifecycle` ומודול הארכוב קורא אותו. **קודם פורסים את הסכימה של 1.0b,
> ורק אחר כך את הפרונט** — אחרת כל שאילתת משימות/משאבים/מוצרים תיפול על
> שדה לא מוכר. מיד אחרי הפריסה: `npm run types:update` +
> `npm run validate:qids`.

### פאזה 2 — הצבעה, מו״מ וקלף בעמוד הלב ✅ יושמה

**`voteOnDecision.ts`** — ענף `kind === 'archiveObject' | 'editObject'`:
היקף הקונסנזוס הוא **כלל-רקמתי** (בשונה מ-`saleClaim` הדו-צדדי). הצבעה
נכנסת ל-`vots` ב-`order` העומד; כשכל החברים חתומים על אותו סבב →
`archive/apply.ts` על הגרסה העומדת, `Decision.archived: true`,
`timegrama.done: true`, התראה לכולם.

**`counterObjectChange.ts`** (חדש, לפי תבנית `submitNegoMission` +
`counterSaleClaim`):
```
params: { decisionId, projectId, ordern, mode, why?,
          newValues?, hoursOutcome?, hoursToCredit?, transferToId? }
```
מוסיף `negoarch[N+1]`, `vots {what:true, order:N+1}` של המציע, סוגר את
ה-`timegrama` הישן ופותח חדש (**איפוס שעון**), מתריע לשאר החברים.

**עמוד הלב** — הרחבה של הצינור הקיים, לא ani חדש:
- qid `87levSliceDecisions`: להוסיף `kind`s חדשים, `targetKind`,
  `negoarch`, `archWhy` ואת שדות היעד לתצוגה (שם, שעות שנצברו, מבצע).
- `extractDecisions` (`levDataExtractors.ts`): payload `archive` על
  `DecisionData` (סבב עומד, mode, hoursOutcome, מי הציע, כמה חתמו, זמן
  שנותר, האם אני כבר חתום על הסבב העומד).
- קלף חדש `src/lib/components/lev/cards/ArchiveObjectCard.svelte` לפי
  קונבנציות `HOWTO_ADD_LEV_OBJECT.md` (CardHeader זהוב, `onUser` במודל,
  `onChat` דרך `decision.forums`), עם שלושת הכפתורים:
  **לב** = מסכים לגרסה העומדת · **צ'אט** = בירור · **כף-מאזניים** = מו״מ.
- דראוור מו״מ `src/lib/components/lev/negoArchive.svelte` מרכיבי `conf/`:
  מתג `mode` (ארכוב / השארה עם שינוי), שדות הערכים prefilled מהסבב העומד
  עם הגרסה הקודמת כ-reference, ובלוק סילוק שעות (רדיו credit/waive/
  transfer + סכום + בורר משימת יעד) שמוצג רק כשיש שעות.
- `levSocketHandler.ts` — רענון חי, `levStores`/`levDerived` אם נוסף ani
  נפרד לגרסה הרדומה.

**מה נכתב בפועל:**
`src/lib/server/archive/read.ts` (קריאת ההצעה + הסבב העומד + מי חתם) ·
`src/lib/server/archive/vote.ts` (`signObjectChange` + `counterObjectChange`
+ `applyStandingVersion` המשותף להצבעה ולשתיקה) ·
ענף `archiveObject|editObject` ב-`voteOnDecision.ts` ·
`configs/counterObjectChange.ts` ·
`src/lib/archive/decisionView.ts` (טהור — בונה את ה-payload לקלף) ·
extractor + processor + milon + slice registry ·
`cards/ArchiveObjectCard.svelte` + `negoArchive.svelte` ·
namespace `archive` בחמש שפות · 27 טסטים נוספים (סה"כ 107).

**שתי הכרעות ביישום:**
1. **ירושת שדות בסבב נגדי** — סבב שלא מזכיר שדה יורש אותו מהגרסה העומדת
   ולא מאפס אותו ל-null. אחרת מו״מ על השעות היה מוחק בשקט תאריכים שכבר
   הוסכמו.
2. **`applyStandingVersion` אחד** — גם מסלול הפה-אחד וגם מסלול השתיקה
   (פאזה 3) קוראים לאותה פונקציה, כדי ששני המסלולים לא יוכלו להתפצל.

**שני תיקונים אחרי הרצה ראשונה (פאזה 2ב׳):**
1. **הקלף הראה רק את המוצע.** ההצבעה היא על ה*הפרש*, ולכן
   `buildTermRows` ב-`src/lib/archive/decisionView.ts` מחזיר לכל שדה
   את הערך הקיים לצד המוצע ואת הדלתא, והקלף מציג טבלת "התנאים" אחת:
   שדה שהסבב לא נגע בו מוצג כערכו הנוכחי בלבד, ושדה שזז מוצג
   `קיים ← מוצע (+N)`. הערכים הנוכחיים מנורמלים מחמש הקולקציות
   (`hoursassinged` / `noofhours` / `hm` / `quantityAssigned` /
   `quant`) — `currentOf` הוא בבואת הקריאה של `editFragment`
   ב-`server/archive/apply.ts`, ושתיהן משתנות יחד. אותו מקור מזין גם
   את רמזי "קודם:" בדראוור המו״מ, שהיו ריקים בהצעת ארכוב (סבב
   `archive` נושא תנאי סילוק, לא ערכי אובייקט).
2. **כפתור הצ'אט פתח כלום.** `Decision.forums` קיים בסכמה ו-
   `ensureVoteForum` כבר תומך ב-`entityType:'decision'` — הקלף פשוט
   העביר `{ decisionId }` ולא `{ forumId }`, ודף הלב נפל ל-fallback
   חסר ה-payload. עכשיו הקלף מייצר/מאתר את הפורום בלחיצה כמו
   `saleClaim` ו-pendm/pmash. אותו תיקון ב-`StipendDecisionCard`,
   ו-`VoteDetail` מזרים את ה-`forumId` ל-overlay הגלובלי במקום
   `noop`. **אין שינוי בסטראפי.**

**Exit:** פינג-פונג מלא בשני דפדפנים: A מציע לארכב משימה בתהליך עם 12
שעות; B פותח מו״מ ומציע `keep` עם 8 שעות מזוכות; A מאשר → המשימה נשארת,
השעות עודכנו, ה-Decision arch.

### פאזה 3 — שתיקה כהסכמה + סילוק בפועל + רדימות + מסך ארכיון ✅ 3א׳+3ג׳ יושמו

מפוצלת לשלוש כדי שכל אחת תוכל לצאת לבד:

**3א׳ — משימות ומוצרים**

- **`src/routes/api/timegrama/decision.svelte`**: ענף לשני ה-kinds →
  אותו `archive/apply.ts` (דרך ה-`exec` של `SendToAdmin`), עם
  `confirmedBy: 'timeout'`-equivalent בתיעוד ה-Decision.
- **סילוק שעות בפועל** — שלושת ה-outcomes, כולל עצירת טיימר פעיל וסגירת
  `finiapruval` פתוח לפני הארכוב.
- **מסך ארכיון** בתוך `moach/[projectId]` (לפי תקדים
  `SplitsArchive.svelte` / `SiteShareArchive.svelte`): כל האובייקטים
  המארוכבים, הנימוק, מי יזם, איך הבשיל (הצבעה/שתיקה), קישור ל-Decision
  ולשעות שזוכו. **שום דבר לא באמת נעלם.**
- **chips** בכל מקום שהאובייקט מוצג: "בדיון להסרה · סבב N · נותרו 14ש׳"
  / "בארכיון · {תאריך}".
- **i18n**: namespace חדש `archive` בחמש השפות
  (`src/lib/translations/<locale>/archive.json`) + רישום ב-`routes.js`;
  `npm run check:i18n` + `npm run check:script`.

**3ב׳ — משאבים, כולל מתחדשים** ✅ יושמה
- סילוק `mashabetahalich`: `quantityDelivered`/שעות דרך `maap`.
- `recurring: true` + `cycleSize`: ה-outcome `endOfCycle` — המחזור הנוכחי
  מסולק, `archiveEffectiveFrom` נכתב, ו-timegrama לתאריך הזה הופך את
  ה-`lifecycle` ל-`archived`. מה שמייצר את המחזור הבא
  (`reportRecurringSaleCycle`, `customerReportRecurringSaleCycle`, מנועי
  ה-`monter`) חייב לכבד `lifecycle` **ו**-`archiveEffectiveFrom`.
- מוצר עם `monter` פעילים: אותו `endOfCycle`, והלקוחות מקבלים התראה עם
  תאריך הסגירה בפועל.

**3ג׳ — שעוני רדימות**
- `touchDormancy` + יצירת השעון בהשמה (ראו "רדימות").
- ענף `whatami === 'mesimabetahalich'` ב-dispatcher של
  `/api/timegrama/+server.js` (היום אין לו ענף בכלל) +
  `src/routes/api/timegrama/mesimabetahalich.svelte` שפותח את הצעת
  השחרור עם `archSource: 'dormancy'`.
- `dormancyDays` בטופסי יצירת הרקמה והמשימה + ענף `dormtoM` בהגדרות
  הרקמה לצד `restime`.
- אותו דבר ל-`open_mission`/`open_mashaabim` דרך ה-relations החדשים.

**מה נכתב בפועל (3א׳ + 3ג׳):**
ענף `archiveObject|editObject` ב-`timegrama/decision.svelte` (קורא לאותו
`applyStandingVersion` של ההצבעה) ·
`src/lib/server/archive/dormancyClock.ts` (`touchDormancy` +
`openDormancyProposal`) · handler
`src/routes/api/timegrama/mesimabetahalich.svelte` + ענף ב-dispatcher ·
חיווט `touchDormancy` ל-`applyToMission`, `finalizeAskAcceptance`,
`finalizeJoinAcceptance`, `timerStart`, `timerSave`, `updateMissionStatus` ·
`ArchiveObjectButton.svelte` (נקודת הכניסה — הדראוור של פתיחת הצעה) ·
qid `archivedObjects` + מסך `moach/[projectId]/archive` +
`src/lib/archive/archiveScreen.ts` + טאב בניווט (ליד ההצבעות) ·
28 טסטים נוספים (סה"כ 135).

**3ב׳ שהושלמה:** סילוק `mashabetahalich` דרך ה-`maap`ים — `credit` משאיר
את רישום המסירות על כנו, `waive` מארכב מחזורים שנפתחו ולא סופקו, ושניהם
עוצרים את המנוע (`status_mashab: closed`). `transfer` נדחה מפורשות: אין
לאן להעביר התחייבות משאב. `endOfCycle` **מתזמן בפועל** — נכתב
`archiveEffectiveFrom` ונוצר timegrama לאותו תאריך
(`timegrama/archiveEffective.svelte`), אחרת התאריך היה הבטחה שאיש לא
מקיים. `/api/monthi` מכבד `lifecycle` **ו**-`archiveEffectiveFrom`, כך
שמשאב מתחדש שאורכב מפסיק לפתוח מחזורים.

**פאזה 4 — מה יושם:** `ProposeEditButton.svelte` — נקודת הכניסה לעריכה
יזומה (תוספת שעות / עדכון שווי שעתי), שסוגרת סופית את
`Decision.moreHours`/`newHours`. **מה נשאר:** האירועים החתומים
(`src/lib/consent/specs/`) — shadow signing בלבד, ואפשר להוסיף אותו
בנפרד כשמתקדמים ב-PLAN_user_sovereign_consent.

**Exit:** הצעה שאיש לא הגיב לה מבשילה לבד בתום ה-restime; שעות שנצברו
מופיעות כ-`finnished-mission` ונכנסות לחלוקה; משימה שנשכחה מעל
`dormancyDays` פותחת הצעת שחרור לבדה ומתבטלת בשתיקה; האובייקט נראה
בארכיון.

### פאזה 4 — עריכה יזומה + חתימות

- **`editObject` מלא**: כפתור "בקש עדכון" ב-`missionInProgress.svelte`
  ובדף `moach/[projectId]/progress/[missionId]` — תוספת שעות, עדכון
  שווי שעתי, תאריכים. ברקמת יחיד מיידי, אחרת אותו קלף/מו״מ/timegrama.
  זה גם מה שסוגר סופית את `Decision.moreHours`/`newHours` הישנים.
- **אירועים חתומים** (`src/lib/consent/`): action חדש אחד
  `object.archive.propose`; `proposal.counter`, `decision.vote`,
  `consensus.timeout` הקיימים מקבלים שימוש חדש. specs ב-
  `src/lib/consent/specs/objectArchive.ts`, `shadowSignFromCookie`
  בלקוח, reducer + `ProjectState.objects[].lifecycle` ב-projection.
  אכיפה קריפטוגרפית בהתאם לפאזה 4 של `PLAN_user_sovereign_consent`.

---

## החלטות שהתקבלו (סבב אישור 1)

1. **`lifecycle`** — אושר כשם השדה.
2. **שני kinds נפרדים** — אושר: "הגיוני שאנשים ידעו בדיוק מה ההצעה".
   הקלף והתראה חייבים לומר במפורש אם ההצעה היא להסיר או לשנות.
3. **קונסנזוס כלל-רקמתי, פה-אחד או שתיקה** — אושר, "כמו בכל מקום יש
   timegrama שמחובר והתאריך שלו לפי restime".
4. **`release` ריבוני ומיידי** למבצע של אובייקט רדום ללא שעות — אושר,
   ובנוסף הוא יכול להציע סגירה מלאה של הצורך; **על הסגירה יש הצבעה**.
   מכאן התיבה "והצע לסגור את הצורך לגמריי" בטופס השחרור.
5. **זמן הרדימות הוא פרמטר, לא קבוע** — נקבע ברמת הרקמה (ביצירתה,
   לצד `restime`, ונערך דרך `dormtoM`) **וברמת המשימה**, כי יש משימות
   דחופות שרוצות לו״ז צפוף יותר וביטול השמה מהיר. הביטול הוא אוטומטי
   במובן שאיש לא צריך לפעול — הוא נעשה דרך הצעת שחרור שמבשילה בשתיקה,
   כדי שלמבצע יהיה `restime` להגיב.
6. **חובת נימוק** — קשיחה כשיש שעות שנצברו, מומלצת בשאר. אושר.
7. **משאבים בפאזה 3ב׳ נפרדת**, "מה שנוח" — עם דגש מפורש על **משאבים
   מתחדשים**: מכאן ה-outcome `endOfCycle` + `archiveEffectiveFrom`.
8. **`monter`/מנויים** נסגרים והלקוחות מקבלים התראה — אושר, ובמוצר עם
   מנויים פעילים ברירת המחדל היא `endOfCycle` ולא סגירה באמצע מחזור.

### נותר פתוח ליישום (החלטות קטנות שנלקחו כברירת מחדל)

- `dormancyDays` הוא **integer בימים**, nullable, ברירת מחדל גלובלית 30.
  (enum בסגנון `restime` נפסל — משימה דחופה צריכה רזולוציה חופשית.)
- שעון הרדימות נדחף על ידי פעילות אמיתית בלבד (טיימר, סטטוס, משימות-בת,
  דיון) — לא על ידי צפייה בדף.

---

## תכנית אימות

### Unit (Vitest)
- `proposeObjectArchive`: רקמת יחיד → `lifecycle: 'archived'` מיידית בלי
  Decision; רקמה מרובה → Decision + `negoarch[0]` + vote order 1 +
  timegrama + `archiveProposed`; יעד שכבר `archived` → נדחה; הצעה שנייה
  על אובייקט ב-`archiveProposed` → נדחית; שעות > 0 בלי `why` → נדחה.
- `voteOnDecision` (ענף archive): חתימה של כל החברים על הסבב העומד →
  החלה + `Decision.archived`; חתימה על סבב ישן → נדחית; לא-חבר → נדחה.
- `counterObjectChange`: `negoarch[1]` עם `mode:'keep'`, vote order 2,
  timegrama ישן `done` וחדש פתוח; הבשלה של `keep` → האובייקט **נשאר**
  והערכים הוחלו.
- `archive/apply.ts` per targetKind: `credit` יוצר `finnished-mission`
  נכון; `waive` לא יוצר; `transfer` זוקף למשימת היעד; `release` מחזיר
  את ה-open-mission לבריכה; ארכוב משימה פתוחה סוגר את ה-`ask`ים.
- `assessMembership`: קשר אחרון ⇒ `isLastTie`; כל אחד מסוגי הקשר
  מבטל אותו; שעות שנצברו מכריעות בלי שאילתה; החבר האחרון ברקמה לא מוסר.
- `endMembership`: כותב מחדש את `user_1s` בלי החבר ומשאיר את השאר; no-op
  כשהוא לא ברשימה; מסרב לרוקן רקמה.
- `applyObjectChange`: מסיים חברות כשזה הקשר האחרון (גם ב-`release`);
  לא מסיים כשיש קשר אחר או שעות; כישלון בבדיקה לא מונע את הארכוב.
- `dormancy.ts`: משימה עם שעות אינה רדומה; משימה עם טיימר פעיל אינה
  רדומה; משימה בת יומיים אינה רדומה; `dormancyDays` של המשימה גובר על
  זה של הרקמה, ושל הרקמה על ברירת המחדל 30.
- `touchDormancy`: הפעלת טיימר דוחפת את תאריך ה-timegrama; פעולה שאינה
  פעילות (צפייה) לא דוחפת.
- ענף `mesimabetahalich` ב-timegrama: פוקע → נוצר Decision
  `archScope:'release'`, `archSource:'dormancy'`; אם המשימה כבר
  `archived`/`released` — רק `done: true`.
- `endOfCycle`: הבשלה כותבת `archiveEffectiveFrom` ולא `archived`,
  ומייצר המחזור הבא מפסיק להנפיק אחרי התאריך הזה.
- `extractDecisions`: ממפה רק הצעות פתוחות שבהן אני עוד לא חתום על הסבב
  העומד.

### Integration
- happy path: propose → כולם מאשרים → archived + סינון מכל הרשימות.
- nego path: propose(archive) → counter(keep, 8ש׳) → approve → האובייקט
  חי עם ערכים חדשים ו-`finnished-mission` על 8 שעות.
- timeout path: propose → אין תגובה → הבשלה אוטומטית בענף ה-timegrama.
- הגנה: `getProjectFinancials`/חלוקות לא סופרים אובייקט מארוכב פעמיים
  (השעות נספרות דרך ה-`finnished-mission` בלבד).

### Manual (שני דפדפנים)
1. A מציע לארכב משימה פתוחה שאין עליה מועמדים → B רואה קלף, מאשר →
   המשימה נעלמת מ-`moach/open` ומהמאצ'ינג, מופיעה בארכיון עם הנימוק.
2. A מציע לארכב משימה בתהליך של B עם 12 שעות שנצברו, `credit` על 12 →
   B פותח מו״מ, מציע `keep` עם `hoursassinged` מוקטן → A מאשר → המשימה
   נשארת, השעות לא זוכו, הקלף נסגר לשניהם.
3. משימה רדומה (0 שעות, מעבר ל-`dormancyDays`) — B (המבצע) לוחץ
   "שחרור" → מיידי, בלי קלף לאיש, והצורך חוזר לבריכה הפתוחה. עם התיבה
   "והצע לסגור את הצורך לגמריי" מסומנת → השחרור מיידי ובנוסף נפתח קלף
   הצבעה לרקמה.
3ב. משימה עם `dormancyDays: 3` שלא נגעו בה 3 ימים → הצעת שחרור נפתחת
   לבדה עם `archSource: 'dormancy'`; B מקבל התראה, לא מגיב, ובתום
   ה-restime ההשמה מבוטלת והמשימה חזרה לבריכה.
3ג. אותה משימה, אבל B פותח מו״מ `mode:'keep'` עם תאריך יעד חדש → השעון
   מתאפס וההשמה נשמרת.
4. רקמת יחיד — ארכוב מוצר → מיידי.
5. שתיקה — A מציע, איש לא מגיב, אחרי פקיעת ה-timegrama האובייקט מארוכב
   ומסומן "אושר בשתיקה".
