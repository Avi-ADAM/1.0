# docs — מפת המסמכים

**מה עושים קודם:** [PRIORITIES](./PRIORITIES.md). כאן נמצא רק המצב של כל מסמך.

המסמכים ממוינים לפי **מצב המימוש בקוד**, לא לפי תאריך:

| תיקייה | מה נכנס אליה |
| - | - |
| [`done/`](./done) | התוכנית בנויה ונפרסה. מה שנשאר, אם בכלל, הוא ערך סביבה, בדיקה ידנית שרשומה ב-[SMOKE_CHECKS](./inprogress/SMOKE_CHECKS.md), או "עבודה עתידית" שאף אחד לא עובד עליה. המסמך נשאר כתיעוד של _מה_ נבנה ו*למה*. |
| [`inprogress/`](./inprogress) | בנוי חלקית, או בנוי וממתין ל-deploy, או מסמך מעקב פתוח (FIXES, בדיקות, הגשות). |
| [`tbd/`](./tbd) | תכנון, אסטרטגיה או רעיונות שלא התחילו בקוד. |
| השורש (`docs/`) | מדריכים קבועים — איך עושים משהו במערכת הקיימת. אין להם "סוף". |
| [`marketing/`](./marketing) · [`exhibit/`](./exhibit) | טקסטים וחומרים מוכנים לשימוש: השקה, פנייה, דמו, פוסטרים ליריד. |

**כשמצב משתנה — מזיזים את הקובץ** (`git mv docs/inprogress/X.md docs/done/X.md`) ומעדכנים
את ההפניות: `grep -rn "docs/inprogress/X.md"` בקוד, ב-`CLAUDE.md` ובמסמכים האחרים, וגם את השורה כאן.

**נבדק מול הקוד והפרודקשן ב-2026-12-22.** שורת המצב שבראש כל מסמך שזז מתארת מה נמצא. "ממתין ל-deploy"
בגוף של מסמך ישן יותר הוא היסטוריה: מה שהיה ב-`main` בפריסה של אותו יום כבר באוויר, חלקו מאחורי מתג.

---

## inprogress/

### מעקב ובדיקות

| מסמך | מה נשאר |
| - | - |
| [SMOKE_CHECKS](./inprogress/SMOKE_CHECKS.md) | בדיקות ידניות לתוכניות שכבר ב-`done/` |
| [FIXES](./inprogress/FIXES.md) | קובץ ממצאים מתגלגל |
| [QA_CONCIERGE_E2E_2026-10](./inprogress/QA_CONCIERGE_E2E_2026-10.md) | הקונסיירז' מקצה לקצה לפני השקה, וממצאים לפי מזהה |
| [QA_SHOP_STARTER_E2E_2026-11](./inprogress/QA_SHOP_STARTER_E2E_2026-11.md) | תשלום אמיתי ב-Stripe/PayPal, הצבעה על מוצר חדש, דף הזמנה לקונה |
| [QA_SOLO_RIKMA_2026-08](./inprogress/QA_SOLO_RIKMA_2026-08.md) · [PRODUCTION_READINESS_REVIEW](./inprogress/PRODUCTION_READINESS_REVIEW.md) | סקירות עם ממצאים פתוחים |
| [TAURI_WINDOWS_ACCEPTANCE](./inprogress/TAURI_WINDOWS_ACCEPTANCE.md) | v0.1.2 פורסמה; תיעוד הבדיקות לכל מערכת הפעלה חסר |

### דפים פנימיים, בריף והרשמה

| מסמך | מה נשאר |
| - | - |
| [PLAN_INNER_PAGES](./inprogress/PLAN_INNER_PAGES.md) | **המסמך המוביל לדפים הפנימיים:** ה-hub = מה היום, הלב = התור המלא, המוח = הרקמות שלי. P0–P1 ✅, P2 (תור אחד) התחיל. P3–P6 פתוחים |
| [PLAN_ONE_HOME](./inprogress/PLAN_ONE_HOME.md) | איחוד הדפים האישיים: בית אחד (`/hub`), והלב הוא "הצג הכול" שלו. מפרט את P4 ו-P6 של PLAN_INNER_PAGES. נבנו הזירוז, ההפניה של `/` לבית והמדורים, ומחכים לפריסה ולמדידה. את שלבים 2–5 החליף PLAN_TWO_SIDES |
| [PLAN_TWO_SIDES](./inprogress/PLAN_TWO_SIDES.md) | **הניווט של האתר:** שני צדדים, קניות ועשייה. חמישה דברים בתפריט, שורת חדרים מעליו, וכל שם בתוך דף הוא דלת. מפה אחת בקוד (`src/lib/nav/siteMap.ts`). כאן גם הצבעים של הביזנס: קרם, בלי ורוד. נבנה, מחכה לפריסה. נשארה רשימת הדפים של הסוכנים |
| [PLAN_INSIDE_EXPERIENCE](./inprogress/PLAN_INSIDE_EXPERIENCE.md) | הסקירה שמאחורי INNER_PAGES. I0 ו-I2 בנויים, I1, I3 ו-I8 חלקית |
| [PLAN_DAILY_DIGEST](./inprogress/PLAN_DAILY_DIGEST.md) | החישוב והתצוגה ב-hub בנויים. **עוד לא נשלח לאף אחד** |
| [PLAN_OWN_MAIL](./inprogress/PLAN_OWN_MAIL.md) | שרת מייל משלנו (Stalwart) במקום Zoho. מותקן, מגובה ומגיע לתיבה ב-Gmail. נשארו ניסיון ב-Outlook, החזרות שמגיעות להתראות וחיבור האתר |
| [PLAN_SMART_NOTICES](./inprogress/PLAN_SMART_NOTICES.md) | שלבים 0–5 בנויים. שלב 6 (ערוצים) ו-7 פתוחים |
| [PLAN_CONVERSION_FUNNEL](./inprogress/PLAN_CONVERSION_FUNNEL.md) | C0, C1, רוב C2, חלק מ-C4 ו-C5, C7.4 והמדידה בנויים. נשארו C3, C4.1/C4.3, C6, C7.1 |
| [PLAN_HOMEPAGE_AS_MANAGER](./inprogress/PLAN_HOMEPAGE_AS_MANAGER.md) | הדף באוויר. נשארו `/`→`/hub` למחוברים וכותרת הספירות ב-`/demand` |
| [PLAN_HOMEPAGE_MASTER](./inprogress/PLAN_HOMEPAGE_MASTER.md) · [PLAN_HOMEPAGE_SECTIONS](./inprogress/PLAN_HOMEPAGE_SECTIONS.md) · [PLAN_SITE_ARCHITECTURE_FROM_ZERO](./inprogress/PLAN_SITE_ARCHITECTURE_FROM_ZERO.md) | רקע. מה שחי מהם ממשיך ב-HOMEPAGE_AS_MANAGER וב-INNER_PAGES; ב-SECTIONS §6 יש החלטות פתוחות |
| [PLAN_RIKMA_TIMELINE_CHAT](./inprogress/PLAN_RIKMA_TIMELINE_CHAT.md) | T0–T2 בנויים. נשארו QA של שני חברים, T3 ו-T4 |
| [PLAN_MY_MONTH](./inprogress/PLAN_MY_MONTH.md) | "החודש שלי" (`/me/calendar`): לוח הטיימרים, לוח המשאבים והסטטיסטיקות האישיות בדף אחד. בנוי, ממתין ל-deploy |
| [PLAN_LEV_TIMESTAMPS](./inprogress/PLAN_LEV_TIMESTAMPS.md) | T1–T2 בנויים; T3–T5 פתוחים |
| [PLAN_LEV_COINS](./inprogress/PLAN_LEV_COINS.md) | שלבים 6–7 |
| [PLAN_EXHIBITION_MODE](./inprogress/PLAN_EXHIBITION_MODE.md) | `/exhibit` ו-`/play` באוויר. נשארו E5 והגדרת העמדה (§8) |

### הסכמה, מו"מ ושעונים

| מסמך | מה נשאר |
| - | - |
| [PLAN_AMANA_BASE](./inprogress/PLAN_AMANA_BASE.md) | הבסיס המשותף של האמנה והמשפט האישי. בנוי, פתוח כברירת מחדל (כיבוי: `AMANA_BASE=off`), ממתין ל-deploy. ה-AI לא נוסה מול מודל אמיתי |
| [PLAN_AMANA_IN_SIGNUP](./inprogress/PLAN_AMANA_IN_SIGNUP.md) | ההצהרה של 1💗1 נשארת התנאי להרשמה, ובסופה תיבה ריקה שמוסיפה את ההסכמה העולמית מבחירה. מי שבאו מאתר האמנה רואים אותה חתומה. בנוי, התיבה מוסתרת עד **שלושה שדות ב-Strapi** (§7), וכרגע רק בעברית |
| [PLAN_NEGOTIATION_EVERYWHERE](./inprogress/PLAN_NEGOTIATION_EVERYWHERE.md) | N0–N3 בנויים (`counterDecision`, `check:no-veto`), N5 חלקי. נשארו N4 (כסף) ו-N6 (מוצר חדש, מועד פגישה) |
| [PLAN_TIMEGRAMA](./inprogress/PLAN_TIMEGRAMA.md) | שלבים 0, 1, 4 הושלמו; השאר פתוח |
| [TIMEGRAMA_REMINDERS](./inprogress/TIMEGRAMA_REMINDERS.md) | R1–R3 בנויים. נשארו R4 (תזכורת לפני שהשעון פג) ו-R5 |
| [PLAN_TIMER_SESSION_NEGOTIATION](./inprogress/PLAN_TIMER_SESSION_NEGOTIATION.md) | שלב 1 בנוי. שלב 2 (הצעה לכל מקטע זמן) לא התחיל |
| [PLAN_BRING_TO_CONSENT](./inprogress/PLAN_BRING_TO_CONSENT.md) | "להביא להסכמה": שלב 1 בנוי (`/moach/<id>/votes/bring`), ממתין ל-deploy. לשלבים 2–3 (PR חכם, סוכן, נעילה) ממשיכים רק אחרי שימוש אמיתי אחד (§6) |
| [PLAN_SELF_NOMINATION](./inprogress/PLAN_SELF_NOMINATION.md) | מומש חלקית |

### עסקאות וכסף

| מסמך | מה נשאר |
| - | - |
| [PLAN_CONCIERGE](./inprogress/PLAN_CONCIERGE.md) | הזרימה המלאה בנויה. לא נבנו: השלב שאחרי הסיום, M7–M8 (הרכבה אוטומטית, כמה ספקים בהצעה) |
| [PLAN_CONCIERGE_LOCAL_PROVIDERS](./inprogress/PLAN_CONCIERGE_LOCAL_PROVIDERS.md) | פערי P2/P3 ב-§5 |
| [PLAN_CONCIERGE_EXTERNAL_SOURCES](./inprogress/PLAN_CONCIERGE_EXTERNAL_SOURCES.md) | E0–E2 בנויים וכבויים (`CONCIERGE_EXTERNAL`). E3–E5 ותנאי Google פתוחים |
| [PLAN_DIRECT_OFFER](./inprogress/PLAN_DIRECT_OFFER.md) | הצעה אישית לספק שמביא לקוחה: P1–P4 ו-P8 בנויים. נשארה קבלה חיה אחת, ו-P5–P7 |
| [PLAN_DEAL_PRICING_TRACKS](./inprogress/PLAN_DEAL_PRICING_TRACKS.md) | תשלום שקוף / מחיר סגור: P0–P4, P6, P7 בנויים ודלוקים. נשארו P5, P9 ועסקה אמיתית |
| [PLAN_MONEY_TRANSFER_CONSENT](./inprogress/PLAN_MONEY_TRANSFER_CONSENT.md) | T0–T3 דולקים. הבא: T4 ("עברה את המועד") והתזכורות של T3 |
| [PLAN_COMPLEX_PRODUCTS](./inprogress/PLAN_COMPLEX_PRODUCTS.md) | היצירה, הרכישה ו-`/deals` בנויים. לא נבנו: סיום הצבעה על מוצר (M5), תצוגת התקדמות (M7), מו"מ על מחיר (M8) |
| [PLAN_MULTI_CURRENCY](./inprogress/PLAN_MULTI_CURRENCY.md) | C0–C11 בנויים. נשאר C12: קלט במטבע אחר במו"מ ובשאר הטפסים |
| [PLAN_SHARED_PURCHASE](./inprogress/PLAN_SHARED_PURCHASE.md) | ה-maagad בנוי, הצעות-סף עוד לא |
| [PLAN_LIVING_WISH](./inprogress/PLAN_LIVING_WISH.md) | "מה צריך כדי שזה יקרה": שלב העבודה המשותף של משאלה בקונסיירז'. L1 ו-L2 בנויים, ממתינים ל-deploy; גם החיבור לקונסיירז': רשימה אחת (C1), דף נחיתה שמוביל לקונסיירז' (C2), לוח בדף המשאלה (C3) ופיתוח ביחד (C4). הבא: חמש תוכניות אמיתיות (L0), ואחריהן שכפול (L3), קוורום (L4) וגשר לוועד (L5) |
| [PLAN_GROUP_BUYERS](./inprogress/PLAN_GROUP_BUYERS.md) | כמה אנשים משלמים על דבר אחד: כל אחד חותם על תקרה לפני שיוצאים לספקים, ומשלם רק את החלק שלו. מול ספק הם צד אחד: מה שמעל התקרות מחכה לחתימה לפני שהספק רואה אותו. בנוי, ממתין ל-deploy (קודם `1.0b`) |
| [PLAN_POOL_PRODUCT](./inprogress/PLAN_POOL_PRODUCT.md) | P0–P3 בנויים. הבא: P3.5, ממתינות ומימון ההפרש |
| [PLAN_OFFSITE_CLIENT](./inprogress/PLAN_OFFSITE_CLIENT.md) | P1 בנוי (`startOffsiteDeal`). P2 (תצוגה לראווה) ו-P3 (קישור ללקוח) פתוחים |
| [PLAN_LEADS](./inprogress/PLAN_LEADS.md) | L0–L6 בנויים. נשאר L7 |
| [PLAN_RIKMA_AS_PARTNER](./inprogress/PLAN_RIKMA_AS_PARTNER.md) | K0–K5 בנויים, לא נבדקו חי. K4 (הכסף) ממתין ל-deploy. הבא: K6 (קלפי הלב והאריח) |
| [PLAN_VOLUNTEER_RIKMA](./inprogress/PLAN_VOLUNTEER_RIKMA.md) | P1–P3 בנויים חלקית (דף תמיכה, תרומה ידנית). P4–P8 לא התחילו |
| [PLAN_COVER_THEN_SURPLUS](./inprogress/PLAN_COVER_THEN_SURPLUS.md) | חלוקה בשני שלבים: קודם מכסים את מה שכל אחד הביא, אחר כך העודף לפי כל הצבירה. כולל תוספת סיכון למשימות. שלבים 1 עד 7 בנויים, ממתינים ל-deploy; שלב 8 הוא חלק מפנקס הערך |

### חנות, API ותוספים

| מסמך | מה נשאר |
| - | - |
| [PLAN_HEADLESS_PRODUCTS_API](./inprogress/PLAN_HEADLESS_PRODUCTS_API.md) | `/api/v1/r/{rikma}/…`: Phase 0–1b בנויים ([OpenAPI](./inprogress/api/rikma-v1.openapi.yaml)). **הכתובות הישנות נסגרות מעצמן ב-2027-01-14.** Phase 2–4 פתוחים |
| [PLAN_SHOP_OPERATIONS](./inprogress/PLAN_SHOP_OPERATIONS.md) | T1, T2 ו-A1–A3 בנויים. נשארו A4–A6 ומוצר מורכב בקופה |
| [PLAN_SHOP_PROMOTIONS](./inprogress/PLAN_SHOP_PROMOTIONS.md) | P1–P5 בנויים. P6 (קופונים, "מחיר לפני", דוח) פתוח |
| [PLAN_EXTERNAL_SUBSCRIPTIONS](./inprogress/PLAN_EXTERNAL_SUBSCRIPTIONS.md) | S1–S6 בנויים. ממתין שהמערכת החיצונית תתייג מכירה ראשונה |
| [PLAN_PLUGINS](./inprogress/PLAN_PLUGINS.md) | החנות ב-`/plugins` והתוסף הראשון (מעקב פרסומים) בנויים. דפי החנות ציבוריים, עם SEO ותמונת שיתוף, והתוסף מוצג בתוך כרטיס ההצבעה (2026-12-22). נשארו הרשאה לקטלוג, רענון יומי של YouTube, חבילה מבודדת |

### הרקמה עצמה

| מסמך | מה נשאר |
| - | - |
| [PLAN_RIKMA_VOICE](./inprogress/PLAN_RIKMA_VOICE.md) | המטבחון: חברים שנמצאים עכשיו בדף הרקמה מדברים בקול, ישירות בין הדפדפנים (WebRTC). בנוי, לא נפרס (2026-12-22). נשארו פריסת שרת הסוקט ואז האפליקציה, מפתח TURN, בדיקה חיה בשתי רשתות, הרשאת מיקרופון באנדרואיד |
| [PLAN_SHIFTS](./inprogress/PLAN_SHIFTS.md) | P1–P11 בנויים, המנוע ב-`shadow`. נשאר P12: הדלקה ברקמה אחת |
| [PLAN_RESOURCE_CALENDAR](./inprogress/PLAN_RESOURCE_CALENDAR.md) | בנוי, והיומן בפרודקשן ב-`shadow`. נשארו deploy להרשאות → backfill → השוואה → `enforce` (§13.0), ושאלת התפוסה בטופס |
| [PLAN_RIKMA_SHARED_INFO](./inprogress/PLAN_RIKMA_SHARED_INFO.md) | שלב 2 בנוי; שלב 3 (כספת E2E) בנוי וכבוי (`VAULT_ENABLED`) |
| [PLAN_RIKMA_SUBDOMAINS](./inprogress/PLAN_RIKMA_SUBDOMAINS.md) | S0 (`/r/<slug>`) ו-S1 (מראה ועורך) בנויים. S2–S4 פתוחים |
| [PLAN_RIKMA_VISIBILITY](./inprogress/PLAN_RIKMA_VISIBILITY.md) | S0 ו-S2 בנויים. נשארו S1 (סכמה), S3–S8 |
| [PLAN_CODE_RIKMA](./inprogress/PLAN_CODE_RIKMA.md) | S0–S4 ו-S6 חלקית |

### סוכנים, MCP והפצה

| מסמך | מה נשאר |
| - | - |
| [PLAN_AGENT_WORK](./inprogress/PLAN_AGENT_WORK.md) | רקמה שסוכנים עובדים בה: AW1–AW3 בנויים. נשארו AW4–AW6 |
| [PLAN_DISCOVERY_NETWORK](./inprogress/PLAN_DISCOVERY_NETWORK.md) | תיבת ההזדמנויות, ההתאמה, ההזמנות ו"רקמה חדשה יחד" בנויים. נשארו PR ב׳–ג׳ של ה-hub (דרך INNER_PAGES P4) והשלבים שאחריהם |
| [PLAN_CONCIERGE_AGENT_DISCOVERY](./inprogress/PLAN_CONCIERGE_AGENT_DISCOVERY.md) | A0–A2, A5, A7, A8 בנויים. נשארו כרטיסי הספריות, דפי צורך וקו בסיס |
| [PLAN_MCP_TOOLS_V2](./inprogress/PLAN_MCP_TOOLS_V2.md) | P1–P7 בנויים. נשארו P8 (עדכון ה-skill) והסעיפים ב-§8 |
| [PLAN_MCP_GATEWAY](./inprogress/PLAN_MCP_GATEWAY.md) | G2–G3 בנויים (`/api/mcp/tower`). נשארו G1 ו-G4–G6 |
| [PLAN_MCP_APPS](./inprogress/PLAN_MCP_APPS.md) | שלב 1 (טיימר חי) בנוי; צריך בדיקה ב-claude.ai וב-ChatGPT. שלבים 2–3 פתוחים |
| [PLAN_MCP_PARTNER_INTEGRATION](./inprogress/PLAN_MCP_PARTNER_INTEGRATION.md) | P0 ברובו בנוי. נשארו P0.1, P0.3, P0.9, ומה שנותר מ-P1–P2 |
| [PLAN_NAS_DEMO](./inprogress/PLAN_NAS_DEMO.md) | הכלים בנויים. נשארו נתוני דמו וצילום ([טקסטים](./marketing/NAS_DEMO_DATA.md)) |
| [PLAN_WEBMCP](./inprogress/PLAN_WEBMCP.md) | W1–W2 בנויים וכבויים (`WEBMCP`). W2b–W5 פתוחים |
| [PLAN_N8N_INTEGRATION](./inprogress/PLAN_N8N_INTEGRATION.md) | N0 בנוי; בדיקה מול n8n Cloud חלקית. N1–N4 לא התחילו |
| [PLAN_AI_ERA](./inprogress/PLAN_AI_ERA.md) | מסמך-על, חלקו בוצע |
| [MUSE_SUBMISSION](./inprogress/MUSE_SUBMISSION.md) | הוגש, בבדיקה אצל Meta (2026-12-20) |
| [GEMINI_SUBMISSION](./inprogress/GEMINI_SUBMISSION.md) · [MARKETPLACE_SUBMISSIONS](./inprogress/MARKETPLACE_SUBMISSIONS.md) · [MCP_DIRECTORIES](./inprogress/MCP_DIRECTORIES.md) | החבילות מוכנות, **לא הוגשו** |

### צמיחה, שפות ותרגום

| מסמך | מה נשאר |
| - | - |
| [PLAN_GROWTH_AGENT](./inprogress/PLAN_GROWTH_AGENT.md) | `/growth` ורשימת לקוחות לכל רקמה בנויים. נשאר §10.5: איתור אוטומטי |
| [PLAN_SUPPLIER_GROWTH](./inprogress/PLAN_SUPPLIER_GROWTH.md) | SG0–SG1 בנויים (`/join/supplier`). SG2–SG6 פתוחים |
| [PLAN_MULTILINGUAL_SEO](./inprogress/PLAN_MULTILINGUAL_SEO.md) | L0 + S0 בנויים. S1 (נתיבי `/xx/`)–S4 פתוחים |
| [PLAN_UGC_TRANSLATION](./inprogress/PLAN_UGC_TRANSLATION.md) | P0–P3 בנויים והמילוי היומי רץ. P4 ואילך |

### תשתית ואבטחה

| מסמך | מה נשאר |
| - | - |
| [PLAN_REPORTS](./inprogress/PLAN_REPORTS.md) | דיווח על שגיאה בנוי: הודעה שקופצת, חלון מהבוט, רצף מהדפדפן ושורות השרת, ודף טיפול. דיווח על תוכן ציבורי כתוב וסגור מאחורי `CONTENT_REPORTS`, עם סקירת AI שמסתירה תוכן חמור עד שאדם בודק. נשאר תוכן פנימי (שלב 4) |
| [PLAN_PUBLISH_SCAN](./inprogress/PLAN_PUBLISH_SCAN.md) | סריקת AI של כל תוכן ציבורי מיד אחרי שהתפרסם: חמור מוסתר ומי שפרסם מקבל הסבר, ספק נשאר והצוות מקבל הודעה. בנוי, ממתין ל-deploy ולניסיון מול Groq אמיתי. דורש `CONTENT_REPORTS` ו-`REPORT_AI_KEY`. מעבר חד-פעמי על הקיים בנוי, כבוי עד `PUBLISH_SCAN_PAST=on` |
| [PLAN_SECURITY_BASELINE](./inprogress/PLAN_SECURITY_BASELINE.md) | פערים מול ISO/IEC 27001. שלב 0 ושלב 1 בוצעו חלקית |
| **[PLAN_OWN_DATA_LAYER](./inprogress/PLAN_OWN_DATA_LAYER.md)** | יציאה מסטראפי למנוע משלנו, SQL במכשיר, והתחברות. שלב 0 (מצב צל לקריאות) רץ בפרודקשן מ-2026-12-23; הקריאות, הכתיבות, ההתחברות והעותק שבמכשיר בנויים מאחורי מתגים וממתינים ל-deploy |
| [PLAN_STRAPI5_UPGRADE](./inprogress/PLAN_STRAPI5_UPGRADE.md) | **הוחלף** על ידי PLAN_OWN_DATA_LAYER. נשאר כתוכנית חלופית. P0 (4.26.2) הושלם |
| [IMPROVEMENT_POINTS](./inprogress/IMPROVEMENT_POINTS.md) | פתוחים: פיצול `actionClient.ts` ו-`addVote.ts` |
| [MIGRATION_TRACKING](./inprogress/MIGRATION_TRACKING.md) · [PLAN_action_migration_vs_p2p](./inprogress/PLAN_action_migration_vs_p2p.md) | המיגרציה ל-Action System: הכתיבות הושלמו, קריאות GET נשארו |
| [SPEC_CUSTOM_EMAIL](./inprogress/SPEC_CUSTOM_EMAIL.md) | ה-`NotificationOrchestrator` קיים; חלק מהתבניות עוד נשלחות ישירות |
| [PLAN_TAURI_MOBILE](./inprogress/PLAN_TAURI_MOBILE.md) | מעטפת לאתר החי; ה-SPA כמסלול המשך |

### השכבה המבוזרת

| מסמך | מה נשאר |
| - | - |
| **[PLAN_DISTRIBUTED_EXECUTION](./inprogress/PLAN_DISTRIBUTED_EXECUTION.md)** | **נקודת הכניסה:** מה פועל לכל הרקמות, מה הלאה, ומתג הכיבוי. היומן הישן: [PLAN_DISTRIBUTED_EXECUTION_FULL](./inprogress/PLAN_DISTRIBUTED_EXECUTION_FULL.md) |
| **[PLAN_VALUE_LEDGER](./inprogress/PLAN_VALUE_LEDGER.md)** | פנקס הערך: שרשרת מספרים שממנה כל מכשיר מחשב שווי, כסף וכמה מגיע לכל חבר, וסדר שלבים אחד עם PLAN_OWN_DATA_LAYER. V1 (האישור חותם על המספרים) באוויר, V2 (שווי כל חבר על השרשרת), V2ב (גם משאב ומלגה חותמים על הסכום), V3 (הכסף שאצל כל חבר) ודף הפנקס בנויים וממתינים ל-deploy; נשאר V4 |
| [PLAN_S2_SUPPORTED_SERVER](./inprogress/PLAN_S2_SUPPORTED_SERVER.md) | F1–F4 בנויים. F5 (דפים מהשרשרת) ו-F6 (היפוך הכתיבה) פתוחים |
| [PLAN_T9_SOCIAL_RECOVERY](./inprogress/PLAN_T9_SOCIAL_RECOVERY.md) | T9a ו-T9b בנויים; `RECOVERY_ENFORCE` כבוי. T9c נדחה |
| [PLAN_P2P_PILOT](./inprogress/PLAN_P2P_PILOT.md) | בנוי; המדידה עצמה עוד לא סוכמה |
| [HANDOFF_DISTRIBUTED_DB](./inprogress/HANDOFF_DISTRIBUTED_DB.md) · [PLAN_IMPLEMENTATION_ROADMAP](./inprogress/PLAN_IMPLEMENTATION_ROADMAP.md) · [PLAN_user_sovereign_consent](./inprogress/PLAN_user_sovereign_consent.md) · [PLAN_serverless_p2p_data](./inprogress/PLAN_serverless_p2p_data.md) · [PLAN_rikma_as_state_machine](./inprogress/PLAN_rikma_as_state_machine.md) · [PLAN_restime_in_signed_chain](./inprogress/PLAN_restime_in_signed_chain.md) | הרקע והתכנון. S1 ו-S2a בנויים, S2b בשער החלטה |
| [SPACE_RELAY_EXPLAINER](./inprogress/SPACE_RELAY_EXPLAINER.html) | הסבר לא-טכני עם דיאגרמה |

## tbd/

| מסמך | |
| - | - |
| [PLAN_STRANGER_REVIEW](./tbd/PLAN_STRANGER_REVIEW.md) | מה עוצר אדם זר בדפים החיצוניים של 1lev1 ושל האמנה, ומה מחליטים: שתיקה ושותפים (הוכרע), אישור שעות, נוסח סעיף 1 של האמנה, איך הציבור מוצא אותו והסדר לתרגום אחד, הוכחה, משפט הפתיחה. **D-S10 (שעות) קודם למיזוג של PR 151** |
| [PLAN_TIPTAP_GLOBAL_CSS](./tbd/PLAN_TIPTAP_GLOBAL_CSS.md) | כלל `.tiptap …` ב-`app.postcss` שחל על כל האתר; תיקון של שורה אחת עם `:where(.tiptap)` |
| [PLAN_NEGOTIATION_POLARITY](./tbd/PLAN_NEGOTIATION_POLARITY.md) | זיהוי הצד הנמוך והגבוה במו"מ, וסגירה כשההצעות מצטלבות |
| [PLAN_DEADLOCK_PREVENTION](./tbd/PLAN_DEADLOCK_PREVENTION.md) | livelock במו"מ ונקודות הסכמה |
| [PLAN_SHARE_BASIS_HOURS_VS_PRICE](./tbd/PLAN_SHARE_BASIS_HOURS_VS_PRICE.md) | שווי שותפות: שעות שאושרו מול המחיר שסוכם. מחכה להחלטה (`valueBasis`) |
| [PLAN_MONEY_RAILS](./tbd/PLAN_MONEY_RAILS.md) | מסילות תשלום |
| [PLAN_AGREEMENT_LAYER](./tbd/PLAN_AGREEMENT_LAYER.md) | **כיוון:** 1lev1 כתשתית להסכמות שכלים וסוכנים אחרים מתחברים אליה. חיבור האתרים (`question`) הוא הצעד הראשון שבנוי; חסר אותו דבר בין שני אנשים בלי רקמה. ההיסטוריה של אדם היא מה שאי אפשר להעתיק, ורואה אותה רק מי שעומד לסגור איתו |
| [PLAN_SELLER_LEADS](./tbd/PLAN_SELLER_LEADS.md) | מוכר יחיד: מוצר אישי, השארת פרטים בלי חשבון, ורישום מכירה ידני. הרקמה של מוכר יחיד ממותגת ומוצגת על הפרופיל |
| [PLAN_AUTO_RECEIPTS](./tbd/PLAN_AUTO_RECEIPTS.md) | קבלה יוצאת מתוכנת החשבוניות כשנרשמת מכירה, בלי סוכן פעיל. מחכה לבחירת תוכנה |
| [PLAN_MCP_EVENTS](./tbd/PLAN_MCP_EVENTS.md) | הסוכן של החבר מתעורר כשמשהו מחכה לו או כשהשעון עומד להיגמר (MCP Events, בטא). פיילוט poll מאחורי `MCP_EVENTS` |
| [PLAN_MASTRA_NEXT](./tbd/PLAN_MASTRA_NEXT.md) | אישור אדם לכלים שכותבים, streaming בצ׳אט, evals בעברית ובערבית |
| [PLAN_VIDEO_GALLERY](./tbd/PLAN_VIDEO_GALLERY.md) | עמוד `/videos` מעל יוטיוב |
| [PLAN_SERIES_RIKMA](./tbd/PLAN_SERIES_RIKMA.md) | סדרה כרקמה: שווי שעה במו"מ, זכויות, חלוקה לפי יצירה |
| [PLAN_ARGUMENT_MAP](./tbd/PLAN_ARGUMENT_MAP.md) | **מגדל השן**. ה-MVP בריפו נפרד (`Avi-ADAM/ivory-tower`); כאן רק התכנון והגשר |
| [PLAN_central_rikma_definition](./tbd/PLAN_central_rikma_definition.md) · [PLAN_concierge_in_p2p](./tbd/PLAN_concierge_in_p2p.md) | קונספטואליים, ההמשך של השכבה המבוזרת |
| [PLAN_MARKETING_GLOBAL](./tbd/PLAN_MARKETING_GLOBAL.md) · [PLAN_X_ORGANIC](./tbd/PLAN_X_ORGANIC.md) · [PLAN_VIDEO_OPENMONTAGE](./tbd/PLAN_VIDEO_OPENMONTAGE.md) · [homepage_&_seo_raw_ideas](./tbd/homepage_%26_seo_raw_ideas.md) | שיווק ורעיונות |

## done/

| מסמך | הערה |
| - | - |
| [PLAN_API_PERMISSIONS](./done/PLAN_API_PERMISSIONS.md) · [PLAN_PROXY_SECURITY](./done/PLAN_PROXY_SECURITY.md) | שכבת ה-authz הסטטית (`AUTHZ_MODE=enforce`); `check:proxy` ב-CI |
| [PLAN_VPS_ONLY](./done/PLAN_VPS_ONLY.md) · [PLAN_INHOUSE_ANALYTICS](./done/PLAN_INHOUSE_ANALYTICS.md) | האתר כולו על ה-VPS, Umami במקום Vercel Analytics |
| [PLAN_REALTIME_MIGRATION](./done/PLAN_REALTIME_MIGRATION.md) · [REALTIME_TRACKING](./done/REALTIME_TRACKING.md) · [SPEC_SOCKET_REALTIME](./done/SPEC_SOCKET_REALTIME.md) | כל שינוי מגיע לכל מסך; presence ו-typing |
| [PLAN_MCP_OAUTH](./done/PLAN_MCP_OAUTH.md) · [PLAN_MCP_SKILL](./done/PLAN_MCP_SKILL.md) · [PLAN_SHOP_MCP_TOOLS](./done/PLAN_SHOP_MCP_TOOLS.md) | ה-OAuth, ה-skill וכלי החנות |
| [PLAN_CHAT_MEMORY](./done/PLAN_CHAT_MEMORY.md) · [PLAN_MASTRA_STORAGE](./done/PLAN_MASTRA_STORAGE.md) · [PLAN_OWN_AI_KEY](./done/PLAN_OWN_AI_KEY.md) | הצ'אט עם העוזר; מפתח אישי מופעל עם `AI_KEY_SECRET` |
| [PLAN_AI_SIGNUP_CONCIERGE](./done/PLAN_AI_SIGNUP_CONCIERGE.md) · [PLAN_ONBOARDING](./done/PLAN_ONBOARDING.md) · [PLAN_DEMO_SIGNUP](./done/PLAN_DEMO_SIGNUP.md) · [PLAN_USER_OFFERINGS](./done/PLAN_USER_OFFERINGS.md) | הרשמה, אונבורדינג ועוזר AI |
| [PLAN_MATCH_SUGGESTIONS](./done/PLAN_MATCH_SUGGESTIONS.md) | המלצות לב מחושבות מראש בשרת |
| [PLAN_MISSION_AI](./done/PLAN_MISSION_AI.md) · [PLAN_MISSION_EQUITY_PREVIEW](./done/PLAN_MISSION_EQUITY_PREVIEW.md) · [PLAN_MISSION_FORM_REDESIGN](./done/PLAN_MISSION_FORM_REDESIGN.md) · [PLAN_INVITE_PARTNER_TO_MISSION](./done/PLAN_INVITE_PARTNER_TO_MISSION.md) · [PLAN_QUICK_CREATE](./done/PLAN_QUICK_CREATE.md) | יצירת משימה. האשף של MISSION_AI (משימה 7) הוחלף ב-ONBOARDING |
| [PLAN_RESOURCE_ASSIGNMENT](./done/PLAN_RESOURCE_ASSIGNMENT.md) · [PLAN_PROJECT_PLANNING_BOARDS](./done/PLAN_PROJECT_PLANNING_BOARDS.md) | שיוך משאב לחבר, לוחות תכנון |
| [PLAN_OBJECT_ARCHIVAL](./done/PLAN_OBJECT_ARCHIVAL.md) · [PLAN_STIPEND](./done/PLAN_STIPEND.md) · [QA_TWO_MEMBER_2026-08](./done/QA_TWO_MEMBER_2026-08.md) | ארכוב ועריכה בהסכמה, מלגת קיום; נבדקו עם שני משתמשים |
| [PLAN_NEGOTIATION_CANDIDATES](./done/PLAN_NEGOTIATION_CANDIDATES.md) · [PLAN_sale_holder_consent](./done/PLAN_sale_holder_consent.md) · [SPEC_VOTING_SYSTEM](./done/SPEC_VOTING_SYSTEM.md) | מו"מ והסכמה. SPEC_VOTING הוחלף במודל ה-`Decision` |
| [PLAN_SPLIT_SCHEDULE](./done/PLAN_SPLIT_SCHEDULE.md) | מתי קורית חלוקה: כלל לכל רקמה |
| [PLAN_SITE_SHARE](./done/PLAN_SITE_SHARE.md) · [PLAN_SITE_SHARE_PER_MEMBER](./done/PLAN_SITE_SHARE_PER_MEMBER.md) · [SITE_SHARE_TRANSFER_SPEC](./done/SITE_SHARE_TRANSFER_SPEC.md) · [PLAN_MOACH_SITE_SHARE_DISPLAY](./done/PLAN_MOACH_SITE_SHARE_DISPLAY.md) | §3–§6 של SITE_SHARE הוחלפו במודל הפר-חבר; R1.5, R3 ו-R4 הם עבודה עתידית |
| [PLAN_RECURRING_SALES](./done/PLAN_RECURRING_SALES.md) · [PLAN_SALE_CUSTOMER_LINK](./done/PLAN_SALE_CUSTOMER_LINK.md) | מכירות חוזרות ולקוח על מכירה |
| [currency-sweep/](./done/currency-sweep) | סבב המטבעות C8–C11: ההנחיות, הדוחות ופלט הבסיס |
| [PLAN_SHOP_CUSTOMER_EXPERIENCE](./done/PLAN_SHOP_CUSTOMER_EXPERIENCE.md) · [PLAN_SHOP_SHIPPING](./done/PLAN_SHOP_SHIPPING.md) · [PLAN_PRODUCT_FORM_UNIFIED](./done/PLAN_PRODUCT_FORM_UNIFIED.md) · [UX_COPY_SHOP_SALES](./done/UX_COPY_SHOP_SALES.md) | החנות: וריאנטים, הזמנות, מסך מכירות, משלוחים, טופס מוצר אחד |
| [PLAN_EXTERNAL_SALES_API](./done/PLAN_EXTERNAL_SALES_API.md) · [PLAN_EXTERNAL_TASKS_API](./done/PLAN_EXTERNAL_TASKS_API.md) | הכתובות עברו ל-`/api/v1/r/{rikma}/…` |
| [PLAN_EVENTS_WEBINARS](./done/PLAN_EVENTS_WEBINARS.md) | דף נחיתה, הרשמה, תזכורות ומסך מגיש. W5 רק אם יידרש |
| [PLAN_DISCOVERY_MAP](./done/PLAN_DISCOVERY_MAP.md) · [PLAN_HUB_LEV_DEMAND_SYNC](./done/PLAN_HUB_LEV_DEMAND_SYNC.md) · [PLAN_LOCATION_MAPS](./done/PLAN_LOCATION_MAPS.md) · [PLAN_central_page](./done/PLAN_central_page.md) | `/demand`, `/hub`, מפות |
| [PLAN_EN_READINESS](./done/PLAN_EN_READINESS.md) · [PLAN_ZH_LOCALE](./done/PLAN_ZH_LOCALE.md) · [PLAN_FR_LOCALE](./done/PLAN_FR_LOCALE.md) · [PLAN_HI_LOCALE](./done/PLAN_HI_LOCALE.md) · [PLAN_JA_LOCALE](./done/PLAN_JA_LOCALE.md) · [PLAN_LTR_LAYOUT](./done/PLAN_LTR_LAYOUT.md) | שפות וכיוון |
| [STRAPI_TEXT_TRANSLATION_SETUP](./done/STRAPI_TEXT_TRANSLATION_SETUP.md) · [VOCAB_UNIFIED](./done/VOCAB_UNIFIED.md) | תרגום תוכן ומילון משותף |
| [PLAN_TAURI_WINDOWS](./done/PLAN_TAURI_WINDOWS.md) | תוכנה ל-Windows, `/download` |
| [PLAN_T10_COMPACTION](./done/PLAN_T10_COMPACTION.md) · [RUNBOOK_SPACE_PILOT](./done/RUNBOOK_SPACE_PILOT.md) | השכבה המבוזרת. הפיילוט היסטורי; הדוח וטבלת אי-ההתאמות עדיין שימושיים |
| [MOACH_MIGRATION_PLAN](./done/MOACH_MIGRATION_PLAN.md) | `/moach/[projectId]/…` |
| [REMOTION_PROMO_PLAN](./done/REMOTION_PROMO_PLAN.md) · [REMOTION_PROMO2_PLAN](./done/REMOTION_PROMO2_PLAN.md) · [REMOTION_PROMO3_PLAN](./done/REMOTION_PROMO3_PLAN.md) | הסצנות ב-`remotion/src/scenes*` |
| [QA_NEW_USER_WALKTHROUGH_2026-08](./done/QA_NEW_USER_WALKTHROUGH_2026-08.md) | דוח QA שהליקויים בו טופלו |
| [parcer](./done/parcer.md) | עותק משובש של טבלה מ-NEGOTIATION_CANDIDATES. מועמד למחיקה |

## השורש — מדריכים

AGENT_ACTION_MIGRATION_GUIDE · CARD_MODERNIZATION_GUIDE · LEV_CARD_CONVENTIONS ·
HOWTO_ADD_LEV_OBJECT · HOWTO_LEV_QUANTUM_LOADING · HOWTO_SPACE_SYNC ·
MOACH_AI_AGENT_GUIDE · DEPLOY_API_DOCKER · GITHUB_APP_SETUP · GOOGLE_LOGIN_SETUP ·
[HOWTO_ADD_LOCALE](./HOWTO_ADD_LOCALE.md) (הוספת שפה לאתר, צעד אחר צעד) ·
[HOWTO_ADD_PLUGIN](./HOWTO_ADD_PLUGIN.md) (כתיבת תוסף לחנות, באנגלית) ·
[HOWTO_CONNECT_SITE](./HOWTO_CONNECT_SITE.md) (חיבור אתר קיים לרקמה: החלטות וכניסה לחברים בלבד, באנגלית) ·
[HOWTO_PWA_MANIFEST](./HOWTO_PWA_MANIFEST.md) (מה שרואים בהתקנת האפליקציה: קיצורים, צילומי מסך, וצילום מחדש בפקודה אחת) ·
[DEPENDENCY_AUDIT_2026-10-14](./DEPENDENCY_AUDIT_2026-10-14.md) (סקירת חבילות, צילום מצב מאותו יום)

**מפרטים נורמטיביים** — SPEC_CONSENT_FORMAT: פורמט הבייטים החתום של השכבה
המבוזרת (JSON קנוני, חתימות, projection, state root, הצפנה). החוזה עצמו הוא
ה-vectors ב-[`spec/consent-v1/`](../spec/consent-v1), שכל מימוש (היום TS, בעתיד
ליבת Rust/WASM) חייב לשחזר; `npm run vectors:consent` מייצר אותם מחדש.
