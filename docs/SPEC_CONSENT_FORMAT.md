# מפרט: פורמט הנתונים החתום של שכבת ההסכמה (consent-v1)

> **מעמד**: מסמך נורמטיבי, evergreen. הוא מתאר את מה שהקוד **כבר עושה**
> (ספטמבר–אוקטובר 2026), לא תכנית. כל מה שנחתם, מגובב או מוצפן בשכבה
> המבוזרת — אירועי הסכמה, DeviceCert, מעטפות sealed, state roots — חייב
> להיות ניתן לשחזור **בייט-לבייט** בכל מימוש.
>
> **החוזה הוא ה-vectors**, לא הפרוזה: [`spec/consent-v1/`](../spec/consent-v1/).
> מימוש שעובר את כולם תואם; אם המסמך הזה והקבצים סותרים — הקבצים קובעים,
> והמסמך באג.
>
> **מימוש הייחוס**: TypeScript — `src/lib/crypto/`, `src/lib/consent/`,
> `src/lib/space/`. הוא רץ זהה בדפדפן, ב-Service Worker, ב-Node (שרת) ובתוך
> WebView של Tauri.
>
> **למה המסמך קיים**: כדי שמעבר עתידי של הליבה ל-Rust (WASM בדפדפן ובשרת,
> נייטיב ב-Tauri) יהיה החלפת מימוש ולא פיצול קונצנזוס. ההחלטה והתזמון —
> [HANDOFF_DISTRIBUTED_DB §8](./inprogress/HANDOFF_DISTRIBUTED_DB.md) ו-
> [PLAN_serverless_p2p_data §9](./inprogress/PLAN_serverless_p2p_data.md).

מילות חובה: **חייב** (MUST), **אסור** (MUST NOT), **רצוי** (SHOULD).

---

## 1. קידודים

| מה | קידוד |
|---|---|
| בינארי בשדות (`sig`, `id`, `iv`, `ct`, מפתחות) | **b64url בלי ריפוד** (RFC 4648 §5) |
| מפתח ציבורי של מכשיר (`devicePubKey`, `parentDevicePubKey`) | b64url של **SPKI DER**. Ed25519 = 44 בייט (`302a300506032b6570032100‖pk`), P-256 = 91 בייט, נקודה לא-דחוסה |
| מכשיר חותם (`device`) | **אחת משתי צורות, שתיהן תקפות לנצח** (O-7): ה-SPKI כנ"ל, או **`deviceId` = b64url(SHA-256(SPKI DER))**, 43 תווים. מחרוזת של 43 תווים שהיא b64url קנוני של 32 בייט היא `deviceId`; כל דבר אחר הוא SPKI (אין SPKI באורך 32 בייט). המאמת מאתר את המפתח לפי כל אחת מהן; `deviceId` לא קנוני לא מאתר כלום → `unknown_or_revoked_device`. מפתח הוא של משתמש: `deviceId` של מפתח שאינו של `actor` לא נמצא |
| זמנים (`ts`, `notBefore`, …) | מילישניות מ-Unix epoch, מספר JSON |
| כסף | `{ amount: string, code: string }` — `amount` = מספר שלם של יחידות קטנות (אגורות) כמחרוזת עשרונית. **לעולם לא float** (החלטה D-12, `src/lib/crypto/money.ts`) |
| טקסט | UTF-8 |

**b64url קנוני בלבד.** מפענח מחמיר (כמו `base64` ב-Rust) דוחה ביטים
עודפים שאינם אפס בתו האחרון; `atob` מקבל אותם. מכיוון שמחרוזת ה-`sig`
נכנסת ל-`id`, שתי כתיבות של אותם בייטים = אותה חתימה תחת שני מזהים.
לכן מאמת **חייב** לדחות `sig` כש-`encode(decode(sig)) ≠ sig`
(`bad_sig_encoding`; vector: `signatures.json › non-canonical-sig-encoding`).

**`deviceId` (B4, נובמבר 2026).** בשלב הזה רק **קריאה**: חותמים ממשיכים
לפלוט SPKI עד מתג נפרד, כי `deviceId` לבדו לא ניתן לאימות — המפתח חייב
להגיע קודם למאגר המפתחות. מפתחות במאגר (שרת: `consentStore`, לקוח:
`peerKeys`) נשארים ממופתחים לפי SPKI; `deviceId` מותאם מול המפתחות של
`actor` (`src/lib/crypto/deviceId.ts`). `epoch.wraps` (§9) ממופתח לפי
ה-SPKI של המכשיר המקבל ולא לפי `device` של אירוע, ולכן לא מושפע.
vectors: `signatures.json › device-id-event`, `device-cert-by-device-id`,
ו-`device-id-of-unknown-key` / `-of-another-key` / `-non-canonical-spelling`;
לכל מפתח ב-`keys` יש `deviceId`.

## 2. JSON קנוני

RFC 8785 (JCS) **ועוד שלושה כללים שלנו**. קוד: `src/lib/crypto/canonical.ts`.
Vectors: `canonical.json`.

### 2.1 הבסיס (JCS)
- בלי רווחים. מערכים שומרים סדר.
- **מספרים**: כל מספר הוא IEEE-754 double, ומודפס באלגוריתם
  ECMAScript `Number::toString` (`1e+21`, `1e-7`, `0.000001`, `-0` → `0`).
  `NaN`/`Infinity` — שגיאה.
  - ⚠ מימוש שמנתח שלמים במדויק (`serde_json` ל-`u64`) **אינו תואם**:
    `9007199254740993` חייב להפוך ל-`9007199254740992`. ב-Rust: לנתח הכל
    ל-`f64` ולהדפיס עם `ryu-js`.
- **מחרוזות**: נמלטים רק `"` `\` ו-U+0000–U+001F (`\b \t \n \f \r`, אחרת
  `\u00xx` באותיות קטנות). `/`, DEL ו-U+2028 נפלטים כמו שהם.
- **מפתחות** ממוינים לפי **יחידות קוד UTF-16** — לא לפי בייטי UTF-8.
  השניים מתפצלים בתווים אסטרליים מול U+E000–U+FFFF (אימוג'י ממוין *לפני*
  U+E000). ב-Rust: להשוות `a.encode_utf16()` ל-`b.encode_utf16()`, לא
  `BTreeMap<String,_>`.
- ערך `undefined` (ב-JS) — המפתח מושמט.

### 2.2 התוספות שלנו
1. **NFC** — כל מחרוזת וכל מפתח מנורמלים ל-NFC **לפני** פליטה. האירוע
   השמור יכול להכיל טקסט לא-מנורמל (`café`); החתימה, ה-id וה-state
   root רואים את צורת ה-NFC. מימוש חייב לנרמל בעצמו, לא לסמוך על הקלט.
2. **מיון אחרי נרמול**, ו**שני מפתחות שמתמזגים תחת NFC = שגיאה**.
   (עד אוקטובר 2026 המימוש מיין לפני הנרמול; ההבדל קיים רק למפתחות לא-NFC,
   ששום יצרן אצלנו לא פולט — שמות שדות ומזהים הם ASCII.)
3. **surrogate בודד = שגיאה**, במחרוזת ובמפתח. UTF-8 מחמיר לא יכול להחזיק
   אותו, כך שגוף כזה היה ניתן לאימות רק ב-JS.

גוף שנכשל בכללים האלה **אסור** לחתום, ומאמת **חייב** לדחות אותו
(`non_canonical_body`).

## 3. אובייקט חתום

כל אובייקט עם `{ actor, device, sig, id }` — אירוע, DeviceCert, מעטפת
sealed — עובר באותו צינור (`src/lib/crypto/sign.ts`, `verify.ts`):

```
body      = האובייקט בלי id ובלי sig
sig       = Sign(privateKey, canonical(body))            → b64url
id        = b64url(SHA-256(canonical(body ∪ {sig})))      — כלומר האובייקט בלי id
```

| אלגוריתם | חתימה |
|---|---|
| **Ed25519** (ברירת מחדל) | RFC 8032, טהור (בלי prehash), 64 בייט |
| **ECDSA-P256** (גיבוי) | SHA-256, פורמט **IEEE P1363 `r‖s` 64 בייט — לא DER** |

**ECDSA low-S (O-2, נסגר נובמבר 2026).** `(r, s)` ו-`(r, n − s)` מאומתות שתיהן,
וה-id מחושב על הגוף **כולל** החתימה — כלומר אותו מעשה חתימה יכול לצאת בשני ids.
- **חותם חייב** לפלוט `s ≤ n/2` (n = סדר החבורה של P-256). WebCrypto לא שולט
  בזה, ולכן `signCanonical` מנרמל אחרי החתימה (`$lib/crypto/lowS`) ולפני חישוב ה-id.
- **מאמת חייב** לקבל את שתי הצורות. אירועים שנחתמו לפני הנרמול נשארים תקפים
  לנצח (אינווריאנט 1). מאמת שדוחה high-S מפצל רקמה.
- vector: `signatures.json › ecdsa-p256-high-s-event` (+ `lowSSig`).

**Ed25519 קפדני (B3, O-1, נובמבר 2026).** ספריות Ed25519 לא מסכימות בקצוות, וחתימה
שעוברת רק באחת מפצלת רקמה. לכן הכלל כתוב כאן ונבדק **לפני** `crypto.subtle.verify`
(`src/lib/crypto/ed25519Strict.ts`):
1. **המפתח A**: קידוד קנוני (y < p, בלי "‎−0"), על העקום, **בתת-החבורה מסדר ראשוני**
   (‎[L]A = O). מפתח שלא עומד בזה לא מציין שום מכשיר (`unknown_or_revoked_device`),
   ונדחה גם ברישום (`keys/register`, `devices/pair` → 400).
2. **S < L**.
3. **R ≠ קידוד נקודת האפס** (`0100…00`).
4. המשוואה **ללא cofactor**, ו-R מושווה כבייטים (RFC 8032 §5.1.7 כפי ש-OpenSSL מממש) —
   זה מה ש-`crypto.subtle.verify` עושה.

מה WebCrypto עושה **בלי** הכלל, על `signatures.json › ed25519Edge`. ‏Node 22
(OpenSSL) נבדק 2026-11-06, ו-Node 24.22 (OpenSSL 3.5) נבדק 2026-11-27. **סביבות
הריצה לא מסכימות זו עם זו**, ושתיהן בשימוש (פיתוח מקומי על 22, ‏וה-VPS על 24).
זו בדיוק הסיבה שהכלל רץ לפני WebCrypto: איתו התשובה זהה בכל מקום.

| מקרה | Node 22 לבד | Node 24 לבד | הכלל |
|---|---|---|---|
| `honest` | מקבל | מקבל | מקבל |
| `s-plus-l` | דוחה | דוחה | דוחה (2) |
| `identity-key` — A = O, ‏R = O, ‏S = 0 | **מקבל, על כל הודעה** | דוחה | דוחה (1) |
| `order-2-key` | **מקבל** | דוחה | דוחה (1) |
| `non-canonical-identity-key` (y = p+1) | **מקבל** | דוחה | דוחה (1) |
| `mixed-order-key` — A + T מסדר 2 | **מקבל** (כש-k זוגי) | **מקבל** (כש-k זוגי) | דוחה (1) |
| `identity-r` — R = O, ‏S = k·a | **מקבל** | דוחה | דוחה (3) |

ה-vectors האלה הם שלשות גולמיות (מפתח, הודעה, חתימה) עם `expect` ו-`reason`
(הכלל הראשון שנכשל); הן נבנות מה-seed של alice בחתימת RFC 8032 ידנית, ולכן
דטרמיניסטיות. דפדפנים (BoringSSL, NSS, CryptoKit) לא נבדקו — ובגלל זה הכלל רץ
לפניהם ולא סומך עליהם. מפתח ישר עומד תמיד בכלל, ולכן שום אירוע אמיתי לא נפסל.

סדר האימות (והסיבה שחוזרת):
1. `device` לא ידוע או מבוטל, או מפתח Ed25519 חלש (כלל 1) → `unknown_or_revoked_device`
2. `sig` לא מתפענח או לא קנוני (§1) → `bad_sig_encoding`
3. הגוף לא קנוני (§2.2) → `non_canonical_body`
4. Ed25519: ‏S ≥ L או R = O (כללים 2–3), או החתימה לא מאומתת → `bad_signature`
5. ה-id לא תואם → `bad_id`

עוגן בלתי-תלוי: `signatures.json › rfc8032` הוא RFC 8032 §7.1 TEST 1 — מוכיח
שמסלול ייבוא המפתח (seed → מפתח ציבורי → חתימה) תקני.

## 4. ConsentEvent

`src/lib/consent/event.ts`. שדות החובה: `v:1, id, actor, device, action,
subject:{type,id}, parents:string[], ts, nonce, sig`. אופציונליים:
`predicate, parentStateRoots, stateRoot, delta, quorum`.

- **`v` = 1 או 2 (B5, נובמבר 2026).** שתי הגרסאות תקפות לנצח, ובאותה שרשרת.
  `v: 2` אומר שלושה דברים: (א) `predicate`, אם קיים, הוא אובייקט, ו-`what` בו, אם קיים,
  הוא boolean — אחרת האירוע **לא תקף בצורה** (`isConsentEventShape`), גם בחתימה טובה;
  (ב) רק `what === true` הוא "כן" (ב-`v: 1` נשאר `Boolean(what)`, §6.4); (ג) ההתחייבויות
  שלו (`parentStateRoots`, `stateRoot`) מחושבות ב-state root v3 (§7), ושל `v: 1` ב-v2.
  מה שהחותם פולט נקבע במקום אחד, `src/lib/consent/emitFormat.ts` — **כבוי**: `v: 1` ו-SPKI.
  מדליקים רק אחרי שכל הלקוחות מריצים את הקוראים (לקוח ישן מפיל `v: 2` כצורה לא מוכרת).
  vectors: `events.json › format-v2-mixed` ו-`shapeRejects`.
- **כל שדה חדש — אופציונלי, לנצח.** אירוע ישן חייב להישאר תקף.
- `parents` = מזהי אירועים (DAG). זיוף אב משנה את כל צאצאיו.
- מרחב ה-`action` — `ACTIONS` ב-`event.ts`. פעולה לא מוכרת היא **חוקית**
  (נשמרת, מסונכרנת), ראו §6.3.

**DeviceCert** (T7, `src/lib/crypto/deviceCert.ts`): אובייקט חתום עם
`kind:'deviceCert'`, `device` **מציין את** `parentDevicePubKey` (המכשיר החותם —
אותו SPKI, או ה-`deviceId` שלו, §1), `actor = userId`. נדחה אם חותם על עצמו, אם `actor≠userId`, או מחוץ לחלון התוקף ±5 דק'.

**מעטפת sealed** (S3a, `src/lib/space/e2e/seal.ts`): אובייקט חתום עם
`kind:'sealed'` — §9.

## 5. ייחוס פרויקט

`project(events, projectId)` מתחיל מ-`emptyState(projectId)`. `projectId`
null פירושו "הראשון שנראה" (`project.create`/`project.join` קובעים אותו;
אירועים של פרויקט אחר אחרי זה — no-op).

### 5.1 חותמים מעבר לחברים — שותפויות רקמה (K5, דצמבר 2026)

`docs/inprogress/PLAN_RIKMA_AS_PARTNER.md` §2.1. רקמה יכולה להחזיק חלק ברקמה אחרת
(`rikma-stake`, `status: active`). מאותו רגע ההסכמה על פעולה ב**מארחת** נספרת על
קבוצה גדולה מ-`members`:

```
signers(host, scope) = members(host)                                    אם scope ≠ value
                     = members(host) ∪ members(כל רקמה בסגור(host))      אם scope = value
```

- **הסגור** — כל רקמה שמחזיקה, ישירות או דרך שרשרת, חלק במארחת; רק קשתות `active`,
  בלי הגבלת עומק. הגרף חסר מעגלים (נבדק ביצירה ובהבשלה), ולכן הסגור סופי
  (`$lib/stake/stakeGraph.ts › stakeClosure`).
- **איחוד של אנשים**, לא סכום קולות: אדם שחבר בשתיהן חותם פעם אחת. הרקמה שדרכה
  הוא חותם נרשמת בהצבעה כ-`via_project` — לתצוגה בלבד, היא לא משנה את הספירה.
- **scope** נקבע לכל `kind` ולכל זרימה במניפסט אחד, `$lib/stake/decisionScope.ts`
  (`value | internal | bilateral`), ובדיקה נכשלת על `kind` שלא סווג. ספק = `value`.
- **נקרא חי**, כמו `members` היום: חבר שהצטרף לרקמה שותפה באמצע סבב הוא חותם מיד.
  אין "צילום" של החותמים בפתיחת סבב.
- **בשרת** הספירה עוברת בדלת אחת, `$lib/server/stake/quorum.ts › quorumIds`. כשקריאת
  הגרף נכשלת ההצבעה נכשלת, ולא מבשילה בלי חותמי השותפה (שגיאת הרשאה היא היוצא
  מן הכלל: תפקיד שלא יכול לקרוא את האוסף גם לא יכול היה ליצור בו קשת).

**מה זה אומר לשכבה המבוזרת.** `ProjectState` (§7.1) לא מחזיק את גרף השותפויות, ו-QuorumProof
(`quorum.ts`) סופר על `state.members`. לכן כל עוד הכלל הזה לא נכנס לפרוטוקול, הוכחת quorum
של פעולת `value` במארחת שיש לה שותפה פעילה **לא מספיקה לבדה**: חסרים בה החותמים של
השותפה, והאמת היא של השרת (S2b — צל בלבד). הכנסה לפרוטוקול דורשת שני דברים, ושניהם
שינויי אימות: (א) אירוע `stake.*` שמקפל את הקשתות לתוך ה-state (ומתחייב אליהן ב-state
root), ו-(ב) `quorum.ts` שסופר על `signers(state, scope)` במקום `members`. ראו O-11.

## 6. Projection — `project(events) → ProjectState`

`src/lib/consent/projection.ts`. פונקציה טהורה. vectors: `events.json`.

### 6.1 סדר (topoSort)
1. הקלט מכיל כל `id` פעם אחת לכל היותר.
2. אב שלא נמצא בקבוצה **מתעלמים ממנו** לצורך הסדר (dangling).
3. Kahn: בכל צעד, מבין המוכנים, הקטן לפי `(ts, id)` — `ts` מספרית, `id`
   ביחידות קוד UTF-16 (`compareIds`; **אסור** `localeCompare`).
4. מעגל (לא אמור לקרות עם מזהי hash) — השאר נדבקים בסוף, ממוינים `(ts, id)`.
5. התוצאה לא תלויה בסדר הקלט (ה-vectors בודקים גם סדר הפוך).

### 6.2 dedupe
מפתח: `` `${actor}|${subject.type}:${subject.id}|${action}|${order}` ``, כש-
`order = predicate.order ?? 0` עובר **ECMAScript ToString**. מכל מפתח נשמר
האירוע עם ה-`ts` הגדול ביותר; בשוויון — הראשון בסדר הטופולוגי. ואז מפעילים
את השורדים בסדר הטופולוגי.
- ⚠ `order: 1` ו-`order: "1"` הם **אותו מפתח** (vector
  `dedupe-tostring-and-dangling`).
- ⚠ `time.tick` של start ושל stop בלי `order` חולקים מפתח — רק המאוחר שורד
  (vector `rikma-lifecycle` s08).

### 6.3 קיפול
`applyEvent`: `reducers[action]` אם קיים, ואז `asOf = max(asOf, ev.ts)` —
**גם לפעולה בלי reducer** (`epoch.rotate`, `epoch.grant`, `vault.*`,
`recovery.*`, ופעולות עתידיות). מימוש שמסנן פעולות לא מוכרות לפני הקיפול
יקבל `asOf` אחר ו-root אחר.

### 6.4 סמנטיקה של JS שה-reducers נשענים עליה
ה-reducers מוגדרים ע"י מימוש הייחוס + ה-vectors. מי שמממש מחדש חייב לשחזר:

| התנהגות | פירוט | vector |
|---|---|---|
| **truthiness** | `Boolean(predicate.what)`: `false, 0, -0, "", null`, חסר → לא; **כל השאר כן — כולל המחרוזת `"false"`** | s07 |
| `typeof x === 'number'` | כולל שברים (`hours: 12.5`) | s04 |
| **`BigInt(string)`** | ECMAScript StringToBigInt: מקצץ רווחים (`" 12050 "` → 12050), `""` → 0, מקבל `0x10`; `"12.5"`/`"1e3"` → שגיאה (הדלתא מדולגת). גודל לא מוגבל | s27 |
| `Map` / `Set` | **סדר הכנסה**; עדכון מפתח קיים שומר מקומו; מחיקה (`member.away` back) מוציאה. ב-Rust: `IndexMap` עם `shift_remove`, **לא** `swap_remove` | — |
| מיון מחרוזות | `Array.prototype.sort()` = יחידות קוד UTF-16 | — |
| חשבון | IEEE-754 double (`timeTick`, סכומי שעות) | s09 |

### 6.5 מפתח ה-dedupe — escaping (O-5, נסגר נובמבר 2026)
```
key = esc(actor) "|" escType(type) ":" esc(id) "|" esc(action) "|" esc(ToString(order ?? 0))
esc(s)     = every \ in s becomes \\ , then every | becomes \|
escType(s) = esc(s), then every : becomes \:
```
(תווים גולמיים, לא כתיב JSON: backslash בודד הופך לשניים.)
עד B5 המפתח היה החיבור בלי escaping, ו-`id:"x|a", action:"b"` התנגש ב-`id:"x", action:"a|b"`.
ה-escape הוא **הזהות** על כל מחרוזת בלי `\\` ו-`|` (ו-type בלי `:`) — כלומר על כל מפתח
שיצרן כלשהו כתב אי-פעם — ולכן אף מפתח, root או עמודת `dedupeKey` ב-Strapi לא זזו.
**אחד לשתי הגרסאות**: הצבעה חוזרת ב-`v: 2` מחליפה את ה-`v: 1` של אותו חבר. ה-ToString
של `order` נשאר (1 ו-"1" = אותו מפתח, `dedupe-tostring-and-dangling`).

### 6.6 הגדרות רקמה — `project.amend` (A2b, נובמבר 2026)

`predicate = { path, value, decisionId?, order }`. ה-reducer קובע `settings[path] = value`
ולא קורא שום שדה אחר. מה שמחייב מימוש שני הוא אוצר המילים, כדי ששני מימושים יקראו
את אותו path כאותו דבר. מקור יחיד: `src/lib/consent/specs/projectAmend.ts`.

| path | ערך |
|---|---|
| `name`, `publicDescription`, `descripFor` | מחרוזת אחרי trim; ריקה = `null` ("נמחק") |
| `links/website` · `links/facebook` · `links/github` · `links/discord` · `links/drive` · `links/twitter` · `links/whatsapp` | כנ"ל |
| `restime` | **הקוד** (`'feh'`, …), לא מילישניות |
| `pic` | מזהה ה-upload כמחרוזת |
| `codeLicense` | `{ license, openYears }` אחרי `normalizeLicenseChange` |
| `values` | **כל** הקבוצה אחרי השינוי, ids כמחרוזות, ממוינים ביחידות קוד |
| `address` / `look` | מה שהוחל בפועל, אחרי הוולידציה מחדש |
| `nameKind` | `'brand'` / `'descriptive'`, או `null` = המנוע מחליט אם השם הוא מותג |

- **הערך המלא, לא דלתא.** שני amends של אותו path מתקפלים לפי הסדר הטופולוגי בלבד.
- **`order` = `"<path>#<decisionId | direct>"`.** מפתח ה-dedupe (§6.2) לא כולל את ה-path,
  ולכן `order` קבוע היה מקפל כל amend של חבר לאחרון שלו. עם ה-path: Decision שנחתם
  פעמיים מתקפל לאחד, ועריכה ישירה מאוחרת של חבר מחליפה את הקודמת שלו.
- **נחתם כשהשינוי נכנס לתוקף** (עריכה ישירה, ה-yes האחרון, שתיקה), לא כשהוא מוצע. הצעה
  היא `decision.create` עם `{kind, ref: path, value}` ואחריה `decision.vote`.
- ה-`project.amend` של `rikma-lifecycle` s30 (`restime: 86400000`) קדם לאוצר המילים
  ונשאר כמו שהוא: ה-reducer שומר כל ערך, וה-vector קפוא.
- vector: `events.json › rikma-settings`.

### 6.7 הכסף שחלוקה הזיזה — `tosplit.settle` (דצמבר 2026)

`subject = tosplit:<id>`, `predicate = { order, entries: [{ member, amount }] }`.

- **`order` = השלב**: `"approved"` (החלוקה אושרה: הרשומות שאינן נותן או מקבל) או
  `"received"` (ההעברה האחרונה התקבלה: הנותן והמקבל). שני השלבים הם הכללים של
  `$lib/consent/rikmaBalances`.
- **`amount`** = אגורות, מחרוזת של מספר שלם, אולי שלילי (`^-?\d{1,18}$`). ה-reducer מוסיף
  אותו ל-`balances[member]`.
- **נספר פעם אחת לכל (חלוקה, שלב), מי שלא יחתום.** הסימון הוא
  `rounds["tosplit.settle:<id>:<order>"]` סגור (`current: 0`, `start = reachedAt = ev.ts`,
  `decision: "approve"`). הראשון בסדר הטופולוגי קובע; הבאים לא משנים כלום.
- **הכל או כלום**: רשימה ריקה, חבר שחוזר פעמיים, סכום פגום או שלב לא מוכר ⇒ האירוע לא
  עושה דבר ולא מסמן. כך גם חותם שאינו חבר (כשיש חברים ב-state).
- לא דורש `tosplit.create` בשרשרת: ריצה מתוזמנת נוצרת בשרת.
- **מגבלה ידועה**: בלי quorum, כמו `haluka.approve`. היום Strapi קובע את הסכום והשרשרת
  רושמת אותו; לפני שהשרשרת תהיה המקור, השלב צריך QuorumProof.
- vector: `events.json › split-settled`.

### 6.8 המספרים שאישור שעות עומד מאחוריהם — `terms` (V1 של PLAN_VALUE_LEDGER, דצמבר 2026)

`mission.approve.vote` על `finiapruval:<id>`: ‏`predicate = { what, why?, order, terms? }`,
‏`terms = { minutes, perhour, amount }`. מקור יחיד: `src/lib/consent/specs/workTerms.ts`.

- **`minutes`** = מספר שלם ≥ 0. **`perhour`** = שווי שעה, מספר ≥ 0. **`amount`** = אגורות, מחרוזת של
  מספר שלם, במטבע הרקמה: `round(h × perhour × 100)`, כש-`h` הוא `minutes / 60` מעוגל ל-6 ספרות (‏`workValue`).
- **נחתם מה שהוצג לחבר**, ורק אם השרת רשם אותו דבר. כשהם לא זהים `terms` חסר, וההצבעה תקפה כמו
  כל הצבעה בלי `terms`. ‏`terms` קיים רק עם `what: true`.
- **בסיום משימה** `minutes` הוא מה שעוד לא דווח קודם, לרוב 0, ולא סך השעות של המשימה.
- **`order: 0` של מי שדיווח** הוא ה"כן" שלו על הדיווח שלו. הצעה נגדית היא "כן" בסבב הבא על שעות אחרות.
- אף reducer לא קורא את `terms`: ה-state וה-root זהים עם השדה ובלעדיו. קורא לא דוחה אירוע בגללו.
- vector: `events.json › hours-approval-terms`.

### 6.9 פנקס הערך — `ledger.post` (V2 של PLAN_VALUE_LEDGER, דצמבר 2026)

`subject = project:<id>`, `predicate = { order, entries: [{ account, source, from, to, basis?, because? }] }`.
מקור יחיד: `src/lib/consent/ledger.ts`.

- **`account`** = הספר ובעל החשבון. ‏`value/user:<id>`, `value/rikma:<id>` (רקמה שותפה) או `value/none` (הבעלים כבר לא קיים) = כמה הביא.
  ‏`held/user:<id>` או `held/none` = כמה מכספי הרקמה נמצא אצלו (V3).
- **`source`** = השורה שממנה בא המספר. ב-`value/`: ‏`finnished-mission:55`, ‏`rikmash:12`, ‏`stipend-payment:7`. ב-`held/`: ‏`sale:3` (מכירה שעוד לא
  חולקה), ‏`tosplit:9` (חלוקה שאושרה וההעברות שלה עוד לא התקבלו כולן), ‏`haluka:4` (חלק של רקמה שותפה שמחכה לה אחרי שהחלוקה נסגרה).
- **`from`, `to`** = אגורות, מחרוזת קנונית של מספר שלם (`^(0|-?[1-9]\d{0,17})$`), ושונים זה מזה.
- **רשומה נספרת רק אם `from` הוא בדיוק מה שיש כרגע לאותו מקור באותו חשבון** (מקור שלא נראה = 0). אז הוא נהיה
  `to`. רשומה שלא ממשיכה מדולגת לבדה, והאחרות באותו אירוע נספרות. לכן אותה גדילה שנחתמה בשני מכשירים נספרת
  פעם אחת, ותיקון הוא רשומה נוספת עם `to` נמוך יותר.
- **סכום החשבון** = סכום המקורות שלו. **שווי הרקמה** = סכום כל חשבונות `value/`. **הכסף שעוד לא חולק** = סכום כל חשבונות `held/`.
- הכללים של `held/` במקום אחד, `src/lib/consent/heldSources.ts`: בכל רגע, מה שנכנס = `held` + `balances` + מה שיצא לאתר ולרקמות שותפות.
- קורא מלפני V3 מקפל את `held/` כמו כל ספר, ולכן ה-root שלו זהה. הוא רק לא מציג אותו.
- מקור שהגיע ל-0 נמחק מה-state, וחשבון בלי מקורות נמחק גם הוא.
- **הכל או כלום רק לצורה**: רשימה ריקה, שדה פגום או מקור שחוזר פעמיים באותו חשבון ⇒ האירוע לא עושה דבר. כך גם
  חותם שאינו חבר (כשיש חברים ב-state) ו-`subject` שאינו `project`.
- **`order`** = רגע החתימה במילישניות. הוא רק מבדיל בין אירועים של אותו חותם (§6.2); אין לו משמעות אחרת.
- **`basis`** (`{ minutes, perhour }`) ו-**`because`** (האישורים שמאחורי הגדילה) לא נקראים בקיפול. ‏`src/lib/consent/ledgerAudit.ts`
  משווה אותם ל-`terms` של ההצבעות (§6.8, ‏§6.10).
- **מגבלה ידועה**: בלי quorum, כמו `tosplit.settle`. חבר יכול לחתום על מספר שגוי; המכשיר הבא שמסתנכרן מחזיר אותו למה
  שבשרת. האכיפה היא V4.
- קורא מלפני V2 מתעלם מהאירוע, וה-root שלו (v2) לא מושפע.
- vectors: `events.json › value-ledger`, ‏`held-money`.

### 6.10 המספר שאישור משאב או מלגה עומד מאחוריו — `value.vote`, ‏`value.timeout` (V2ב של PLAN_VALUE_LEDGER, דצמבר 2026)

`subject` = `maap:<id>` (משאב, מחזור של משאב, קבלת מלאי) או `stipend-payment:<id>`. מקור יחיד: `src/lib/consent/specs/valueTerms.ts`.

- **`value.vote`**: ‏`predicate = { what, why?, order, terms? }`, ‏`terms = { moves: [{ account, amount }], basis? }`.
  - **`moves`** = איזה חשבון זז ובכמה: `account` הוא `value/user:<id>` ומופיע פעם אחת, `amount` הוא אגורות, מחרוזת של מספר שלם
    שאינו 0 (שלילי = ויתור). רשימה ריקה = ה"כן" לא מזיז שווי: מתנה, ספירת פתיחה, "לא הגיע כלום".
  - **`basis`** = ‏`{ units, price }` במשאב לפי יחידות, או `{ paid, from, to }` במלגה: כמה כסף עבר (אגורות), ממי ולמי (`user:<id>`).
  - `terms` קיים רק עם `what: true`, ורק כשמה שהוצג לחבר זהה למה שהשרת רשם, כמו ב-§6.8.
- **`value.timeout`**: ‏`predicate = { order, expectedEnd, attestedNow }`. הזמן של הסבב `order` עבר בלי תשובה. לא `consensus.timeout`:
  ה-reducer שלו מחפש תביעת מכירה לפי המספר בלבד, ולמשאב ולהחלטה יכול להיות אותו מספר.
- **סבבים**: הצעה נגדית על סכום היא "כן" בסבב הבא. במלגה, "הגיע פחות" הוא "כן" של המקבל בסבב 1.
- **מתי זה אושר** (‏`ledgerAudit.ts`): רק הסבב האחרון, ורק כשכל המספרים בו זהים. במשאב: כל החברים חתמו עליו, או `value.timeout`
  בלי התנגדות. במלגה: המקבל (`basis.to`) חתם, או שהמשלם (`basis.from`) חתם ויש `value.timeout`.
- כל `move` הוא ראיה לשורה אחת בפנקס, פעם אחת, ורק באותו `account`.
- אף reducer לא קורא אותם: ה-state וה-root לא זזים. קורא מלפני V2ב מתעלם.
- vector: `events.json › value-approval-terms`.

### 6.11 "הכסף אצלי" — `held.confirm` (V3 של PLAN_VALUE_LEDGER, דצמבר 2026)

`subject = project:<id>`, `predicate = { order, holds: [{ source, amount }], why? }`. מקור יחיד: `src/lib/consent/specs/heldConfirm.ts`.

- **מי שחותם הוא המחזיק**, והוא מדבר רק על `held/user:<הוא עצמו>`. ‏`source` ו-`amount` כמו ב-§6.9.
- **המילה האחרונה שלו על מקור קובעת**, ורק אם הסכום בה זהה לסכום שבפנקס. סכום שהשתנה מחכה למילה חדשה.
- מכירה שהמחזיק דיווח בעצמו (`sale.record`) או אישר בהצבעה היא כבר המילה שלו, ולא צריך `held.confirm`.
- **`why: "device-match"`** = המכשיר של המחזיק חתם אחרי שהשווה לשרת, ולא לחיצה של אדם. כך נחתמות מכירות מהחנות, מה-API, מעסקה ומתרומה.
- **שתיקה לא הופכת למילה**: כסף שנרשם על מי שלא ענה בזמן נשאר "ממתין למחזיק", והמכשיר שלו לא חותם במקומו.
- אף reducer לא קורא אותו: ה-state וה-root לא זזים. קורא מלפני V3 מתעלם.
- vector: `events.json › held-money`.

## 7. State root

`src/lib/consent/stateRoot.ts`. שתי גרסאות, תקפות לנצח: **v2**, ו-**v3** (B5) = v2 בלי
`eventId` בהצבעות של `tosplits` ו-`stageVotes` (O-3, §7.3). `v: 1` מתחייב ב-v2, `v: 2` ב-v3;
snapshot ו-genesis נושאים `stateV` משלהם ומאומתים בה (חסר = 2). `STATE_ROOT_VERSION` = מה
שה-build **כותב** (2 כל עוד המתג כבוי). מגבלה ידועה: state ששוחזר מ-snapshot v3 לא מחזיק
`eventId` של הצבעות, ולכן root v2 עליו לא אמין — התחייבות של `v: 1` אחריו נבדקת מול השרשרת
המלאה, לא מול ה-snapshot.

```
stateRoot = b64url(SHA-256(canonical(normalizeState(state))))
```

### 7.1 normalizeState (v2)
אובייקט עם `v, projectId, asOf, members, balances, tosplits, rounds, sales,
saleClaims, missions, halukas, decisions, stageVotes, timers, forums,
meetings, away, settings`.
- `Set<string>` → מערך ממוין. `Map<K,V>` → מערך `[K, normalize(V)]` ממוין
  לפי K. `bigint` → מחרוזת עשרונית. `undefined` → מושמט.
- `snapshots` **לא** נכלל (attestation על root לא יכול להיות חלק ממנו).
- הצורה המדויקת של כל ערך: `normalizedState` ב-`events.json`.
- **כל שינוי מבני ⇒ bump ל-`STATE_ROOT_VERSION` + `stateRestore.ts`.**
- **v3 נושא גם `ledger`** (§6.9): `[[account, [[source, amount]]]]`, ממוין, ומושמט כשהוא ריק. נוסף לפני שמשהו נחתם
  ב-v3, ולכן בלי bump. ‏v2 לא מכיר אותו בכלל: replica ששוחזר מ-snapshot v2 מתחיל בלי פנקס, והמכשירים פותחים אותו מחדש.

### 7.2 מה האירוע מתחייב אליו
- `parentStateRoots[i]` = root של הקיפול על **סגור האבות** של `parents[i]`.
- `stateRoot` = root של הקיפול על סגור האבות של כל ה-`parents` + האירוע עצמו.
- (`commitment.ts`; vector: s34 נושא את שניהם, ונבדק במצב strict.)

### 7.3 ✔ נסגר ב-v3: אירוע שה-reducer שלו קורא את `ev.id` (O-3)
**ההכרעה (B5)**: v3 משמיט את `eventId` מהצורה המנורמלת (הוא נשאר ב-state בזיכרון), ולכן
הצבעה `v: 2` יכולה להתחייב ל-root של עצמה (vector: `format-v2-mixed` › m08). ב-v2 זה
נשאר בלתי אפשרי, כמתואר:

`tosplit.vote` וכל ההצבעות דרך `stageVote` (וגם `decision.vote` גנרי) כותבות
`eventId: ev.id` לתוך ה-state. אבל `id` הוא hash שכולל את החתימה, שחותמת על
`stateRoot` — **הצבעה לא יכולה להתחייב ל-root של עצמה**. כרגע אף יצרן לא
פולט `stateRoot` על אירוע בודד (רק snapshots, שמוחרגים), כך שזה לא באג פעיל.
לפני שמפעילים התחייבויות על הצבעות צריך להחליט: להוציא את `eventId` מהצורה
המנורמלת (bump ל-v3), או להגדיר שה-root מחושב עם placeholder ל-id של האירוע
עצמו.

## 8. פרוטוקול ה-Space

`src/lib/space/protocol.ts`. `spaceId` תואם `^[A-Za-z0-9:_-]{1,80}$`
(`project:<pid>`, `vault:<pid>`). **heads** = אירועים שאף אירוע בקבוצה לא
מצביע עליהם, ממוינים ביחידות קוד UTF-16 (`expect.heads` ב-vectors).
**diff** = כל מה שמחוץ לסגור האבות של ה-heads של הצד השני, בסדר topoSort.

## 9. הצפנה קבוצתית (S3a)

`src/lib/space/e2e/`. vectors: `e2e.json`.

- **מפתח epoch**: 32 בייט, AES-256-GCM. התחייבות:
  `kc = b64url(SHA-256(UTF-8("freemates-epoch-kc-v1") ‖ key))`.
- **מעטפת sealed**: `ct = AES-GCM(key, iv[12], aad, canonical(innerEvent))`,
  תג 16 בייט מוצמד ל-`ct`.
  `aad = UTF-8(canonical({actor, device, epoch, kind:'sealed', spaceId}))`.
  המעטפת החיצונית היא אובייקט חתום (§3) עם `v:1, kind:'sealed', actor,
  device, spaceId, epoch, iv, ct, ts, nonce`. ה-relay מאמת רק אותה.
- **עטיפת מפתח (KEM)** — ECIES על ECDH P-256 (לא X25519: זה העקום שכל
  WebCrypto מספק):
  `shared = ECDH(eph, recipient)` (256 ביט) →
  `kek = HKDF-SHA256(salt = 32 בייט אפס, info = "freemates-epoch-wrap-v1", 256)` →
  `ct = AES-GCM(kek, iv[12], payload)` בלי AAD. נשלח `{epk: SPKI(eph), iv, ct}`.
  ה-vectors כוללים את `shared` ואת `kek` כדי לאתר פיצול בשלב הנכון.
- **עטיפה היברידית, v2** (C2, O-9; ‏`src/lib/space/e2e/kem.ts`) — למכשיר שיש לו
  ML-KEM-768 ב-WebCrypto יש גם זוג ML-KEM (פרטי non-extractable):
  `ss_ecdh = ECDH(eph, recipient.ecdh)`, ‏`(ss_mlkem, kemCt) = ML-KEM-768.Encaps(recipient.mlkem)` →
  `transcript = lp(epk) ‖ lp(recipient.ecdh) ‖ lp(kemCt) ‖ lp(recipient.mlkem)` (מפתחות כ-SPKI;
  `lp(x) = u32be(len(x)) ‖ x`) →
  `kek = HKDF-SHA256(ikm = ss_ecdh ‖ ss_mlkem, salt = SHA-256(transcript), info = "freemates-epoch-wrap-v2", 256)` →
  `ct = AES-GCM(kek, iv[12], payload)` בלי AAD. נשלח `{v:2, epk, kemCt, iv, ct}`;
  ‏`kemCt` באורך 1,088 בייט בדיוק (אחר ⇒ נדחה). עטיפה **בלי `v`** היא v1 וקריאה
  לנצח; `v` אחר מ-2 נדחה. לפתיחת v2 צריך **את שני** המפתחות הפרטיים, וגם את שני
  המפתחות הציבוריים של הנמען עצמו (הם ב-transcript, ומפתח פרטי non-extractable לא מחזיר אותם).
  ה-transcript קושר את ה-KEK לעטיפה אחת ולנמען אחד, כמו ה-combiner הכללי של
  draft-irtf-cfrg-hybrid-kems (X-Wing קושר כך את החלק הקלאסי). הקשירה נוספה ב-2026-11-27,
  לפני שהייתה בעולם אף עטיפת v2, ולכן בתוך v2 עצמה ובלי v3.
  שולח שהנמען שלו פרסם מפתח ML-KEM עוטף v2; אם בסביבת הריצה שלו אין ML-KEM
  הוא עוטף v1 **ורושם את זה** (`[kem-downgrade]`), לא בשקט.
  ה-vector (`e2e.json › kemWrapV2`) כולל `ss_ecdh`, ‏`ss_mlkem`, את ה-SHA-256 של ה-transcript ואת `kek`. ‏Encaps
  אקראי, ולכן רק `kemCt` קפוא; מפתח ה-ML-KEM של הנמען נגזר מ-seed קבוע של 64 בייט
  (FIPS 203, ‏d ‖ z), וכל השאר מחושב מחדש בכל build. בונים אותו ב-Node ≥ 24.7.

## 10. ה-vectors

| קובץ | מה |
|---|---|
| `canonical.json` | קלט JSON כטקסט → מחרוזת קנונית + hash; ו-`rejects` |
| `signatures.json` | RFC 8032, `ed25519Edge` (שלשות קצה + הכרעה, §3), מפתחות (עם `deviceId`), אובייקטים תקפים (כולל DeviceCert, P-256 ו-`device` כ-`deviceId`), אובייקטים פסולים + סיבה |
| `events.json` | (+ `format-v2-mixed`: שרשרת `v:1`/`v:2` עם roots ב-v2 וב-v3, ו-`shapeRejects`) שלושה תרחישים: אירועים חתומים → סדר, dedupe, heads, root אחרי כל צעד, state מנורמל, root סופי |
| `e2e.json` | התחייבות מפתח, מעטפת sealed, עטיפת KEM עם ערכי ביניים |
| `quorum.json` | הצבעות חתומות; לכל כלל QuorumProof (`quorum.ts`) מקרה עובר ומקרה נכשל עם ה-reason; לכל `Delta.kind` (`deltaCheck.ts`) לפני/אחרי/הצהרה → ok + `unchecked`, או reason. ה-state בקובץ הוא רק החלק ש-`checkDeltas` קורא (members, balances, `tosplits.approved`, rounds), ו-`agreers` ממוינים לפי code units |

- **גזירת מפתחות**: `seed = SHA-256(UTF-8("1lev1-consent-v1/" + label))` —
  `ed25519/alice`, `p256/dave`, `nonce/…` (16 בייט ראשונים), וכו'. כל מימוש
  יכול לשחזר את המפתחות בעצמו.
- **דטרמיניסטי** פרט לחתימת ה-ECDSA (אקראית ב-WebCrypto) — היא קפואה
  ונבדקת באימות בלבד.
- **`src/lib/consent/vectors/vectors.test.ts`** (חלק מ-`npm test`): (1) בנייה
  מחדש מהקוד משחזרת את הקבצים בדיוק; (2) כל טענה בקבצים מתקיימת דרך נקודות
  הכניסה הציבוריות.
- **יצירה מחדש**: `npm run vectors:consent`. זה **שינוי חוזה** — לבדוק את
  ה-diff. אם `id` או root של קלט קיים זז, השינוי שבר כל חתימה והתחייבות
  שכבר קיימת: מעלים גרסה (`STATE_ROOT_VERSION`, `v` של אירוע) במקום לייצר.
- **מימוש שני** (Rust): קורא את הקבצים, מאמת כל אובייקט, מקפל כל תרחיש
  ומשווה. `steps[i].rootAfter` מאתר את הצעד הראשון שבו נפרדו.

## 11. הנחיות לפורט ל-Rust (לא נורמטיבי)

- JSON: `serde_json` עם המרה ל-`f64` לכל מספר; הדפסת מספרים עם `ryu-js`;
  מיון מפתחות UTF-16; נרמול `unicode-normalization` (NFC).
- קריפטו: `ed25519-dalek`, `p256` (P1363 — `Signature::from_slice`),
  `sha2`, `hkdf`, `aes-gcm`, `base64` (`URL_SAFE_NO_PAD`, מחמיר).
- Maps: `indexmap` עם `shift_remove`.
- **בדפדפן — המפתחות נשארים ב-WebCrypto.** WASM מקבל את הלוגיקה
  (canonical, reducers, root); חתימה ופענוח קוראים ל-WebCrypto דרך
  host imports. מפתח פרטי בזיכרון WASM/JS = נסיגה ממפתח non-extractable.
- **ב-Tauri** — חתימה נייטיבית במפתח מגובה-חומרה (Android Keystore,
  iOS Keychain). Secure Enclave תומך רק ב-P-256 — ולכן ECDSA-P256 הוא
  מסלול ראשון-במעלה, לא רק גיבוי.

## 12. פתוחים

| # | נושא | למה זה חשוב |
|---|---|---|
| ~~O-1~~ | ✔ **נסגר (נובמבר 2026)**: ארבעת הכללים ב-§3 + `signatures.json › ed25519Edge`. במקור: **קפדנות Ed25519** — מימושים נבדלים במקרי קצה (S לא קנוני, מפתח ציבורי מסדר קטן, R לא קנוני): RFC 8032, `verify_strict` של dalek ו-ZIP-215 לא מסכימים ביניהם, וההתנהגות של WebCrypto בכל דפדפן לא נבדקה כאן | חתימה "מוזרה" שעוברת במימוש אחד בלבד = פיצול. להחליט על כלל אחד ולהוסיף vectors של מקרי קצה |
| ~~O-2~~ | ✔ **נסגר (נובמבר 2026)**: החותם מנרמל ל-low-S, המאמת מקבל את שתיהן (§3) | — |
| ~~O-3~~ | ✔ **נסגר (B5)**: state root v3 בלי `eventId` של הצבעות. במקור: הצבעה לא יכולה להתחייב ל-root של עצמה | §7.3 |
| ~~O-4~~ | ✔ **נסגר (נובמבר 2026)**: `quorum.json` (§10). `policy.ts` (איזו פעולה דורשת quorum) עדיין בלי vector — הוא טבלה, לא חישוב | — |
| ~~O-10~~ | ✔ **נסגר (נובמבר 2026)**: "לא" ב-`agreers-only` = יציאה מהמסכימים, לא וטו. המסכימים = מצביעי ה"כן" (ההצבעה האחרונה של כל אחד); עובר כשיש לפחות אחד. vectors: `quorum.json › agreers-only-no-leaves`, `agreers-only-revote-no-leaves`. במקור: **`agreers-only` מקבל הצבעות "לא"** — ההערה ב-`quorum.ts` אומרת "at least 1 yes vote, no nos", והקוד בודק רק שיש yes אחד. ה-vectors מקבעים רק מקרים ששתי הקריאות מסכימות עליהם (yes בודד עובר, no בודד נכשל) | Ratson §3.0 משתמש בכלל הזה. להחליט מה נכון ולהוסיף vector של yes+no — תיקון בקוד = שינוי אימות |
| ~~O-5~~ | ✔ **נסגר (B5)**: escaping שהוא הזהות על כל מפתח קיים. במקור: מפתח dedupe בלי escaping | §6.5 |
| ~~O-6~~ | ✔ **נסגר (B5)** ב-`v: 2` (`what` boolean בלבד); ב-`v: 1` קפוא. במקור: `Boolean("false") === true` ב-`what` | לא באג קריפטוגרפי, אבל מפתיע; תיקון = bump |
| O-7 | ◐ **קריאה סגורה (B4, נובמבר 2026)**: המאמת מקבל `deviceId` (§1); הפליטה עדיין SPKI עד מתג. במקור: **`device` = ה-SPKI המלא** בכל אירוע | ב-Ed25519 זה 44 בייט; ב-ML-DSA-65 כ-1,974 בייט (~2.6KB ב-b64url) — בכל אירוע. לפני מפתחות PQ: מזהה מכשיר = `b64url(SHA-256(SPKI))` (43 תווים), המפתח עצמו רק במאגר המפתחות. מאמת מזהה את הצורה לפי האורך, ושתי הצורות תקפות לנצח (§13) |
| O-11 | **חותמי רקמה שותפה לא בפרוטוקול** (K5, דצמבר 2026). השרת סופר `members ∪ סגור השותפויות` לפעולות `value` (§5.1); ה-state וה-QuorumProof סופרים רק `members` | עד שייסגר, quorum מבוזר של מארחת עם שותפה פעילה לא מוכיח הסכמה. סגירה = אירוע `stake.*` ב-state + `signers(state, scope)` ב-`quorum.ts` + vectors |
| O-8 | **אין מקום לחתימה שנייה** על אותו אובייקט | חתימה היברידית (Ed25519 + ML-DSA) דורשת שדה אופציונלי והגדרה מה הוא מכסה ואיך ה-id מחושב (§13.3) |
| O-9 | ◐ **הפרימיטיב ופרסום המפתח בנויים** (2026-11-27 ו-28, v2 ב-§9; המפתח נשמר ב-`payload` של ה-key registry, בלי שדה ב-1.0b). פתוח: (א) בדפדפן אין ML-KEM ב-WebCrypto (§13.2), ולכן מכשיר דפדפן מקבל v1; (ב) המפתח לא קשור ל-DeviceCert | "אסוף עכשיו, פענח אחר כך": כל מעטפה sealed נשמרת לנצח במראה. **תנאי לפתיחת שער S3**: KEM היברידי בפועל, כלומר גם (א) |
| O-12 | **קול חותם על המזהה והסבב, לא על התוכן** (דצמבר 2026). ה-predicate של `*.vote` הוא `{what, why, order}`; רק בחלק מהסוגים אירוע הפתיחה נושא את התוכן, וב-`question` לא | הקול לבדו לא מוכיח **מה** הוסכם, רק שמישהו אמר כן לסבב מסוים. סגירה = hash אופציונלי של הגרסה שעל השולחן (PLAN_DISTRIBUTED_EXECUTION, H0). תנאי לדף אימות ציבורי |

## 13. עמידות קוונטית — מסקנות (אוקטובר 2026, לא נורמטיבי עד שייסגרו O-7…O-9)

### 13.1 מה מאוים ומה לא
| רכיב | מול מחשב קוונטי | דחיפות |
|---|---|---|
| SHA-256 (ids, `parents`, state root), AES-256-GCM | עמידים (Grover ⇒ ~128 ביט אפקטיבי) | — |
| **ECDH P-256 ב-KEM** (S3a) | נשבר. מה שמוצפן היום ונשמר — נקרא מחר | **גבוהה, אבל רק מרגע ש-S3 פתוח** — היום אין מעטפות של משתמשים אמיתיים |
| Ed25519 / ECDSA-P256 בחתימות | נשבר קדימה: מי שיחזיק מחשב כזה יגזור מפתח פרטי מהציבורי שבמאגר ויזייף אירועים מתוארכים לאחור | בינונית — "אירוע חתום הוא לנצח" הופך את זה לרלוונטי, אבל אין איום רטרואקטיבי על סודיות |
| TLS לשרת | דפדפנים כבר מנהלים X25519MLKEM768 | לא בקוד שלנו |

### 13.2 KEM היברידי — חובה לפני שער S3
`kek = HKDF-SHA256(ikm = ss_ecdh ‖ ss_mlkem, …)` — מעטפת עטיפה חדשה
(`WrappedKey` גרסה 2: `{v:2, epk, kemCt, iv, ct}`) לצד הקיימת. ML-KEM-768.
מעטפה ישנה (v1) נשארת קריאה לנצח. העטיפה היא לכל epoch ולכל מכשיר — לא
לכל אירוע — כך שה-~1,088 בייט של `kemCt` זניחים.
**פער פלטפורמה**: ML-KEM ב-WebCrypto קיים ב-Node ≥ 24.7 וב-Cloudflare
Workers; בדפדפנים — Chrome דיווח על כוונה לשלב, Safari/Firefox עוד לא.
בלי WebCrypto, מפתח ה-ML-KEM הפרטי חי בזיכרון JS/WASM — זה trade-off
(סודיות-עתיד מול הגנת-מפתח-היום) שדורש החלטה במסגרת שער S3, לא ברירת מחדל.
**קשירה — הוכרע 2026-11-27**: ה-KDF מקבל, מעבר לשני הסודות, גם את ה-ciphertexts ואת
המפתחות הציבוריים של שני החלקים (ה-transcript ב-§9, כ-salt של HKDF). זה ה-combiner הכללי
של draft-irtf-cfrg-hybrid-kems, שקושר גם את חלק ה-ML-KEM ולא רק את הקלאסי כמו X-Wing.
העלות זניחה (hash אחד על ~2.5KB לעטיפה). הוחלט לפני שהייתה עטיפת v2 אמיתית, ולכן בתוך v2.

### 13.3 חתימות — לא על כל אירוע, על נקודות העיגון
ML-DSA-65: מפתח 1,952 בייט, חתימה 3,309 בייט (Ed25519: 32 / 64). חתימת PQ
על כל אירוע מנפחת אותו פי ~10. במקום זה — **חותמים היברידי על העוגנים**,
ושרשרת ה-hash (שכבר עמידה) מגינה על כל מה שמתחתם:
- **snapshot.commit (T10)**: חתימת PQ נוספת על ה-root וה-heads מקפיאה את
  כל ההיסטוריה שלפניו. זיוף עתידי של אירוע ישן לא יתאים ל-root החתום.
- **DeviceCert** ו-**recovery.guardians**: שורשי הזהות, חיים שנים.
- **צורת השדה (הצעה, O-8)**: `cosig?: { device: string, alg: string, sig: string }[]`
  — כל חתימה נוספת חותמת על `canonical(body)` **בלי** `id`, `sig`, `cosig`;
  `sig` הקלאסית חותמת על `body ∪ {cosig}` (כלומר כמו היום: הכל חוץ מ-`id`
  ו-`sig`), ו-`id` על `body ∪ {cosig, sig}` — בדיוק הנוסחה הקיימת של §3.
  כך אירוע ישן (בלי `cosig`) תקף בלי שינוי, והסרת `cosig` שוברת את `sig`.
  **ואחרי מועד מעבר שייקבע**: עוגן (snapshot, DeviceCert, guardians) בלי
  `cosig` נדחה — אחרת מי שישבור את החתימה הקלאסית פשוט יסיר את ה-PQ ויחתום
  מחדש.
**זמינות חותמים**: Node ≥ 24.7 (WebCrypto ML-DSA-44/65/87); אנדרואיד 17
(Keystore, בחומרה); iOS 26 (Secure Enclave — לפי מקורות משניים, לא אומת מול
Apple). בדפדפן — אין עדיין מפתח PQ non-extractable, ולכן **חותמי ה-PQ
הראשונים יהיו אפליקציית Tauri (R1) והשרת** (כעד, לא כסמכות), לא הדפדפן.
**מצב השרת** (עודכן 2026-11-27): ה-`Dockerfile`
של ה-VPS רץ על `node:24-alpine`. במכונת הפיתוח מותקן Node 24.22.3 דרך nvm, לצד 22
שנשאר ברירת המחדל, ו-ML-KEM-768 ו-ML-DSA-65 זמינים בו ב-WebCrypto (עם אזהרת
experimental). vectors של PQ נבנים ונבדקים בהרצת vitest תחת 24.
