# חבילת ההגשה ל-Muse · Muse submission package

> **סטטוס (20.12.2026):** הוגש במלואו, **בבדיקה אצל Meta** (In review). Meta קראה 109 כלים, 15 משאבים ו-prompt אחד. אין לשנות סיסמה, לבטל מפתח `MCP · Muse` או למחוק את משתמשי הבדיקה (256, 258): הבודקים משתמשים בהם.
> כל שדה שמסומן `⟪למלא⟫` הוא עובדה על החברה או החשבון שרק ברוך יודע. לא המצאנו אף אחד מהם.
>
> **Status (2026-12-20):** fully submitted, **in review at Meta**. It listed 109 tools, 15 resources, 1 prompt. Do not change the password, revoke the `MCP · Muse` key or delete the test users (256, 258): reviewers use them.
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
| חשבון בדיקה לסוקרים עם נתוני דמו · Seeded reviewer test account            | ⟪למלא · TO FILL⟫ (שמפעיל כל כלי שהוגש: רקמה, משימות, שיחה, חנות, הזמנה. כניסה בלי קוד במייל או SMS, וקבוע לאורך זמן · exercises every submitted tool; no email/SMS code at sign-in; kept for as long as the connector is listed)                                   |
| `client_id` / `client_secret` של Muse                                      | `meta-muse`, פרוס. הסוד ב-`.env` בשרת (`OAUTH_CLIENT_META_MUSE_SECRET`), לא בריפו. · deployed; the secret is only in the server's `.env`. |
| אייקון · Icon | `docs/inprogress/muse/icon-512.png` |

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
| Endpoint | `https://api.1lev1.com/api/mcp` (110 כלים · tools) |
| Transport                           | Streamable HTTP                                                                                                                    |
| Auth                                | OAuth 2.1 + PKCE. Authorization `https://api.1lev1.com/oauth/authorize`, token `https://api.1lev1.com/oauth/token`                 |
| Protected resource metadata         | `https://api.1lev1.com/.well-known/oauth-protected-resource/api/mcp`                                                          |
| Scopes                              | `mcp` (גישה מלאה כמו היום · full access, as today), `mcp:read` (קריאה בלבד · read-only)                                            |
| Client registration                 | DCR: בטופס נבחר "Muse registers its own client" · the form uses DCR. הלקוח הקבוע `meta-muse` נשאר כגיבוי · the fixed client stays as a fallback                                               |
| Redirect URI                        | `https://muse.ai/api/hatch/oauth/callback`, `https://agent.meta.ai/api/hatch/oauth/callback`                                                                                   |
| Rate limits (לכל מפתח · per key)    | קריאה 120/דקה, כתיבה 20/דקה, AI ‏10/שעה · read 120/min, write 20/min, AI 10/hour. נאכף לכל מופע שרת · enforced per server instance |
| ביטול גישה · Revocation             | הגדרות → חיבור סוכן AI (`/me/settings/mcp`) או מפתחות API · Settings → AI agent connection or API keys                             |
| Annotations                         | `readOnlyHint` נגזר מהשכבה בקוד; `openWorldHint: true` רק ל-`uploadMediaFromUrlTool`                              |

**`mcp:read`:** טוקן עם `mcp:read` בלבד רואה ומפעיל רק כלים עם `readOnlyHint: true`. השרת בודק את זה בכל קריאה, לא רק ברשימה. במסך ההסכמה המשתמש רואה שזו גישת קריאה בלבד, והמפתח נקרא "… · read-only".
A token with only `mcp:read` lists and can call only tools with `readOnlyHint: true`. The server re-checks on every call, not only in the listing.

---

## 4. מודל הבטיחות · Safety model

(זה הנוסח שבהוראות השרת, `WHAT_TOOLS_DO` ב-`src/lib/server/mcp/instructions.ts`. נבדק מול הקוד.)

**English:**

- Read tools change nothing.
- At once, with no vote: the user's own records (their timer, their candidacy, taking a task, hiding a suggestion, drafts that only they see).
- Visible to others under the user's name: posting in a conversation, opening a rikma or mission conversation, adding to a consensus discussion.
- Waits for people: proposed tasks, task reports, applications to a mission. Nothing binds another member until they sign or the rikma's consent clock runs out.
- At once, in a rikma the user belongs to: its shared working records - shop products, stock, orders and prospects - as any member can on the site.
- Marking an order shipped makes the platform email the buyer. No other tool emails or messages a person outside the platform.
- No tool votes, signs, approves a profit split or sale, accepts offers, or moves money. Signing is the consent of the person and stays on the site by design.
- The agent acts only where the user could act themselves on the site, and asks the user before calls other people will see.

**עברית:**

- כלי קריאה לא משנים כלום.
- מיד, בלי הצבעה: רשומות של המשתמש עצמו (הטיימר שלו, המועמדות שלו, לקיחת מטלה, טיוטות שרק הוא רואה).
- גלוי לאחרים בשם המשתמש: הודעה בשיחה, פתיחת שיחת רקמה או משימה, הוספה לדיון קונצנזוס.
- מחכה לאנשים: הצעת מטלה, דיווח על מטלה, הגשת מועמדות. שום דבר לא מחייב חבר אחר עד שהוא חותם או ששעון ההסכמה של הרקמה נגמר.
- מיד, ברקמה שהמשתמש חבר בה: רשומות העבודה המשותפות - מוצרים, מלאי, הזמנות ולקוחות אפשריים - כמו שכל חבר יכול באתר.
- סימון הזמנה כנשלחה גורם לפלטפורמה לשלוח מייל לקונה. אף כלי אחר לא שולח מייל או הודעה למי שמחוץ לפלטפורמה.
- אף כלי לא מצביע, חותם, מאשר חלוקה או מכירה, מקבל הצעות או מעביר כסף. החתימה היא ההסכמה של האדם, ונשארת באתר בכוונה.
- הסוכן פועל רק איפה שהמשתמש יכול לפעול בעצמו באתר, ושואל אותו לפני קריאה שאחרים יראו.

---

## 5. הכלים · Tools (110)

60 קריאה, 35 כתיבה, 15 כתיבה רגישה · 60 read, 35 write, 15 sensitive write.

מגישים את כל הכלים שחבר רגיל רואה ב-`/api/mcp`, בלי דלת נפרדת: אצל Meta אין מגבלת כמות, וכל כלי מאושר בנפרד (Connector Guidelines §6.2).
All the tools a regular member gets at `/api/mcp`, with no separate door: Meta sets no tool limit and approves tools one by one (Connector Guidelines §6.2).

"Sensitive write" = נשלח או נראה לאחרים בשם המשתמש, או יכול למחוק או לדרוס. Muse שואל לפני כל שימוש.
"Sensitive write" = goes out or is visible to others under the user's name, or can remove or overwrite something. Muse asks before every use.

| Tool | Title | Class | Effect |
| ---- | ----- | ----- | ------ |
| `findUserProjectsTool` | Find my rikmas | Read |  |
| `getProjectDetailsTool` | Get rikma details | Read |  |
| `listProjectResourcesTool` | List rikma resources | Read |  |
| `getProjectStatsTool` | Get rikma stats | Read |  |
| `getProjectMembersTool` | List rikma members | Read |  |
| `getMemberMissionsTool` | List a member's missions | Read |  |
| `getMissionDetailsTool` | Get mission details | Read |  |
| `listUserMissionsTool` | List my missions | Read |  |
| `findMissionTool` | Find one of my missions | Read |  |
| `whereAmIWorkingTool` | Find my rikma and missions for a repository | Read |  |
| `getActiveTimersTool` | Get running timers | Read |  |
| `getMissionStatsTool` | Get mission stats | Read |  |
| `searchCatalogTool` | Search the catalog | Read |  |
| `searchRikmasTool` | Search rikmas | Read |  |
| `listMyMatchesTool` | List my matches | Read |  |
| `getDiscoveryPrefsTool` | What I'm looking for | Read |  |
| `submitOpportunityTool` | Hand in found opportunities | Write | own records |
| `listMyOpportunitiesTool` | List my opportunities | Read |  |
| `listPeopleForMeTool` | People who fit me | Read |  |
| `preparePartnerInviteTool` | Prepare an invitation to a member | Read |  |
| `getMyStakeTool` | Get my share in a rikma | Read |  |
| `listMyApplicationsTool` | List my applications | Read |  |
| `getDecisionTool` | Get a decision | Read |  |
| `getRikmaLedgerTool` | Get rikma sales and splits | Read |  |
| `findPartnersTool` | Find partners by skill | Read |  |
| `searchContentTool` | Search my rikmas | Read |  |
| `listMyWishesTool` | List my wishes | Read |  |
| `getWishDetailsTool` | Get wish details | Read |  |
| `listMyWishOffersTool` | List offers on my wishes | Read |  |
| `getMyUpdatesTool` | What's waiting for me | Read |  |
| `previewWishTool` ¹ | Preview a wish breakdown | Read |  |
| `draftWishTool` ¹ | Save a draft wish | Write | own records |
| `proposeRikmaBlueprintTool` ¹ | Draft a rikma from a blueprint | Write | saves a draft or a link |
| `getAssistantTool` ¹ | Get a draft list | Read |  |
| `setAssistantItemsTool` ¹ | Edit a draft list | Write | saves a draft or a link |
| `undoAssistantTool` ¹ | Undo a draft list change | Write | saves a draft or a link |
| `shareRikmaPreviewTool` ¹ | Share a rikma preview link | Write | saves a draft or a link |
| `prepareForSomeoneElseTool` ¹ | Prepare a rikma for someone else | Write | saves a draft or a link |
| `startAssistantTool` ¹ | Start a profile or wish list | Write | own records |
| `reviseAssistantTool` ¹ | Revise a list from free text | Write | own records |
| `applyAssistantTool` ¹ | Save a list | Sensitive write | own records |
| `dismissOfferTool` ¹ | Stop suggesting a mission | Write | own records |
| `listMyConversationsTool` | List my conversations | Read |  |
| `readConversationTool` | Read a conversation | Read |  |
| `postConversationMessageTool` | Post to a conversation | Sensitive write | visible to others |
| `openRikmaConversationTool` | Open the rikma conversation | Sensitive write | visible to others |
| `openMissionConversationTool` | Open a mission's conversation | Sensitive write | visible to others |
| `listMyTasksTool` | List my tasks | Read |  |
| `getTaskContextTool` | Get a task with its context | Read |  |
| `getRikmaContextTool` | Get a rikma's working context | Read |  |
| `getPlaybookTool` | Read a rikma playbook | Read |  |
| `proposePlaybookUpdateTool` | Propose a playbook change | Write | waits for people |
| `claimTaskTool` | Take a task | Write | own records |
| `reportTaskTool` | Report on a task | Write | waits for people |
| `getConsensusDiscussionTool` | Read a consensus discussion | Read |  |
| `listMyConsensusDiscussionsTool` | List my consensus discussions | Read |  |
| `createConsensusDiscussionTool` | Open a consensus discussion | Sensitive write | visible to others |
| `addConsensusOpinionTool` | Add my opinion to a discussion | Sensitive write | visible to others |
| `addConsensusIssueTool` | Add an issue to decide | Sensitive write | visible to others |
| `getSitePagesTool` | List site pages | Read |  |
| `listRikmaProcessesTool` | List rikma processes | Read |  |
| `navigateToPageTool` | Link to a site page | Read |  |
| `createProjectTool` | Prepare a new rikma | Read |  |
| `prepareMissionTool` | Prepare a mission | Read |  |
| `prepareResourceTool` | Prepare a resource | Read |  |
| `planProjectWorkTool` | Plan rikma work from an idea | Write | saves a draft or a link |
| `createPlanBoardTool` | Save a planning board | Write | saves a draft or a link |
| `scanProjectDirectionsTool` | Scan rikma directions | Write | saves a draft or a link |
| `timerActionTool` | Start or stop a mission timer | Write | own records |
| `proposeProjectLinkTool` | Propose a rikma link | Write | waits for people |
| `startProcessTool` | Start a process | Sensitive write | visible to others |
| `attachToProcessTool` | Attach to a process | Sensitive write | visible to others |
| `createTaskTool` | Propose a task | Write | waits for people |
| `applyToMissionTool` ¹ | Apply to an open mission | Write | waits for people |
| `withdrawCandidacyTool` ¹ | Withdraw my candidacy | Write | own records |
| `listRikmaProductsTool` | List rikma products | Read |  |
| `getRikmaProductTool` | Get rikma product | Read |  |
| `getShopInventoryTool` | Get shop inventory | Read |  |
| `listRikmaProductOptionsTool` | List product options | Read |  |
| `listRikmaProductVariantsTool` | List product variants | Read |  |
| `listRikmaOrdersTool` | List rikma orders | Read |  |
| `getRikmaOrderTool` | Get rikma order | Read |  |
| `listRikmaLeadsTool` | List rikma leads | Read |  |
| `getLeadTool` | Get a lead | Read |  |
| `logLeadActivityTool` | Log a lead conversation | Write | shared rikma records, at once |
| `getShippingConfigTool` | Get shipping setup | Read |  |
| `quoteShippingTool` | Quote shipping | Read |  |
| `createRikmaProductTool` | Create a rikma product | Write | with a rikma id: shared rikma records, at once; without one: only a link to a draft the member publishes on the site |
| `updateRikmaProductTool` | Update rikma product | Write | shared rikma records, at once |
| `archiveRikmaProductTool` | Archive a rikma product | Sensitive write | own records |
| `setShopStockTool` | Set shop stock | Write | shared rikma records, at once |
| `updateRikmaOrderStatusTool` | Update order status | Sensitive write | shared rikma records, at once; emails the buyer, or cancels the order |
| `proposeProductEditTool` | Propose a product edit | Write | waits for people |
| `proposeProductEditsBatchTool` | Propose product edits (batch) | Write | waits for people |
| `setProductImagesTool` | Set product pictures | Write | shared rikma records, at once |
| `upsertProductOptionsTool` | Create or extend product options | Write | shared rikma records, at once |
| `upsertProductVariantsTool` | Create or update product variants | Write | shared rikma records, at once |
| `listRikmaCategoriesTool` | List product categories | Read |  |
| `setProductCategoriesTool` | Set product categories | Write | shared rikma records, at once |
| `createRikmaProductsBatchTool` | Create products (batch) | Write | shared rikma records, at once |
| `createUploadSessionTool` | Create a picture upload link | Write | own records |
| `getUploadSessionTool` | Read an upload link | Read |  |
| `uploadMediaFromUrlTool` | Upload a picture from a URL | Write | own records |
| `listRikmaProspectsTool` ¹ | Find customers: the list | Read |  |
| `getRikmaProspectTool` ¹ | Find customers: read a business | Read |  |
| `addRikmaProspectsTool` ¹ | Find customers: add businesses | Write | shared rikma records, at once |
| `updateRikmaProspectTool` ¹ | Find customers: correct details | Sensitive write | shared rikma records, at once |
| `submitProspectResearchTool` ¹ | Find customers: hand in research | Sensitive write | shared rikma records, at once |
| `submitProspectMessageTool` ¹ | Find customers: draft or approve a message | Sensitive write | shared rikma records, at once |
| `logProspectActivityTool` ¹ | Find customers: log contact or response | Sensitive write | shared rikma records, at once |

¹ מופיע רק כשהדגל שלו דולק בשרת · listed only while its server flag is on.

**לא בהגשה · Not submitted:** כלי Growth (צוות הפלטפורמה בלבד) ו-`createMissionTool` (דורש `mcp:write`, שחיבור OAuth לא מקבל). Growth tools (platform team only) and `createMissionTool` (needs `mcp:write`, which an OAuth connection never gets).

הטבלה נוצרה מ-`src/lib/server/mcp/toolManifest.ts` ב-2026-12-17. The table was generated from the manifest.

---

## 6. דוגמאות לבקשות · Example prompts

**English:**

1. "What's waiting for me on 1lev1 today?"
2. "Start my timer on the landing-page mission and stop it when I say so."
3. "Which open missions match my skills? Read me the hours and rate of the best one."
4. "Take the 'fix the signup email' task in my rikma and tell me what it involves."
5. "Draft a message for the rikma conversation saying the design is ready for review, and show it to me before posting."
6. "Open a consensus discussion about how we split the event income, with my opinion as the first one."

**עברית:**

1. "מה מחכה לי היום ב-1💗1?"
2. "תפעיל לי טיימר על משימת דף הנחיתה ותעצור כשאגיד."
3. "אילו משימות פתוחות מתאימות לי? תקריא לי שעות ותעריף של הכי מתאימה."
4. "תיקח את המטלה 'לתקן את מייל ההרשמה' ברקמה שלי ותגיד לי מה היא כוללת."
5. "תכין הודעה לשיחת הרקמה שהעיצוב מוכן לבדיקה, ותראה לי לפני שאתה מפרסם."
6. "תפתח דיון קונצנזוס על איך מחלקים את ההכנסה מהאירוע, עם הדעה שלי כראשונה."

---

## 7. מה עוד לא נבדק · Not yet verified

- זרימת OAuth מלאה מול Muse עם `meta-muse` ו-`scope=mcp:read`.
- `/api/mcp` מול Muse עם כל הכלים.
- שהלקוח `meta-muse` מבקש `scope` נכון (`mcp` או `mcp:read`). בלי scope מקבלים `mcp` כמו היום.
