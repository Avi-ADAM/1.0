# סדר עדיפויות: מה מסיימים, ומה מחכה

נכתב 2026-12-22, אחרי בדיקה של כל המסמכים ב-`docs/` מול הקוד ומול הפרודקשן. המצב של כל
תוכנית נמצא ב-[README](./README.md). כאן רק הסדר והסיבה. מעדכנים את הקובץ כשמשהו מסתיים
או כשהנתונים משתנים.

## העיקרון

**רוב מה שתוכנן כבר בנוי ונפרס. מה שחסר הוא לולאות שאנשים אמיתיים סגרו מקצה לקצה.**
לכן תוכנית עולה בסדר אם היא סוגרת לולאה של משתמש שכבר נמצא באתר או מביאה את הבא, ויורדת
אם היא מוסיפה יכולת שאיש עוד לא ביקש. "כמעט גמור" הוא לא סיבה להמשיך, אם אף אחד לא מחכה לזה.

כלל עבודה מוצע: לא פותחים תוכנית חדשה כל עוד יש יותר משתיים פתוחות בשלבים 1–3.

## 1. עכשיו: שהקיים יעבוד מהר, בבטחה, ונבדק

| סדר | תוכנית | מה מסיימים | למה קודם |
| - | - | - | - |
| 1.1 | [PLAN_SECURITY_BASELINE](./inprogress/PLAN_SECURITY_BASELINE.md) | שלב 0 ושלב 1 | זה תנאי לכל פנייה ללקוחות ולשותפים, ורוב הסעיפים קטנים |
| 1.2 | יציבות (אין לה תוכנית) | הרשאות חסרות ב-Strapi ושאילתות איטיות, לפי הלוגים ב-Axiom | דף איטי או ריק מבטל כל שיפור אחר |
| 1.3 | [SMOKE_CHECKS](./inprogress/SMOKE_CHECKS.md) | כל הרשימה | כחצי יום שהופך תריסר יכולות מ"בנוי" ל"עובד" |
| 1.4 | [PLAN_HEADLESS_PRODUCTS_API](./inprogress/PLAN_HEADLESS_PRODUCTS_API.md) | הסרת הכתובות הישנות בלבד | יש תאריך: **2027-01-14** |

**מצב, 2026-12-22 (בקוד, מחכה לפריסה):**

- 1.1: נסגרו 1.4, 1.11 והשלב הראשון של 1.12. **נשאר לבעלים:** שלב 0 (סודות, אימות דו-שלבי, secret scanning). אחר כך 1.2, 1.3 ו-1.10 בשרת.
- 1.2: הלב, ה-hub, הטיימר והרשימות הציבוריות קוראים פחות מ-Strapi. **נשאר:** הרשאות קריאה לטוקן השירות ב-Strapi, ומדידה אחרי הפריסה.
- 1.3: הרשימה מוכנה, עם חלק חדש "אחרי הפריסה הבאה". דורשת אדם מול האתר.
- 1.4: הכתובות נסגרות מעצמן במועד. אחריו נשאר למחוק את הקוד.

## 2. אחר כך: שמי שנכנס יבין מה לעשות היום, ויחזור מחר

| סדר | תוכנית | מה מסיימים | למה |
| - | - | - | - |
| 2.1 | [PLAN_INNER_PAGES](./inprogress/PLAN_INNER_PAGES.md) | P2 (תור אחד), P4 (ה-hub כמנהל), P5 | כל השאר נשען על המסך הזה. P3 רק אם הוא חוסם את P2 |
| 2.2 | [PLAN_DAILY_DIGEST](./inprogress/PLAN_DAILY_DIGEST.md) | שליחה בלבד: מייל, טלגרם ופוש. בלי WhatsApp | החישוב בנוי, ובלי שליחה אין סיבה לחזור. "שתיקה היא הסכמה" הוגן רק אם ההודעה הגיעה |
| 2.3 | [PLAN_CONVERSION_FUNNEL](./inprogress/PLAN_CONVERSION_FUNNEL.md) | C4 (התאמות לפני הרשמה), ואז C3 | קודם לקרוא את נתוני המדידה שנאספים מאז 7.12, ולתקן את המקום שבו באמת נושרים |
| 2.4 | [PLAN_GROWTH_AGENT](./inprogress/PLAN_GROWTH_AGENT.md) + [PLAN_SUPPLIER_GROWTH](./inprogress/PLAN_SUPPLIER_GROWTH.md) | להשתמש במה שבנוי. SG2 רק אחרי עשרת הספקים הראשונים | זו עבודה של פנייה לאנשים, לא של קוד |

## 3. לולאת כסף אחת, עם אנשים אמיתיים

בוחרים **אחת** משתי הדלתות לפי מי שמגיע קודם, ומסיימים אותה לפני השנייה.

**עסקת שירות (מומלץ להתחיל כאן):** ספק מציע ללקוחה, היא חותמת, משלמת, וכל אחד מקבל את חלקו.

1. [PLAN_DIRECT_OFFER](./inprogress/PLAN_DIRECT_OFFER.md): קבלה חיה אחת. זה המסלול הקצר ביותר, כי הספק מביא את הלקוחה.
2. [QA_CONCIERGE_E2E](./inprogress/QA_CONCIERGE_E2E_2026-10.md): לעבור עליו שוב מקצה לקצה עם העסקה הזו.
3. [PLAN_MONEY_TRANSFER_CONSENT](./inprogress/PLAN_MONEY_TRANSFER_CONSENT.md): T4 והתזכורות של T3.
4. [PLAN_CONCIERGE](./inprogress/PLAN_CONCIERGE.md): השלב שאחרי הסיום, אחרי שעסקה אחת הגיעה אליו.

**חנות:** [QA_SHOP_STARTER_E2E](./inprogress/QA_SHOP_STARTER_E2E_2026-11.md) (תשלום אמיתי ודף הזמנה לקונה), ואז N6 ב-[PLAN_NEGOTIATION_EVERYWHERE](./inprogress/PLAN_NEGOTIATION_EVERYWHERE.md): הצבעה על מוצר חדש, שסוגר גם את [PLAN_COMPLEX_PRODUCTS](./inprogress/PLAN_COMPLEX_PRODUCTS.md) M5. [PLAN_SHOP_OPERATIONS](./inprogress/PLAN_SHOP_OPERATIONS.md) ממשיכה רק לפי מה שחנות פעילה צריכה.

## 4. הפצה זולה, במקביל

החבילות מוכנות, וזמן ההמתנה הוא של אחרים. כדאי להגיש מיד אחרי 1.1–1.2.

1. [MARKETPLACE_SUBMISSIONS](./inprogress/MARKETPLACE_SUBMISSIONS.md), [GEMINI_SUBMISSION](./inprogress/GEMINI_SUBMISSION.md), [MCP_DIRECTORIES](./inprogress/MCP_DIRECTORIES.md): להגיש.
2. [PLAN_NAS_DEMO](./inprogress/PLAN_NAS_DEMO.md): לצלם. הכלים בנויים.
3. [PLAN_CONCIERGE_AGENT_DISCOVERY](./inprogress/PLAN_CONCIERGE_AGENT_DISCOVERY.md): כרטיסי הספריות ודפי הצורך.
4. [PLAN_AGENT_WORK](./inprogress/PLAN_AGENT_WORK.md) AW4–AW6: ההימור המבדל. "רקמה שסוכנים עובדים בה" היא מה שאין לאחרים, והצוות עצמו כבר משתמש בה. זו התוכנית הגדולה הבאה אחרי שלב 3.

## 5. לסגור בשקט, כשנוגעים באזור

- [PLAN_HOMEPAGE_AS_MANAGER](./inprogress/PLAN_HOMEPAGE_AS_MANAGER.md): שני פריטים קטנים.
- [PLAN_SHIFTS](./inprogress/PLAN_SHIFTS.md): להדליק ברקמה אחת שיש בה משמרות.
- [PLAN_TIPTAP_GLOBAL_CSS](./tbd/PLAN_TIPTAP_GLOBAL_CSS.md): תיקון של שורה אחת.
- [TIMEGRAMA_REMINDERS](./inprogress/TIMEGRAMA_REMINDERS.md) R4: מתחבר לשליחת הבריף (2.2).
- [PLAN_MCP_APPS](./inprogress/PLAN_MCP_APPS.md): בדיקת שלב 1 ב-Claude וב-ChatGPT.

## 6. מחכה, ומה יפתח אותו מחדש

| תוכנית | מצב היום | מה יפתח אותה |
| - | - | - |
| השכבה המבוזרת ([PLAN_DISTRIBUTED_EXECUTION](./inprogress/PLAN_DISTRIBUTED_EXECUTION.md) והמסמכים שלצידה) | הפנקס החתום רץ לכל הרקמות | תקופה נקייה בלי אי-התאמות, ורקמה שמבקשת את זה. עד אז רק מנטרים |
| [PLAN_OWN_DATA_LAYER](./inprogress/PLAN_OWN_DATA_LAYER.md) (במקום השדרוג לסטראפי 5) | מצב צל בנוי | **לא להקפיא לגמרי:** זה פרויקט התשתית הראשון אחרי שלב 2, כי גרסה 4 כבר לא מקבלת תיקונים. מצב הצל רץ לבד בינתיים |
| [PLAN_RIKMA_AS_PARTNER](./inprogress/PLAN_RIKMA_AS_PARTNER.md) K4+ | הכניסה והחותמים בנויים | שתי רקמות אמיתיות שרוצות בכך |
| [PLAN_POOL_PRODUCT](./inprogress/PLAN_POOL_PRODUCT.md) P3.5+, [PLAN_SHARED_PURCHASE](./inprogress/PLAN_SHARED_PURCHASE.md) | הבסיס בנוי | מאגד ראשון עם אנשים |
| [PLAN_MONEY_RAILS](./tbd/PLAN_MONEY_RAILS.md) | תכנון | כמה עסקאות שנסגרו ונתקעו בהעברת הכסף |
| [PLAN_MULTILINGUAL_SEO](./inprogress/PLAN_MULTILINGUAL_SEO.md) S1+ ושפות נוספות | שמונה שפות באוויר, התשיעית (יפנית) בנויה וטרם נפרסה | שיפור במשפך (2.3). תנועה לדף שלא ממיר לא עוזרת |
| [PLAN_WEBMCP](./inprogress/PLAN_WEBMCP.md) W2b+, [PLAN_N8N_INTEGRATION](./inprogress/PLAN_N8N_INTEGRATION.md) N1+, [PLAN_TAURI_MOBILE](./inprogress/PLAN_TAURI_MOBILE.md) SPA | שלב ראשון בנוי | בקשה של משתמש או של שותף |
| [PLAN_VOLUNTEER_RIKMA](./inprogress/PLAN_VOLUNTEER_RIKMA.md) P4+ | דף תמיכה ותרומה ידנית בנויים | עמותה אחת שמתחילה להשתמש |
| [PLAN_LEV_COINS](./inprogress/PLAN_LEV_COINS.md) 6–7, [PLAN_VIDEO_GALLERY](./tbd/PLAN_VIDEO_GALLERY.md), [PLAN_SERIES_RIKMA](./tbd/PLAN_SERIES_RIKMA.md) | — | אין תלות. רק אחרי שלבים 1–3 |
