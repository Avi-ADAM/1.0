# חבילת ההגשה ל-Muse · Muse submission package

> **סטטוס:** טיוטה. הקוד ב-PR `mcp/muse-review-readiness`, לא נפרס. **שום דבר לא הוגש.**
> כל שדה שמסומן `⟪למלא⟫` הוא עובדה על החברה או החשבון שרק ברוך יודע. לא המצאנו אף אחד מהם.
>
> **Status:** draft. Code is in PR `mcp/muse-review-readiness`, not deployed. **Nothing has been submitted.**
> Every field marked `⟪TO FILL⟫` is a company or account fact only the owner knows. None of them were made up.

---

## 1. מה צריך למלא לפני ההגשה · Blanks to fill before submitting

| שדה · Field                                                                | ערך · Value                                                                                   |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| שם החברה המשפטי · Legal company name                                       | ⟪למלא · TO FILL⟫                                                                              |
| שם מלא של איש הקשר · Contact full name                                     | ⟪למלא · TO FILL⟫                                                                              |
| מייל עבודה · Work email                                                    | ⟪למלא · TO FILL⟫                                                                              |
| מייל תמיכה למשתמשים · User support email                                   | ⟪למלא · TO FILL⟫                                                                              |
| איש קשר לאירוע אבטחה · Security incident contact                           | ⟪למלא · TO FILL⟫                                                                              |
| כמה זמן נשמרים לוגים של קריאות MCP · MCP request log retention             | ⟪למלא · TO FILL⟫ (לבדוק ב-Axiom · check the Axiom dataset retention)                          |
| האם נתוני משתמשים משמשים לאימון מודלים · Is user data used to train models | ⟪למלא · TO FILL⟫                                                                              |
| האם יש תשלומים דרך הכלים · Does any tool move money                        | לפי הקוד: לא. אף כלי לא מעביר כסף, לא מאשר חלוקה ולא מאשר מכירה. ⟪לאשר · CONFIRM⟫             |
| דפי פרטיות ותנאים באנגלית · English privacy and terms pages                | ⟪לבדוק · CHECK⟫ ש-`/privacy` ו-`/terms` מוצגים באנגלית למשתמש שאינו דובר עברית                |
| חשבון בדיקה לסוקרים עם נתוני דמו · Seeded reviewer test account            | ⟪למלא · TO FILL⟫ (חשבון + רקמה עם משימה פתוחה, טיימר, שיחה)                                   |
| `client_id` / `client_secret` של Muse                                      | מהלקוח הקבוע `meta-muse` שנבנה בסשן Claude Code המקומי. ⟪למלא · TO FILL⟫. הסוד לא נכנס לריפו. |
| אייקון · Icon                                                              | ⟪למלא · TO FILL⟫ (יש לוגו שטוח עם לב ורוד בקבצי הפרויקט, `/logo`)                             |

---

## 2. סקירה · Overview

**שם · Name:** 1💗1 (1lev1)

**תיאור קצר (עברית):** 1💗1 היא פלטפורמה לשותפויות בהסכמה ("רקמות"). העבודה, המשאבים והכסף שכל שותף מביא הופכים לחלק שלו ברקמה. החיבור נותן לסוכן לראות מה מחכה לך, לנהל טיימרים ומשימות, ולהכין טיוטות. החלטות, חתימות וכסף נשארים בידיים שלך.

**Short description (English):** 1💗1 is a platform for consensual partnerships ("rikmas"). The work, resources and money each partner brings become their share. This connector lets your agent see what is waiting for you, run mission timers and tasks, and prepare drafts. Votes, signatures and money stay with you.

**קטגוריה · Category:** Productivity / Collaboration

**אתר · Website:** https://www.1lev1.com
**תיעוד · Docs:** https://www.1lev1.com/mcp
**פרטיות · Privacy:** https://www.1lev1.com/privacy
**תנאים · Terms:** https://www.1lev1.com/terms

---

## 3. פרטים טכניים · Technical spec

|                                     |                                                                                                                                    |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Endpoint להגשה · Endpoint to submit | `https://api.1lev1.com/api/mcp/core` (45 כלים · 45 tools)                                                                          |
| Endpoint מלא · Full endpoint        | `https://api.1lev1.com/api/mcp` (כל הכלים, לא להגשה הראשונה · all tools, not for the first submission)                             |
| Transport                           | Streamable HTTP                                                                                                                    |
| Auth                                | OAuth 2.1 + PKCE. Authorization `https://api.1lev1.com/oauth/authorize`, token `https://api.1lev1.com/oauth/token`                 |
| Protected resource metadata         | `https://api.1lev1.com/.well-known/oauth-protected-resource/api/mcp/core`                                                          |
| Scopes                              | `mcp` (גישה מלאה כמו היום · full access, as today), `mcp:read` (קריאה בלבד · read-only)                                            |
| Client registration                 | לקוח קבוע `meta-muse` (Muse לא תומך ב-DCR) · fixed pre-registered client `meta-muse`                                               |
| Redirect URI                        | `https://agent.meta.ai/api/hatch/oauth/callback`                                                                                   |
| Rate limits (לכל מפתח · per key)    | קריאה 120/דקה, כתיבה 20/דקה, AI ‏10/שעה · read 120/min, write 20/min, AI 10/hour. נאכף לכל מופע שרת · enforced per server instance |
| ביטול גישה · Revocation             | הגדרות → חיבור סוכן AI (`/me/settings/mcp`) או מפתחות API · Settings → AI agent connection or API keys                             |
| Annotations                         | `readOnlyHint` נגזר מהשכבה בקוד; `openWorldHint: true` רק ל-`uploadMediaFromUrlTool` (לא בדלת ה-core)                              |

**`mcp:read`:** טוקן עם `mcp:read` בלבד רואה ומפעיל רק כלים עם `readOnlyHint: true`. השרת בודק את זה בכל קריאה, לא רק ברשימה. במסך ההסכמה המשתמש רואה שזו גישת קריאה בלבד, והמפתח נקרא "… · read-only".
A token with only `mcp:read` lists and can call only tools with `readOnlyHint: true`. The server re-checks on every call, not only in the listing.

---

## 4. מודל הבטיחות · Safety model

(זה הנוסח שבהוראות השרת, `WHAT_TOOLS_DO` ב-`src/lib/server/mcp/instructions.ts`. נבדק מול הקוד.)

**English:**

- Read tools change nothing.
- At once, with no vote: the user's own records (their timer, their candidacy, taking a task, drafts that only they see).
- Visible to others under the user's name: posting in a conversation, opening a rikma or mission conversation.
- Waits for people: proposed tasks, task reports, applications to a mission. Nothing binds another member until they sign or the rikma's consent clock runs out.
- No tool votes, signs, approves a profit split or sale, accepts offers, moves money, or emails or messages anyone outside the platform.
- The agent acts only where the user could act themselves on the site, and asks the user before calls other people will see.

**עברית:**

- כלי קריאה לא משנים כלום.
- מיד, בלי הצבעה: רשומות של המשתמש עצמו (הטיימר שלו, המועמדות שלו, לקיחת מטלה, טיוטות שרק הוא רואה).
- גלוי לאחרים בשם המשתמש: הודעה בשיחה, פתיחת שיחת רקמה או משימה.
- מחכה לאנשים: הצעת מטלה, דיווח על מטלה, הגשת מועמדות. שום דבר לא מחייב חבר אחר עד שהוא חותם או ששעון ההסכמה של הרקמה נגמר.
- אף כלי לא מצביע, חותם, מאשר חלוקה או מכירה, מקבל הצעות, מעביר כסף, או שולח מייל או הודעה למישהו מחוץ לפלטפורמה.
- הסוכן פועל רק איפה שהמשתמש יכול לפעול בעצמו באתר, ושואל אותו לפני קריאה שאחרים יראו.

**מה לא בדלת ה-core · Not in the core door:** `prepareSignup` ו-`getPlatformInfo` (כלים ציבוריים בלי חשבון), חנות, לקוחות אפשריים, Growth, קונצנזוס. הם נשארים בדלת המלאה, `/api/mcp`.

---

## 5. הכלים בדלת ה-core · Core tools (45)

36 כלי קריאה, 9 כלי כתיבה · 36 read, 9 write.

| Tool                          | Title                                       | Kind                      |
| ----------------------------- | ------------------------------------------- | ------------------------- |
| `findUserProjectsTool`        | Find my rikmas                              | Read                      |
| `getProjectDetailsTool`       | Get rikma details                           | Read                      |
| `getProjectMembersTool`       | List rikma members                          | Read                      |
| `getProjectStatsTool`         | Get rikma stats                             | Read                      |
| `listProjectResourcesTool`    | List rikma resources                        | Read                      |
| `getMyUpdatesTool`            | What's waiting for me                       | Read                      |
| `getDecisionTool`             | Get a decision                              | Read                      |
| `getMyStakeTool`              | Get my share in a rikma                     | Read                      |
| `getRikmaLedgerTool`          | Get rikma sales and splits                  | Read                      |
| `searchContentTool`           | Search my rikmas                            | Read                      |
| `getRikmaContextTool`         | Get a rikma's working context               | Read                      |
| `getPlaybookTool`             | Read a rikma playbook                       | Read                      |
| `listRikmaProcessesTool`      | List rikma processes                        | Read                      |
| `listUserMissionsTool`        | List my missions                            | Read                      |
| `findMissionTool`             | Find one of my missions                     | Read                      |
| `getMissionDetailsTool`       | Get mission details                         | Read                      |
| `getMemberMissionsTool`       | List a member's missions                    | Read                      |
| `getActiveTimersTool`         | Get running timers                          | Read                      |
| `getMissionStatsTool`         | Get mission stats                           | Read                      |
| `timerActionTool`             | Start or stop a mission timer               | Write (own records)       |
| `whereAmIWorkingTool`         | Find my rikma and missions for a repository | Read                      |
| `listMyTasksTool`             | List my tasks                               | Read                      |
| `getTaskContextTool`          | Get a task with its context                 | Read                      |
| `claimTaskTool`               | Take a task                                 | Write (own records)       |
| `reportTaskTool`              | Report on a task                            | Write (waits for consent) |
| `createTaskTool`              | Propose a task                              | Write (waits for consent) |
| `listMyMatchesTool`           | List my matches                             | Read                      |
| `searchCatalogTool`           | Search the catalog                          | Read                      |
| `searchRikmasTool`            | Search rikmas                               | Read                      |
| `findPartnersTool`            | Find partners by skill                      | Read                      |
| `applyToMissionTool`          | Apply to an open mission                    | Write (waits for consent) |
| `listMyApplicationsTool`      | List my applications                        | Read                      |
| `withdrawCandidacyTool`       | Withdraw my candidacy                       | Write (own records)       |
| `createProjectTool`           | Prepare a new rikma                         | Read                      |
| `prepareMissionTool`          | Prepare a mission                           | Read                      |
| `prepareResourceTool`         | Prepare a resource                          | Read                      |
| `navigateToPageTool`          | Link to a site page                         | Read                      |
| `getSitePagesTool`            | List site pages                             | Read                      |
| `listMyConversationsTool`     | List my conversations                       | Read                      |
| `readConversationTool`        | Read a conversation                         | Read                      |
| `postConversationMessageTool` | Post to a conversation                      | Write (visible to others) |
| `openRikmaConversationTool`   | Open the rikma conversation                 | Write (visible to others) |
| `openMissionConversationTool` | Open a mission's conversation               | Write (visible to others) |
| `listMyWishesTool`            | List my wishes                              | Read                      |
| `getWishDetailsTool`          | Get wish details                            | Read                      |

הרשימה בקוד: `src/lib/server/mcp/toolProfiles.ts`. בדיקה שמוודאת שאין שם חנות, Growth או כלים ציבוריים: `toolProfiles.test.ts`.

---

## 6. דוגמאות לבקשות · Example prompts

**English:**

1. "What's waiting for me on 1lev1 today?"
2. "Start my timer on the landing-page mission and stop it when I say so."
3. "Which open missions match my skills? Read me the hours and rate of the best one."
4. "Take the 'fix the signup email' task in my rikma and tell me what it involves."
5. "Draft a message for the rikma conversation saying the design is ready for review, and show it to me before posting."

**עברית:**

1. "מה מחכה לי היום ב-1💗1?"
2. "תפעיל לי טיימר על משימת דף הנחיתה ותעצור כשאגיד."
3. "אילו משימות פתוחות מתאימות לי? תקריא לי שעות ותעריף של הכי מתאימה."
4. "תיקח את המטלה 'לתקן את מייל ההרשמה' ברקמה שלי ותגיד לי מה היא כוללת."
5. "תכין הודעה לשיחת הרקמה שהעיצוב מוכן לבדיקה, ותראה לי לפני שאתה מפרסם."

---

## 7. מה עוד לא נבדק · Not yet verified

- זרימת OAuth מלאה מול Muse עם `meta-muse` ו-`scope=mcp:read`.
- הדלת `/api/mcp/core` מול לקוח MCP אמיתי אחרי deploy.
- שהלקוח `meta-muse` מבקש `scope` נכון (`mcp` או `mcp:read`). בלי scope מקבלים `mcp` כמו היום.
