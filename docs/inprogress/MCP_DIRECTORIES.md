# איפה עוד אפשר לרשום את שרת ה-MCP של 1lev1 · Where else to list the 1lev1 MCP server

> נסרק ב-2026-12-17. "רשום?" נבדק איפה שאפשר היה לקרוא מבחוץ; השאר מסומן לבדיקה. **לא נרשמנו ולא הגשנו לשום מקום.**
> Scanned 2026-12-17. Nothing was signed up for or submitted.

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
| Meta Muse | בעבודה (PR 124) | — |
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
| 6 | **Docker MCP Catalog** ([CONTRIBUTING](https://github.com/docker/mcp-registry/blob/main/CONTRIBUTING.md)) | PR ל-`docker/mcp-registry` עם `server.yaml` מסוג `remote` + OAuth, `tools.json` ריק, `readme.md`; פרטי בדיקה בטופס; **רישיון** שמאפשר שימוש (לריפו 1.0 אין קובץ LICENSE) | חינם | להחליט על רישיון, ואז PR |
| 7 | **Cursor Marketplace** + **cursor.directory** | בקשת מפרסם; התוסף חייב להיות קוד פתוח. `plugins/1lev1` כבר בפורמט Agent Plugins. | חינם | ⚠ Cursor חוזר ל-OAuth בכתובת `cursor://…`. השרת מקבל רק https או localhost, אז ההתחברות תיכשל עד שמוסיפים את הכתובת שלהם. לבדוק לפני הגשה. |
| 8 | **Mistral Le Chat** — ספריית מחברים | אין טופס הגשה ציבורי. משתמשים יכולים להוסיף "Custom connector" עם הכתובת. | — | ⚠ כתובת החזרה של Le Chat לא ברשימה המותרת שלנו, אז גם מחבר מותאם יידחה. לבדוק את הכתובת שלהם ולהוסיף, ואז לפנות ל-Mistral. |
| 9 | **MCP Market** (mcpmarket.com/submit) | טופס עם כתובת ריפו ב-GitHub | חינם (4–6 שבועות) או $29 חד-פעמי | טופס |
| 10 | **PulseMCP**, **API Tracker**, **GitHub MCP Registry / VS Code** | מושכים אוטומטית מה-Official Registry. PulseMCP סגר הגשות חדשות. | חינם | ⟪לבדוק⟫ שמופיעים; אם לא, אצל API Tracker יש טופס תיקון |
| 11 | **Prowl** (prowl.world) | סריקה אוטומטית, תביעה דרך אימות דומיין | רישום חינם | לבדוק אם נסרק |

## ג. לפני כל רישום חדש: כתובת החזרה · Before any new listing: the OAuth callback

השרת מקבל רישום OAuth רק לכתובות חזרה מרשימה סגורה (`src/lib/server/oauth/redirects.ts`): Claude, ChatGPT/OpenAI, stav-group, n8n Cloud, localhost, ועכשיו Google. לקוח שחוזר לכתובת אחרת (כנראה Le Chat, Cursor בכתובת `cursor://` ו-Copilot Studio) יקבל `invalid_redirect_uri` כבר ברישום. לכל מקום חדש: לברר את כתובת החזרה המדויקת שלו, ולהוסיף שם שרת מדויק (לא wildcard רחב). אם `MCP_OAUTH_REDIRECT_HOSTS` מוגדר בשרת, הוא מחליף את הרשימה כולה.

מקורות · Sources:
[apideck: MCP directories 2026](https://www.apideck.com/blog/mcp-server-directories) ·
[Gemini CLI: Release extensions](https://geminicli.com/docs/extensions/releasing/) ·
[Mistral: MCP connectors directory](https://help.mistral.ai/en/articles/393505-browsing-the-mcp-connectors-directory) ·
[Official registry API](https://registry.modelcontextprotocol.io/v0/servers?search=1lev1)
