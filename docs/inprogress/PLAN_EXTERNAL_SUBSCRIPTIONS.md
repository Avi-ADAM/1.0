# PLAN_EXTERNAL_SUBSCRIPTIONS — מנויים של מערכת חיצונית על גבי הרקמה

> **מצב לפי בדיקה מול הקוד והפרודקשן, 2026-12-22:** S1–S6 בנויים ונפרסו (`Sale.customerRef` קיים בסכמה). לפי התנאי שבסוף המסמך התוכנית נשארת כאן עד שהמערכת החיצונית תתייג את המכירה הראשונה; ב-30 הימים האחרונים עוד לא היה תיוג.

**מקור:** בקשה של Page by Click (רקמה 59, "Event by Click"), 2026-12-06. הם מוכרים מנויים
לדפי נחיתה ורוצים ש-1lev1 יהיה המקום היחיד שבו רשום כסף: המחירון = מוצרי הרקמה, וכל תשלום =
הזמנה דרך `POST /api/v1/r/59/orders` עם `payment:"paid"`. אצלם נשאר רק החישוב "עד מתי המנוי בתוקף".

## מה כבר קיים (נבדק בקוד)

| בקשה | מצב |
|---|---|
| 3. התראה כשהזמנה משתנה | **קיים.** webhook חתום (`X-1lev1-Signature`, סוד לכל מפתח) — `src/lib/server/webhooks/orderEvents.ts`: `order.pendingPayment`, `order.paid` (גם מ-`confirmOrderPayment`), `order.statusChanged` עם `data.status` = shipped/fulfilled/cancelled/lapsed. נרשם כ-callback URL על המפתח במסך ה-API של הרקמה; מקבל אירועי הזמנה רק מפתח עם `orders:read`. **חסר:** `customerRef` בגוף, ו-`updatedSince` למשיכה. |
| 2. משך מנוי | **אפשר כבר היום:** `attributes` (סקלרים בלבד) ו-`externalKey` מוחזרים ב-`GET /products` (`ApiProduct` ב-`src/lib/server/apiPublic/dto.ts`). `{ "months": 3 }` / `{ "months": 0 }` לכל החיים עובד בלי שינוי סכמה. שדה ייעודי `durationMonths` — רק אם יתברר ש-`attributes` לא מספיק. |
| 5. הזמנה ב-0 ₪ | **חלקי:** `unitPrice ≥ 0` ו-`amount ≥ 0` עוברים ולידציה (`validateOrderPayload`). **צריך לבדוק:** שורה ב-0 יוצרת `Sale` של 0 — האם היא מפריעה בחלוקה / ביתרות. |
| 7. מפתח `orders:create`+`orders:read` | **קיים:** `/moach/59/api` (`RikmaApiPanel`), שם גם ה-callback URL. |
| 7. דיגיטלי ב"ממתין למשלוח" | **כן נכנס היום:** הזמנה ששולמה עם `digital` מחכה ל"נמסר" (`primaryActionOf` ב-`src/lib/shop/manage.ts`). למנוי זה רעש. |

## מה חסר — לפי סדר

### S1 — `customerRef` על הזמנה (חוסם) — **נבנה ונדחף 2026-12-06** (1.0b release 1.39 + Vercel)

**מה נבנה:** `Order.customerRef` (string, ‏maxLength 64) ב-1.0b. ‏`customerRefOf` ב-`ordersApi.ts`
(אלפבית של מזהה בלבד: `A-Za-z0-9._:@-`). ‏POST שומר ומחזיר אותו; retry עם customerRef אחר = ‏409
`EXTERNAL_ID_CONFLICT`. ‏`OrderView.customerRef` ⇒ ב-`GET /orders/{ref}`, ב-`GET /orders` ובגוף
ה-webhook. במסך ההזמנות: שורה בכרטיס התשלום (`shop.order.payment.customerRef`).

**סדר פריסה בטוח:** הכל מאחורי probe ‏(`customerRefSchemaLive`, ‏qid ‏`rikmaApiOrdersCustomerRefSchema`).
לפני 1.0b: הזמנה בלי customerRef עובדת כמו היום; הזמנה עם customerRef ו-`GET /orders` ⇒ ‏503
`CUSTOMER_REF_NOT_READY` (לא נזרק בשקט); ה-webhook וה-GET by ref נופלים חזרה ל-`rikmaApiOrderByRef`.
אחרי הפריסה: `npm run types:update`.

**התכנון המקורי:**
- שדה `customerRef` (string, ≤64) על `Order` ב-Strapi (**1.0b**) + `npm run types:update`.
- `validateOrderPayload` מקבל אותו; `createPaidOrder` כותב אותו; **הוא חלק מהאידמפוטנטיות** —
  retry עם `customerRef` אחר על אותו `externalId` = ‏409, לא החלפה שקטה.
- `OrderView` (`toOrderView`) מחזיר אותו → נכנס אוטומטית לגוף ה-webhook ול-`GET /orders/{ref}`.
- `GET /api/v1/r/{rikma}/orders?customerRef=…&updatedSince=…` (חדש — היום יש רק `GET /orders/{ref}`),
  `orders:read`, מחזיר `status`, `paidAt`, `updatedAt`. סינון לפי `customerRef` — **השדה לא private**
  (Strapi לא מסנן לפי שדה private, ראה זיכרון).
- הצגה במסך ההזמנות (`/moach/[pid]/sales/manage/orders`) כ"מזהה לקוח חיצוני", `dir="ltr"`.
- **זה לא PII:** מזהה אטום של המערכת שלהם. לתעד ב-API שאסור לשים שם אימייל/טלפון.

### S2 — `updatedSince` (בא עם S1) — **נבנה ונדחף 2026-12-06**

`GET /api/v1/r/{rikma}/orders?customerRef&updatedSince&limit&cursor` — ‏cursor מסוג keyset על
`(updatedAt, id)`, ‏`limit` עד 100. ‏qid ‏`rikmaApiOrdersList`, שהפילטר שלו נבנה רק ב-`orderListFilter`
(הסעיף הראשון תמיד הרקמה).

אותו endpoint, ממוין לפי `updatedAt`, עם `cursor`. נותן להם גיבוי למקרה שה-webhook נפל.

### S3 — holder של הזמנת API — **נבנה 2026-12-06** (Vercel בלבד, בלי 1.0b)

**מה נבנה:** `holderUserId` ב-POST. ‏`createPaidOrder` בודק חברות (`saleClaimProjectInfo`) לפני
כל כתיבה ⇒ ‏403 `HOLDER_NOT_MEMBER`; ‏`Order.holder` = המחזיק; כל שורה עוברת ב-`createSale` עם
`userId` = המחזיק ⇒ ה-`saleClaim` הקיים (Decision + timegrama + התראה רק למחזיק). retry עם מחזיק
אחר ⇒ ‏409. בתשובה `holderStatus: 'self' | 'open'`. אסור עם `arranged` / `grant`. **הערה:** הזמנה
של כמה שורות פותחת `saleClaim` לכל שורה (מנוי = שורה אחת). ‏`cancelOrder` שייך למחזיק — לא לבעל המפתח.

**התכנון המקורי:**
היום ה-holder הוא **בעל המפתח** (`createPaidOrder`: `holder = context.userId`). זה נכון רוב הזמן
("הקופה שלו"). הבקשה: `holderUserId` אופציונלי.
- holder = בעל המפתח → כמו היום, `holderStatus:'self'`.
- holder = חבר אחר ברקמה → **טענה על מצבו הכספי של מישהו אחר** ⇒ `saleClaim` בילטרלי
  (`holderStatus:'open'`), לא נספר עד שהוא מאשר או ששתיקה מבשילה. לא מקבלים אימייל — רק id של חבר
  ברקמה (403 אחרת).

### S4 — הזמנה ב-0 / `kind:"grant"` — **נבנה 2026-12-06** (Vercel בלבד)

**מה נמצא:** החלוקה האוטומטית מדלגת על `in = 0` (`eligibleSale` ב-`haluka/autoSplit.ts`), אבל
הערכת ההכנסה בשווי הרקמה (`computeMissionEquity`, חלון `INCOME_WINDOW_MONTHS`) מתחילה מהמכירה
המתוארכת הראשונה — כולל מכירה של 0 — ומכירה כזאת מוקדמת מורחת את הממוצע החודשי. לכן `grant`.

**מה נבנה:** `grant: true` — כל `unitPrice` = 0, `amount` 0/חסר, `digital` בלבד, בלי `holderUserId`.
נכתבות ההזמנה (`paid`, ‏holder = בעל המפתח כדי שיוכל לבטל) והשורות; **בלי Sale, בלי מלאי, בלי מבצעים
(אחרת "נמכר מתחת לקטלוג"), בלי התראה ובלי מייל "שולם"**. webhook `order.paid` כרגיל. retry = שורות שמורות.

**התכנון המקורי:**
לבדוק קודם (טסט) מה Sale של 0 עושה בחלוקה. אם מפריע: `grant:true` על ההזמנה → נוצרת הזמנה
בסטטוס `paid` **בלי** Sale. כך ההיסטוריה של המנוי אצלנו והחלוקה נקייה.

### S5 — דיגיטלי לא בתור — **נבנה 2026-12-06** (Vercel בלבד)

**ההחלטה:** לא לפי סוג מוצר ולא "כל דיגיטלי" — **האתר אומר שמסר**: `delivered: true` (רק `paid` +
`digital`). ההזמנה נולדת `fulfilled` עם `fulfilledAt = paidAt`, ולכן לא נספרת ב"ממתין למסירה" ולא
פותחת מטלות מסירה. דיגיטלי שחבר ברקמה צריך לשלוח (קובץ במייל) נשאר בתור כמו היום. מכירה, התראה,
webhook `order.paid` ומייל "שולם" לקונה — כרגיל.

**התכנון המקורי:**
הזמנה `paid` עם `delivery.preference:"digital"` נסגרת כ-`fulfilled` מיד (או לפחות לא נספרת
ב"ממתין למסירה"). להחליט: לכל דיגיטלי, או רק למוצר עם `kindOf` monthly/yearly.

### S6 — `customerRef` על מכירה — **נבנה 2026-12-06** (1.0b + Vercel)

**למה בכל זאת:** מכירות מנוי שכבר נרשמו ידנית (ודרך `POST /sales` לפני S6) אינן הזמנות, ולכן אי אפשר
לדעת של איזה לקוח הן. ההמלצה להמשך לא משתנה — כל תשלום חדש כהזמנה דרך ה-API — אבל את העבר צריך לתייג.

**מה נבנה:**
- `Sale.customerRef` (string, ‏maxLength 64, לא private) ב-1.0b; אותו אלפבית כמו בהזמנה (`customerRefOf`).
- פעולה אחת, `setSaleCustomerRef` (כל חבר ברקמה): מתייגת, מתקנת או מסירה (`''`). **רישום בלבד** — סכום,
  מחזיק, `saleClaim` וחלוקה לא נקראים ולא נכתבים, ולכן אין הסכמה. מכירה של רקמה אחרת = `NOT_FOUND`.
- **בלי ספירה כפולה:** מכירה שהיא שורה בהזמנה לא מתויגת (‏409 `SALE_IN_ORDER`) ולא מופיעה ב-`untagged=true` —
  הלקוח שלה הוא ה-`customerRef` של ההזמנה, ו-`GET /orders` כבר סופר אותה. במסך היא מציגה את לקוח ההזמנה.
  חישוב תוקף אצלם = הזמנות + מכירות עם `orderRef: null`.
- **במסך:** עמודת "לקוח" בטבלת המכירות (`/moach/[pid]/sales/manage/sales`), כפתור "תיוג לקוח" בכל שורה
  (`SaleCustomerDialog`), סינון "רק בלי לקוח", חיפוש לפי המזהה ועמודה ב-CSV.
- **ב-API:** `POST /sales` מקבל `customerRef` (retry של אותו `externalId` מתייג את הקיימת; נרשמה ולא
  תויגה ⇒ ‏502 `CUSTOMER_REF_NOT_SAVED` עם `saleId`). ‏`GET /r/{rikma}/sales?customerRef|untagged=true|
  updatedSince&limit&cursor` (‏`orders:read` או `sales:report`, ‏keyset כמו בהזמנות, בלי site-share/stake
  ובלי ה-note). ‏`PATCH /r/{rikma}/sales/{saleId}` `{customerRef}` (‏`sales:report` או `orders:create`,
  דלי קצב נפרד `sales:tag`). שניהם מהשרת בלבד.

**סדר פריסה:** מאחורי probe ‏(`saleCustomerRefSchemaLive`, ‏qid `rikmaApiSalesCustomerRefSchema`). לפני 1.0b:
אין עמודה במסך; `POST /sales` בלי customerRef כמו היום, עם — ‏503 `CUSTOMER_REF_NOT_READY`; ‏GET/PATCH ‏503.
אחרי הפריסה: `npm run types:update` (הטיפוסים ב-`src/generated` נכתבו ידנית בינתיים).

**איך מתייגים את העבר:** ידנית מהטבלה, או מהמערכת שלהם: `GET /sales?untagged=true` ← לכל מכירה
`PATCH /sales/{saleId}`.

## תשובות בלי קוד
- **קבלות (6):** אין חיבור ל-Morning/iCount ואין תכנון כרגע. שיפיקו אצלם וישימו את מספר הקבלה
  ב-`paymentRef` (נשמר ומוחזר) — כך לא תופק פעמיים.
- **מוצרים 27/28 כפולים:** אחד מהם עובר ארכוב דרך הצבעה של הרקמה (`proposeObjectArchive`), לא מחיקה.

## סדר עבודה
S1+S2 (1.0b + Vercel יחד) → S5 → S4 (קודם טסט) → S3 → S6 (לפי בקשה, לתיוג מכירות קיימות) — **כולם נבנו**.

**פתוח:** פריסת 1.0b (‏`Sale.customerRef`) + `npm run types:update`; להודיע ל-Page by Click על `delivered`,
`grant`, `holderUserId` ו-`GET`/`PATCH /sales` (מתועדים ב-`docs/inprogress/api/rikma-v1.openapi.yaml`). אחרי שתיוג
העבר עובד בפרודקשן — להעביר את התוכנית ל-`done/`.
