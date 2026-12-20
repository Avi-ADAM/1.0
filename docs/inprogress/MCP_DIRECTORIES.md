# איפה עוד אפשר לרשום את שרת ה-MCP של 1lev1 · Where else to list the 1lev1 MCP server

> נסרק ב-2026-12-17. "רשום?" נבדק איפה שאפשר היה לקרוא מבחוץ; השאר מסומן לבדיקה. **לא נרשמנו ולא הגשנו לשום מקום.**
> Scanned 2026-12-17. Nothing was signed up for or submitted.
> הטקסטים והקבצים המוכנים להגשה · Ready-to-send packages: [MARKETPLACE_SUBMISSIONS](./MARKETPLACE_SUBMISSIONS.md).

## א. מה כבר קיים · Already in progress

| מקום | מצב | הצעד הבא |
| --- | --- | --- |
| Official MCP Registry | ✓ רשום: `io.github.Avi-ADAM/1lev1` גרסה 1.1.0 (פעיל, latest, 12.12) | לעדכן גרסה כשמשתנים כלים |
| Glama | ✓ רשום, תג על `/mcp` | — |
| Smithery | נמצא רישום `aviadam-segel/onelev1` בחיפוש. לא הצלחתי לפתוח את הדף. Smithery שינה את השירות אחרי 31.10.2026 (כתובות ה-proxy שלו נסגרו). | ⟪לבדוק⟫ שזה החשבון שלך ושהרישום מצביע ל-`https://api.1lev1.com/api/mcp` ולא לכתובת proxy ישנה |
| mcpbundles.com | נמצא דף "1lev1 mcp" בחיפוש | ⟪לבדוק⟫ שהפרטים נכונים |
| Serverdex | ממתין לתביעה (תג באתר) | שלך |
| Claude connector directory | הוגש, ממתין | רק דרך הפורטל |
| awesome-remote-mcp-servers | PR לא נפתח | שלך |
| ChatGPT app directory | חסר קוד דומיין | ראו שורה 1 בטבלה ב' |
| Meta Muse | הוגש, בבדיקה (20.12.2026) | — |
| Product Hunt | לא נעשה | — |

## ב. מקומות שפספסנו · Missed so far

מסודר לפי כמה משתמשים זה פותח מול כמה עבודה.

| # | מקום | מה צריך | עלות | הצעד הבא |
| --- | --- | --- | --- | --- |
| 1 | **ChatGPT app directory** ([מדריך](https://developers.openai.com/apps-sdk/deploy/submission)) | אימות ארגון (פרטי או עסקי); טוקן כטקסט נקי (לא JSON) ב-`/.well-known/openai-apps-challenge`; `mcp.json` עם `com.openai` (כבר קיים ב-`plugins/1lev1/mcp.json`, מצב `dcr`); חשבון בדיקה בלי קוד במייל; 5 בדיקות חיוביות, 3 שליליות, וסרטון הדגמה | אין עמלה מוזכרת | אפשר להוסיף נתיב לטוקן כמו של Google, מתוך env. לא עשיתי, כי לא ביקשת. |
| 2 | **Google Connected Apps** (Gemini + Search) | ראו `GEMINI_SUBMISSION.md` | חינם (preview, בקשת גישה) | להגיש בקשת גישה |
| 3 | **Gemini CLI Extensions Gallery** | ריפו ציבורי עם `gemini-extension.json` בשורש, topic `gemini-cli-extension`, תג | חינם, סריקה אוטומטית | ריפו נפרד; הקבצים מוכנים ב-`extensions/gemini-cli/` |
| 4 | **Microsoft MCP certification** (Copilot chat, Copilot Studio, Foundry) ([מדריך](https://learn.microsoft.com/en-us/mcp-servers/mcp-certification)) | חשבון Partner Center עם אימות עסק, הרשמה לתוכנית Microsoft 365 and Copilot, DCR נתמך; קבצי manifest ב-ASCII בלבד. Microsoft כותבים ש-PKCE "לא נתמך" אצלם, ואצלנו PKCE חובה: לבדוק לפני הגשה. בגלל עומס הם מעבדים רק חלק מההגשות. | לא מוזכר | בקשה דרך טופס ה-intake שבמדריך. כבד יחסית. |
| 5 | **Microsoft MCP Center** (mcp.microsoft.com) | תגובה ב-issue של `Azure/mcp-center` ב-GitHub עם פרטי השרת | חינם | תגובה אחת ב-GitHub |
| 6 | **Docker MCP Catalog** ([CONTRIBUTING](https://github.com/docker/mcp-registry/blob/main/CONTRIBUTING.md)) | PR ל-`docker/mcp-registry` עם `server.yaml` מסוג `remote` + OAuth, `tools.json` ריק, `readme.md`; פרטי בדיקה בטופס; **רישיון** שמאפשר שימוש (המחבר `1lev1-mcp` ב-MIT; לריפו 1.0 אין LICENSE) | חינם | הקבצים מוכנים ב-`extensions/docker/`; להריץ `task validate`, ואז PR |
| 7 | **Cursor Marketplace** + **cursor.directory** | בקשת מפרסם; התוסף חייב להיות קוד פתוח. `plugins/1lev1` כבר בפורמט Agent Plugins. | חינם | כתובות החזרה נוספו (סעיף ג). בתוסף הציבורי `1lev1-agent` חסר `mcp.json`; הקבצים מוכנים ב-`extensions/cursor/`. |
| 8 | **Mistral Le Chat** — ספריית מחברים | אין טופס הגשה ציבורי. משתמשים יכולים להוסיף "Custom connector" עם הכתובת. | — | כתובת החזרה נוספה (סעיף ג). אחרי הפריסה לבדוק מחבר מותאם, ואז לפנות ל-Mistral. |
| 9 | **MCP Market** (mcpmarket.com/submit) | טופס עם כתובת ריפו ב-GitHub | חינם (4–6 שבועות) או $29 חד-פעמי | טופס |
| 10 | **PulseMCP**, **API Tracker**, **GitHub MCP Registry / VS Code** | מושכים אוטומטית מה-Official Registry. PulseMCP סגר הגשות חדשות. | חינם | ⟪לבדוק⟫ שמופיעים; אם לא, אצל API Tracker יש טופס תיקון |
| 11 | **Prowl** (prowl.world) | סריקה אוטומטית, תביעה דרך אימות דומיין | רישום חינם | לבדוק אם נסרק |

## ג. לפני כל רישום חדש: כתובת החזרה · Before any new listing: the OAuth callback

השרת מקבל רישום OAuth רק לכתובות חזרה מרשימה סגורה (`src/lib/server/oauth/redirects.ts`). כתובת אחת שלא ברשימה מפילה את כל הרישום עם `invalid_redirect_uri`. נבדק מול השרת החי ב-2026-12-17: Cursor, Le Chat, Copilot Studio, VS Code ו-Google נדחו. ה-PR הזה מוסיף:

| לקוח | כתובת | מקור |
| --- | --- | --- |
| VS Code | `https://vscode.dev/redirect` וגם `https://insiders.vscode.dev/redirect` (נרשמות יחד) | [קוד המקור](https://github.com/microsoft/vscode/blob/main/src/vs/base/common/oauth.ts) |
| Cursor | `https://www.cursor.com/agents/mcp/oauth/callback`; שולחן העבודה עבר ל-`http://localhost:8787/callback`; גרסאות ישנות: `cursor://anysphere.cursor-mcp/oauth/callback` | [Cursor](https://cursor.com/docs/mcp), [Pigment](https://kb.pigment.com/docs/connect-to-ai-platforms) לישנה |
| Mistral Le Chat | `https://callback.mistral.ai/v1/integrations_auth/oauth2_callback` | [Pigment](https://kb.pigment.com/docs/connect-to-ai-platforms). Mistral עצמם לא מתעדים אותה |
| Copilot Studio | `https://global.consent.azure-apim.net/redirect/…` (סיומת שונה לכל מחבר, לכן לפי שרת) | [Pigment](https://kb.pigment.com/docs/connect-to-ai-platforms) |
| Microsoft 365 Copilot | `https://teams.microsoft.com/api/platform/v1.0/oAuthRedirect` | [Microsoft](https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/plugin-authentication-oauth) |
| n8n Cloud (נוסף לצד `*.app.n8n.cloud`) | `https://oauth.n8n.cloud/oauth2/callback` | [Pigment](https://kb.pigment.com/docs/connect-to-ai-platforms), [Zuora](https://docs.zuora.com/zuora-ai/zuora-mcp-server/zuora-mcp-server/configure-zuora-remote-mcp-server/redirect-uris-by-mcp-client) |

לכל מקום חדש: לברר את הכתובת המדויקת ולהוסיף אותה כ-URI שלם (רשומה עם `://` נבדקת בהתאמה מלאה); שרת שלם רק כשהנתיב משתנה. אם `MCP_OAUTH_REDIRECT_HOSTS` מוגדר בשרת, הוא מחליף את הרשימה כולה, וגם הוא מקבל URI שלם.

מקורות · Sources:
[apideck: MCP directories 2026](https://www.apideck.com/blog/mcp-server-directories) ·
[Gemini CLI: Release extensions](https://geminicli.com/docs/extensions/releasing/) ·
[Mistral: MCP connectors directory](https://help.mistral.ai/en/articles/393505-browsing-the-mcp-connectors-directory) ·
[Official registry API](https://registry.modelcontextprotocol.io/v0/servers?search=1lev1)
