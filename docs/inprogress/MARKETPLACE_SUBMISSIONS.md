# חבילות הגשה למרקטפלייסים · Marketplace submissions, ready to send

> **סטטוס (2026-12-17):** הטקסטים והקבצים מוכנים. **שום דבר לא הוגש.** הסקירה המלאה של המקומות: [MCP_DIRECTORIES](./MCP_DIRECTORIES.md).
>
> **קודם פורסים, אחר כך מגישים.** עד שהקוד עם כתובות החזרה עולה לשרת, סוקר ב-Cursor, ב-VS Code או ב-Copilot Studio ייכשל בהתחברות. Gemini CLI ו-MCP Market לא תלויים בזה.

## בדיקה אחרי הפריסה · Check after deploying

```
curl -s -X POST https://www.1lev1.com/oauth/register -H "content-type: application/json" -d '{"client_name":"probe","redirect_uris":["https://insiders.vscode.dev/redirect","https://vscode.dev/redirect","http://127.0.0.1/","http://127.0.0.1:33418/"]}'
```

צריך לחזור `client_id`. `invalid_redirect_uri` אומר שהגרסה עוד לא עלתה, או ש-`MCP_OAUTH_REDIRECT_HOSTS` מוגדר בשרת ומחליף את הרשימה.
אחר כך התחברות אמיתית אחת בכל לקוח: הרישום נבדק בטסטים, אבל הזרימה המלאה מול Cursor, Le Chat ו-Copilot Studio עוד לא.

## 1. Gemini CLI Extensions Gallery

ריפו ציבורי חדש `Avi-ADAM/1lev1-gemini` עם תוכן `extensions/gemini-cli/` בשורש, topic `gemini-cli-extension`, תג `v1.1.0`. הגלריה סורקת לבד.

## 2. Microsoft MCP Center

תגובה ב-https://github.com/Azure/mcp-center/issues/4:

```
- **🔧 MCP Type**: remote (Streamable HTTP), https://api.1lev1.com/api/mcp
- **📛 MCP Server Name**: 1lev1
- **📄 Brief Description**: 1lev1 is a platform for consent-based partnerships ("rikmas"), where the work, resources and money each partner brings become a share. From an AI assistant, members see what is waiting for them, run mission timers, take and report tasks, find open missions that match their skills, and prepare drafts. No tool votes, signs, approves a profit split or moves money; people do that on the site.
- **🔐 OAuth 2.1 Support**: Yes: authorization code with PKCE (S256) and dynamic client registration
- **🐙 GitHub Repository**: https://github.com/Avi-ADAM/1lev1-mcp (MIT). Official MCP Registry: io.github.Avi-ADAM/1lev1
- **🎨 Icon URL**: https://raw.githubusercontent.com/Avi-ADAM/1.0/main/docs/inprogress/muse/icon-512.png
- **📂 Category**: Productivity
- **Docs**: https://www.1lev1.com/mcp
```

## 3. Docker MCP Catalog

PR ל-`docker/mcp-registry` שמוסיף את `extensions/docker/1lev1/` בתור `servers/1lev1/`. כותרת: `Add 1lev1 remote MCP server`.

- **רישיון:** המחבר `1lev1-mcp` כבר ב-MIT, אז אפשר להגיש איתו. קוד השרת עצמו (ריפו `1.0`) בלי רישיון; אם הסוקר ידרוש רישיון גם לו, זו החלטה של ברוך.
- **לפני ה-PR:** `task validate -- --name 1lev1` (דורש Go ו-Task). לא הורץ. שם שמתחיל בספרה ומשתנה סביבה `1LEV1_…` עלולים להיפסל; אם כן, `onelev1` / `ONELEV1_…`.
- **של ברוך:** פרטי חשבון בדיקה ב-https://forms.gle/6Lw3nsvu2d6nFg8e6.

## 4. Cursor Marketplace

1. להעתיק את `extensions/cursor/` לריפו `Avi-ADAM/1lev1-agent` (חסר שם `mcp.json`, ובלעדיו התוסף מותקן בלי חיבור לשרת).
2. לבדוק מקומית ב-`~/.cursor/plugins/local/1lev1`.
3. **של ברוך** (דורש חשבון): https://cursor.com/marketplace/publish עם הקישור `https://github.com/Avi-ADAM/1lev1-agent`.

## 5. MCP Market

**של ברוך**, בדפדפן (האתר חוסם גישה אוטומטית): https://mcpmarket.com/submit עם `https://github.com/Avi-ADAM/1lev1-mcp`. המסלול החינמי לוקח 4–6 שבועות; אין צורך ב-$29.
לפני כן כדאי להוסיף לריפו תיאור ו-topics, כרגע הם ריקים:

```
gh repo edit Avi-ADAM/1lev1-mcp --description "Connect AI agents to 1lev1: consent-based partnerships, mission timers, tasks and shared decisions over MCP." --homepage https://www.1lev1.com/mcp --add-topic mcp --add-topic mcp-server --add-topic model-context-protocol --add-topic productivity --add-topic time-tracking
```

## 6. Mistral Le Chat

אין טופס הגשה. אחרי הפריסה המשתמשים יכולים להוסיף מחבר מותאם עם `https://api.1lev1.com/api/mcp`. לבדוק התחברות אחת, ואז לפנות ל-Mistral.

## 7. Microsoft certification (Copilot)

להמתין. המדריך אומר ש-PKCE לא נתמך במסלול ההסמכה, ואצלנו הוא חובה. ויתור על PKCE מחליש את האבטחה, ולא כדאי לעשות אותו בשביל רישום. מחבר שמשתמש מוסיף בעצמו ב-Copilot Studio (Dynamic discovery) לא צריך הסמכה.
