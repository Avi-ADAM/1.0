# חבילת ההגשה ל-Google Connected Apps (Gemini + Search) · Gemini submission package

> **סטטוס:** טיוטה. הקוד באותו PR (נתיב אימות הדומיין, כתובות החזרה של Google, תוסף Gemini CLI). **שום דבר לא הוגש ולא נרשם.**
> כל שדה שמסומן `⟪למלא⟫` הוא עובדה שרק ברוך יודע, או פעולה שרק הוא עושה בקונסולה.
>
> **Status:** draft. Code is in the same PR. **Nothing was applied for or submitted.**
> Every `⟪TO FILL⟫` is a fact only the owner knows, or a step only he takes in the console.

מקורות (נקראו ב-2026-12-17) · Sources (read 2026-12-17):
[Prerequisites](https://developers.google.com/connected-apps/gpc/prerequisites) ·
[Register, test, and publish](https://developers.google.com/connected-apps/gpc/perform-the-steps) ·
[OAuth 2.1](https://developers.google.com/connected-apps/mcp/oauth) ·
[Troubleshooting](https://developers.google.com/connected-apps/gpc/troubleshooting) ·
[Vertical journeys](https://developers.google.com/connected-apps/mcp/vertical-journeys) ·
[Policy](https://developers.google.com/connected-apps/connected-apps-policy)

---

## 0. מה שונה ממה שנאמר בצ'אט · What differs from the pasted summary

הסיכום שהודבק נכון ברובו. שלושה דברים שהמדריך הרשמי מוסיף או מתקן:

1. **כתובות חזרה (redirect):** Google נרשם ב-DCR ומחזיר ל-`oauth-redirect.googleusercontent.com`, `oauth-redirect-sandbox.googleusercontent.com`, `oauth-redirect-test.googleusercontent.com` (נתיבים `/r/…` ו-`/a/…`). השרת שלנו דחה אותם עד ה-PR הזה. בלי זה הרישום נכשל.
2. **סנכרון כלים מתבצע עם החשבון של המפתח:** Google מושך רק את הכלים שהחשבון שמתחבר בקונסולה רואה. ברוך הוא צוות פלטפורמה, אז גם כלי Growth יסונכרנו. צריך לכבות אותם בלוח הכלים (סעיף 6).
3. **בודקים רק עם `@gmail.com`**, וחשבון בדיקה לסוקרים בלי אימות דו-שלבי ועם נתוני דמו. בלי זה Google עלול לדחות.

---

## 1. מה צריך למלא או לעשות · Blanks and owner steps

| שדה / צעד · Field / step | ערך · Value |
| --- | --- |
| בקשת גישה ל-preview · Apply for the preview | ⟪למלא⟫ https://connected.google.com/console/help/?apply (חשבון Google של ברוך) |
| אישור תנאי השימוש של Connected Apps · Accept the Connected Apps ToS | ⟪של ברוך בלבד⟫ בכניסה הראשונה לקונסולה, כבעלים |
| פריסת ה-PR הזה · Deploy this PR | ⟪למלא⟫ לפני "Verify domain" ולפני "Register client" |
| `GOOGLE_CONNECTED_APPS_TOKENS` ב-`.env` של השרת | ⟪למלא⟫ התוכן של `google-connected-apps.json` שמורידים מהקונסולה (או רק הטוקן). לא בריפו. |
| `MCP_OAUTH_REDIRECT_HOSTS` | ⟪לבדוק⟫ אם המשתנה מוגדר בשרת, הוא **מחליף** את הרשימה בקוד. אז להוסיף לו: `oauth-redirect.googleusercontent.com,oauth-redirect-sandbox.googleusercontent.com,oauth-redirect-test.googleusercontent.com`. אם לא מוגדר, ה-PR מספיק. |
| חשבון בדיקה לסוקרים · Reviewer test account | ⟪למלא⟫ חשבון 1lev1 עם נתוני דמו (רקמה, משימה פתוחה, משימה בתהליך עם טיימר, מטלה, שיחה, מוצר בחנות), כניסה בלי קוד במייל/SMS ובלי 2FA |
| הוראות בדיקה לנציג של Google · Testing instructions to the Google rep | ⟪למלא⟫ אפשר להשתמש בסעיף 8 |
| רשימת בודקים · Testers | ⟪למלא⟫ כתובות `@gmail.com` בלבד |
| מדינות ושפות · Countries / languages | ⟪למלא⟫ הצעה: ישראל + ארה"ב, עברית + אנגלית (לבדוק שעברית מופיעה ברשימה) |
| מוצרים · Products | ⟪למלא⟫ Gemini app, ו-Search AI Mode אם זמין |
| דיווח ומחיקת תוכן פוגעני · UGC report/block | ⟪לבדוק⟫ המדיניות דורשת דרך לדווח ולחסום משתמש או תוכן באתר |

---

## 2. יצירת האפליקציה · Create app (לא ניתן לשנות אחר כך · cannot be changed later)

| שדה | ערך |
| --- | --- |
| **Name** | `1lev1` |
| **Category** | **Productivity** (מנהלי משימות ופרויקטים). חלופה: Business & CRM. ההמלצה: Productivity, כי המסלולים המרכזיים הם מטלות, טיימרים ו"מה מחכה לי". |
| **Connection type** | **MCP server** (Web, Android, iOS) |

למה `1lev1` ולא `1💗1`: המשתמש מקליד את השם אחרי `@`. אימוג'י לא נוח להקלדה ולא ברור אם הקונסולה מקבלת אותו. Why: users type the name after `@`.

---

## 3. פרטי האפליקציה · App details

**אייקון · Icon:** `docs/inprogress/muse/icon-512.png` (PNG, 512×512, 13KB, עומד בדרישה עד 1MB). אותו אייקון כמו ב-Muse.

**תיאור קצר · Description** (משפט אחד, פחות מ-30 מילים; מוצג למשתמש, לא משמש כהוראות למודל):

```
<en-US>Manage your consensual partnerships on 1lev1: see what's waiting for you, run mission timers and tasks, and prepare drafts while votes and money stay yours.</en-US>
<he-IL>נהלו את השותפויות שלכם ב-1lev1: ראו מה מחכה לכם, הפעילו טיימרים ומטלות והכינו טיוטות, כשהצבעות, חתימות וכסף נשארים אצלכם.</he-IL>
```

(25 מילים באנגלית, 20 בעברית · 25 words in English, 20 in Hebrew)

**יכולות · Capabilities** (שורה לכל יכולת, בלי מספור; כל שורה היא שדה נפרד בקונסולה):

```
<en-US>See what is waiting for you across your partnerships</en-US><he-IL>לראות מה מחכה לך בכל הרקמות שלך</he-IL>
<en-US>Start and stop the timer on a mission you hold</en-US><he-IL>להפעיל ולעצור טיימר על משימה שלך</he-IL>
<en-US>Find open missions that match your skills and apply to them</en-US><he-IL>למצוא משימות פתוחות שמתאימות לך ולהגיש מועמדות</he-IL>
<en-US>Take a task in your partnership and report on it</en-US><he-IL>לקחת מטלה ברקמה ולדווח עליה</he-IL>
<en-US>Read partnership conversations and draft replies for your approval</en-US><he-IL>לקרוא שיחות ברקמה ולהכין תשובות לאישורך</he-IL>
<en-US>Update your partnership's shop products, stock and orders</en-US><he-IL>לעדכן מוצרים, מלאי והזמנות בחנות של הרקמה</he-IL>
```

**פרומפטים לדוגמה · Example prompts** (לפחות 2 מתחילים ב-`@1lev1`, לפחות אחד מזכיר את השם באמצע; בלי מספור ובלי מירכאות):

```
<en-US>@1lev1 what's waiting for me today?</en-US><he-IL>@1lev1 מה מחכה לי היום?</he-IL>
<en-US>@1lev1 start my timer on the landing page mission</en-US><he-IL>@1lev1 תפעיל לי טיימר על משימת דף הנחיתה</he-IL>
<en-US>@1lev1 which open missions match my skills?</en-US><he-IL>@1lev1 אילו משימות פתוחות מתאימות לי?</he-IL>
<en-US>Check my tasks on 1lev1 and tell me which one to do first</en-US><he-IL>תבדוק את המטלות שלי ב-1lev1 ותגיד לי במה להתחיל</he-IL>
```

| שדה | ערך |
| --- | --- |
| Terms of Service URL | https://www.1lev1.com/terms |
| Privacy Policy URL | https://www.1lev1.com/privacy |
| Website URL | https://www.1lev1.com |

---

## 4. נקודת הקצה ואימות הדומיין · MCP endpoint and domain verification

**Endpoint:** `https://api.1lev1.com/api/mcp`

**איזו נקודת קצה ולמה · Which endpoint and why:** אין היום `/api/mcp/core` בריפו. PR 124 נמזג בסוף בתור "all tools" ושומר על `/api/mcp` בלבד. אז ממליצים על `/api/mcp`, ואת הצמצום עושים בקונסולה: בלוח הכלים של Google יש מתג לכל כלי (סעיף 6). כך יש נקודת קצה אחת לכל הסוכנים, ו-Google רואה רק מה שהשארנו דלוק.
There is no `/api/mcp/core` on main (PR 124 merged as "all tools"). Use `/api/mcp` and narrow it per tool in the console's Manage tool panel.

**אימות דומיין · Domain verification** (בקוד ב-PR הזה):

1. בקונסולה: **Download token** → `google-connected-apps.json`.
2. בשרת: להדביק את תוכן הקובץ (או רק את הטוקן) ב-`.env` בתור `GOOGLE_CONNECTED_APPS_TOKENS`, ולהפעיל מחדש.
3. לבדוק מהמחשב:
   ```
   curl -i https://api.1lev1.com/.well-known/google-connected-apps
   ```
   צריך לחזור `HTTP/2 200` עם `{"verification_tokens":["…"]}`. אם חוזר 301 ל-www, ה-nginx של `api.1lev1.com` מפנה נתיבים שאינם `/api/*`; צריך שגם `/.well-known/` יעבור לאפליקציה (כמו `/.well-known/oauth-protected-resource`).
4. **Verify domain**.

הנתיב: `src/routes/[x+2e]well-known/google-connected-apps/+server.ts`. בלי משתנה הוא מחזיר 404 (לא מציג כלום).

---

## 5. גישה והתחברות · Access credentials

| שדה | ערך |
| --- | --- |
| Does your server require authorization? | **Yes** |
| Authorization model | **User-delegated (Authorization Code)** |
| Client registration | **Client ID metadata or Dynamic client registration (recommended)**. השרת מפרסם `registration_endpoint` (DCR, RFC 7591). אין CIMD, אז Google יעבור ל-DCR. |
| Custom endpoints | להשאיר ריק. הגילוי עובד: `https://api.1lev1.com/.well-known/oauth-protected-resource/api/mcp` → `authorization_servers: ["https://www.1lev1.com"]` → `https://www.1lev1.com/.well-known/oauth-authorization-server` |
| Redirect URIs | ששת הכתובות שהקונסולה מציגה. ה-PR מוסיף את שלושת השרתים לרשימה המותרת (בהתאמה מדויקת לשם השרת, בלי wildcard על googleusercontent.com). |
| Developer authentication | **Authenticate via Pop up**. אם החלון נחסם: Redirect (fallback). |

מה Google דורש ומה יש לנו · Google's OAuth checklist against our server:

| דרישה | אצלנו |
| --- | --- |
| `authorization_endpoint`, `token_endpoint` | ✓ `/oauth/authorize`, `/oauth/token` |
| `response_types_supported` כולל `code` | ✓ |
| `registration_endpoint` | ✓ `/oauth/register` |
| `grant_types_supported`: `authorization_code`, `refresh_token` | ✓ (מפורסם) |
| PKCE `S256` | ✓ חובה אצלנו |
| `scopes_supported` | ✓ `mcp`, `mcp:read` |
| קישור קבוע (Persistent Linking) | ✓ טוקן הגישה הוא מפתח API שלא פג עד שהמשתמש מבטל. ל-DCR לא ניתן refresh token, וזה בסדר כי הטוקן לא פג. |
| Revocation endpoint | ✗ אופציונלי. כשמשתמש מנתק ב-Gemini, המפתח נשאר חי עד שמבטלים אותו באתר (הגדרות → חיבור סוכן AI). שיפור אפשרי בהמשך. |
| `instructions` ב-`initialize` | ✓ `src/lib/server/mcp/instructions.ts` |
| Streamable HTTP, POST ל-`initialize` ו-`tools/list` | ✓ |

**חסימת IP · IP allowlisting:** אם יש בשרת חסימה לפי IP (חומת אש, fail2ban, Cloudflare), לאפשר את טווחי Google:
`108.177.64.0/20, 142.250.88.0/22, 172.217.80.0/20, 192.178.20.0/22, 192.179.0.0/20, 74.125.232.0/24, 136.121.40.0/21`
(מתעדכן ב-https://developers.google.com/static/crawling/ipranges/user-triggered-agents.json).

---

## 6. סנכרון כלים וזמינות · Sync tools and availability

1. **Sync tools** מתחבר עם החשבון של ברוך. הוא רואה גם כלים של צוות הפלטפורמה.
2. ב-**Manage tool** לכבות:
   - כל כלי `growth*` (Growth, צוות הפלטפורמה בלבד, לא בחבילת Muse).
   - כל כלי שלא מופיע ב-`MUSE_SUBMISSION.md` סעיף 5.
3. **User confirmation required:** Google מסמן אוטומטית רק כלים עם `destructiveHint: true`. להוסיף ידנית את כל ה-"Sensitive write" מטבלת Muse (הודעה בשיחה, פתיחת שיחה, דיון קונצנזוס, תהליך, עדכון סטטוס הזמנה, וכו').
4. **Additional context:** לא לבקש מיקום. אפשר Locale (העדפת שפה), אבל לא חובה. בקשה מיותרת עלולה להיכשל בבדיקה.
5. כל גרסה ננעלת אחרי פרסום. שינוי כלים = גרסה חדשה וביקורת חדשה.

---

## 7. מדיניות: מה לבדוק לפני ההגשה · Policy items to check

- **"must never request, collect, or influence the model to provide user prompts"**: לוודא שאף כלי לא מבקש מהמודל את טקסט השיחה עם המשתמש (פרמטר כמו `context`/`userMessage`/`conversation`) ושלא נשמר בלוג. ⟪לבדוק⟫
- **תוכן משתמשים:** תנאי שימוש שאוסרים תוכן פוגעני, ודרך לדווח ולחסום באתר. ⟪לבדוק⟫
- **ניהול ומחיקת מידע:** דף שמסביר איך מוחקים חשבון ומידע. ⟪לבדוק⟫
- **הודעות לא רצויות:** סימון הזמנה כנשלחה שולח מייל לקונה. זה צפוי לקונה, לא ספאם, אבל כדאי לסמן את הכלי כ-"User confirmation required".

---

## 8. הוראות בדיקה לסוקרים · Reviewer instructions (draft)

```
Test account: ⟪TO FILL: email / password⟫ (no 2FA, no email code)
Sign-in: Gemini asks to connect 1lev1 → 1lev1 consent screen → Approve.
The account belongs to the demo partnership "⟪TO FILL⟫" with one open mission,
one mission in progress, one task and one shop product.

Try:
1. @1lev1 what's waiting for me today?        → getMyUpdatesTool
2. @1lev1 start my timer on <mission>, then stop it → timerActionTool
3. @1lev1 which open missions match my skills? → listMyMatchesTool / searchCatalogTool
4. Check my tasks on 1lev1                    → listMyTasksTool

No tool votes, signs, approves a profit split or a sale, or moves money.
Revoke access: 1lev1 → Settings → AI agent connection.
```

---

## 9. Gemini CLI Extensions Gallery

התוסף מוכן ב-`extensions/gemini-cli/` (`gemini-extension.json` + `GEMINI.md`). הגלריה ב-geminicli.com/extensions סורקת לבד, בלי טופס. היא דורשת:

1. ריפו **ציבורי** ב-GitHub.
2. `gemini-extension.json` **בשורש** הריפו. ⟵ בגלל זה צריך ריפו נפרד, למשל `Avi-ADAM/1lev1-gemini` ⟪של ברוך ליצור⟫, ולהעתיק אליו את שני הקבצים.
3. Topic בשם `gemini-cli-extension` ב-About של הריפו.
4. תג (tag), למשל `v1.1.0`. אחרי 24–48 שעות מופיע בגלריה.

התקנה למשתמש: `gemini extensions install https://github.com/Avi-ADAM/1lev1-gemini`. בהתחברות הראשונה נפתח דפדפן; ה-CLI נרשם ב-DCR עם `http://localhost:<port>/oauth/callback`, שכבר מותר אצלנו.
