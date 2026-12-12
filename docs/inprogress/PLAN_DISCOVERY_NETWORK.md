# PLAN — 1💗1 כשכבת ניהול שיתופי פעולה: גילוי אקטיבי ופסיבי, ומסך בית של מנהל אישי

> **סדר הבנייה של הדפים הפנימיים נקבע עכשיו ב-[PLAN_INNER_PAGES](./PLAN_INNER_PAGES.md)** (2026-12-11). המסמך הזה נשאר המקור לפרטים.

נוצר: 2026-12-09 · סטטוס: **שלב 1, PR א׳ בנוי ולא נפרס (2026-12-09). השאר תכנון** · מקור: בריף מחקר
("Active and Passive Collaboration Discovery Network") והכוונה של בעל המוצר.

> **שם הקובץ:** הבריף הציע `docs/future/discovery-network-architecture.md`. לפי
> הכלל ב-`CLAUDE.md`, תכנית חדשה מתחילה ב-`docs/tbd/`, ולכן הקובץ הוא
> `docs/inprogress/PLAN_DISCOVERY_NETWORK.md`.

מסמכים שהתכנית **נשענת** עליהם ולא מחליפה אותם:
[`PLAN_MATCH_SUGGESTIONS`](../done/PLAN_MATCH_SUGGESTIONS.md) ·
[`PLAN_CONCIERGE_EXTERNAL_SOURCES`](./PLAN_CONCIERGE_EXTERNAL_SOURCES.md) ·
[`PLAN_GROWTH_AGENT`](./PLAN_GROWTH_AGENT.md) ·
[`PLAN_MCP_PARTNER_INTEGRATION`](./PLAN_MCP_PARTNER_INTEGRATION.md) ·
[`PLAN_MCP_OAUTH`](../done/PLAN_MCP_OAUTH.md) ·
[`PLAN_MCP_GATEWAY`](../tbd/PLAN_MCP_GATEWAY.md) ·
[`PLAN_AI_SIGNUP_CONCIERGE`](./PLAN_AI_SIGNUP_CONCIERGE.md) ·
[`PLAN_SMART_NOTICES`](./PLAN_SMART_NOTICES.md) ·
[`PLAN_DAILY_DIGEST`](./PLAN_DAILY_DIGEST.md) ·
[`PLAN_AI_ERA`](./PLAN_AI_ERA.md) ·
[`PLAN_AGENT_WORK`](../tbd/PLAN_AGENT_WORK.md) ·
[`PLAN_N8N_INTEGRATION`](./PLAN_N8N_INTEGRATION.md) ·
[`PLAN_NEGOTIATION_EVERYWHERE`](../tbd/PLAN_NEGOTIATION_EVERYWHERE.md)

---

## 0. התזה, בשורה אחת

> **אנשים כבר מוצפים במרקטפלייסים. 1💗1 לא מנסה להיות עוד אחד מהם. הוא המקום
> שבו שיתופי הפעולה של אדם מנוהלים, מכומתים ומסוכמים, לא משנה מאיפה הם הגיעו.**

מכאן נגזרים שלושה דברים שמכוונים את כל התכנית:

1. **הגילוי הוא הצינור שמזין, הניהול הוא המוצר.** גילוי אקטיבי ופסיבי שווים משהו
   רק אם מה שהם מוצאים נכנס למנגנון שאין לאף מרקטפלייס: הסכמה בלי וטו, שעון של
   שתיקה, תרומה שהופכת לבעלות (`memberShares`), חלוקות רווח, ומשא ומתן.
2. **הממשק הוא מנהל אישי, לא קטלוג.** המשתמש לא "גולש". מסך הבית אומר לו
   במשפטים מה מחכה לו, מה הוא מחזיק, מה נמצא בשבילו ולמה, ושואל מה הוא רוצה
   לעשות. לכן **השלב הראשון בביצוע הוא מסך הבית (`/hub`)** (§9, שלב 1), לפני כל
   מודל נתונים חדש.
3. **לא בונים אינטגרציות ל-N מרקטפלייסים.** בונים **דלת אחת** שכל מקור (המשתמש
   עצמו, פיד, סוכן, MCP, n8n) יכול להיכנס בה, וממירים הכול לייצוג אחד (§5).

---

## חלק 1 — מצב קיים (אודיט קוד)

סימון: ✅ = מאומת בקוד. ⚠️ = קיים חלקית, או מאחורי דגל. ❌ = לא קיים.
כל שורה נבדקה מול הקובץ שמופיע בה ב-2026-12-09.

### 1.1 זהות, פרופיל ופרטיות

| יכולת | מצב | איפה |
|---|---|---|
| אימות: cookie HttpOnly + JWT של Strapi, פרוקסי יחיד ל-auth | ✅ | `src/routes/api/auth/[...path]/+server.js`, `src/routes/(reg)/+layout.server.js` (guard) |
| OAuth 2.1 Authorization Server (PKCE, רישום דינמי) שמנפיק api-key כ-access token | ✅ (בפרודקשן, תלוי ב-`MCP_OAUTH_ENABLED`) | `src/routes/oauth/{authorize,register,token}`, `src/lib/server/oauth/*`, `docs/done/PLAN_MCP_OAUTH.md` |
| SSO חיצוני (Google וכו׳) לכניסה | ❌ | אין provider חיצוני ב-auth proxy. GitHub מקושר רק כזהות (`githubId`, `githubLogin`) |
| api-keys עם scopes, `project`, `quotaPerDay`, `revoked`, `expiresAt`, `callback_url`, `webhook_events` | ✅ | `ApiKey` ב-`STRAPI_SCHEMA_REFERENCE.md`, `src/lib/server/apiKeys.ts`, מסך `/me/settings/mcp` |
| פרופיל: skills, tafkidims (roles), work_ways, vallues, location, radius, `availability_pref`, `pricing_pref`, `cv_extraction`, `bio` | ✅ | `UsersPermissionsUser` |
| הסכמה להיות נמצא על ידי סוכנים, `findableByAgents` | ✅ | `src/mastra/tools/partnerTools.ts` (שתי רמות: סופרים את כולם, שם רק עם opt-in) |
| `noMail`, `hidePresence`, `autoTranslate`, העדפות התראה (`NoticePref`) | ✅ | User, `src/lib/server/notices/prefs.ts` |
| הסכמות גרנולריות לגילוי (אקטיבי/פסיבי, ערוצים, תקרות) | ❌ | אין. `findableByAgents` הוא המתג היחיד |
| רישום הסכמות כאירועים | ⚠️ | `ConsentEvent` (`action/actor/subject/payload/stateRoot`) קיים, משמש את שכבת ה-P2P, לא הסכמות פרטיות |
| פרופיל ספק ציבורי | ✅ | `ProviderProfile` (`display_name`, `bio_raw`, location, `radius_km`, `pinecone_id`), `/me/offerings` |

### 1.2 שיתוף פעולה: הנכס הייחודי

| יכולת | מצב | איפה |
|---|---|---|
| רקמה (`Project`), חברות, `restime`, `dormancyDays`, `stipendPolicy` | ✅ | `Project` |
| משימה פתוחה → מועמדות → משימה בתהליך → שעות → אישור → בעלות | ✅ | `OpenMission`, `Ask`/`Askm`, `Mesimabetahalich`, `Finiapruval`, `FinnishedMission` |
| משאבים, מוצרים, מכירות, חלוקות (`Sale`, `Haluka`, `Tosplit`) | ✅ | `src/lib/revenue/*` |
| חישוב אחוזי בעלות, מקור אמת יחיד | ✅ | `src/lib/revenue/memberShares.ts` (גם `getMyStakeTool` משתמש בו) |
| החלטות, סבבים, שעון שתיקה (`Decision`, `votes`/`vots`, `timegrama`) | ✅ | ראו "Consent & decisions" ב-`CLAUDE.md` |
| משא ומתן, גרסה נגדית, "אין לא מוחלט" | ✅ | `Nego*`, `Negotiation`, `src/lib/nego/outsiderNo`, `npm run check:no-veto` |
| מטלות ולוח (`Act`, `ProjectPlanBoard`) | ✅ | `src/lib/acts/actStatus.ts`, `createTask` |
| שיחה לכל אובייקט (`Forum`) | ✅ | `forumTools.ts` |
| קונסיירז' (משאלה → פירוק → הצעות → עסקה עם הסכמת הלקוחה) | ✅ | `Ratson`, `RatsonProposal`, `RatsonMatchJob`, `Deal`, `/concierge` |
| מאגד ביקוש ומפה (`/demand`) | ✅ | `Maagad*`, `src/lib/server/map/normalizeMapItems.ts` |

**מסקנה:** כל מה ש"אחרי ההתאמה" כבר קיים, וקיים טוב. זה מה ששום מרקטפלייס לא
נותן, וזה מה שהתכנית צריכה לשים במרכז.

### 1.3 גילוי והתאמה

| יכולת | מצב | איפה |
|---|---|---|
| מנוע התאמה מבוסס אירועים: משימה/משאב חדש ← משתמשים, פרופיל מעודכן ← משימות | ✅ | `src/lib/server/matching/engine.ts` (`matchOpenMissionToUsers`, `matchOpenMashaabimToUsers`, `matchUserToOpenEntities`) |
| ניקוד מובנה וטהור (skills/roles/work-ways/תאריכים, "כישור מוחזק תמיד מתאים") | ✅ | `src/lib/matching/scoring.ts` (`computeMissionMatchScore`, `computeDateFit`, `computeUnheld`) |
| גאוגרפיה (haversine, רדיוס, לא-ממוקם = גלובלי) | ✅ | `matching/geo.ts`, `nearbyRikmas.ts` |
| אחסון התאמות + "למה" (`matchedOn`) + סטטוס (`new/notified/seen/applied/dismissed`) | ✅ | `MatchSuggestion`, qid `209levMatchSuggestions` |
| מדיניות מייל (3 ליום, חלון 8–21) | ✅ | `matching/emailPolicy.ts` |
| הזמנת שותף ישירה ל-open entity | ✅ | `invitePartnerToOpenEntities`, `sendPartnerInvitationEmail` |
| embeddings ו-vector search | ⚠️ | `src/lib/embed/{pinecone,matcher,gemini-embeddings}.ts`. משמש **לאוצר המילים** (skills/roles, ספים 0.88/0.72) ולהעשרת משאלות (`enrichWish`), **לא** להתאמת אנשים↔צרכים |
| התאמת אדם↔אדם (משלימים) | ⚠️ | `findPartnersTool` לפי skill/role בלבד, ללא ניקוד |
| התאמה מול פריטים חיצוניים | ❌ | אין ישות לפריט חיצוני |
| למידה מפידבק (dismiss/applied → משקלות) | ❌ | הסטטוסים נאספים, אף אחד לא קורא אותם לכיול |

### 1.4 AI וסוכנים

| יכולת | מצב | איפה |
|---|---|---|
| Mastra: סוכנים (intent, navigation, reg-bot, nonreg-bot, updates, task...) | ✅ | `src/mastra/agents/*` |
| בוט צף בכל עמוד + `/chat` | ✅ | `src/lib/components/bot/Bot.svelte` (נטען ב-`src/routes/+layout.svelte`), `src/routes/api/chat/+server.ts` |
| זיכרון שיחה | ✅ | `PLAN_CHAT_MEMORY` (done) |
| prompt-guard והגנה על תוצאות כלים | ✅ | `src/lib/server/ai/promptGuard`, `mastra/lib/toolResultGuard` |
| "מה מחכה לי" כמשפטים מוכנים בשפת המשתמש | ✅ | `src/lib/server/notices/updates.ts` (`loadMyUpdates`), `getMyUpdatesTool` |
| בריף יומי (payload זהה ב-hub ובמייל) | ⚠️ | `src/lib/digest/compose.ts`, `src/lib/server/digest/collect.ts`. מוצג ב-hub, השליחה עוד לא. `DigestLang` הוא `he/en/ar` בלבד |
| עוזר מתמשך (`AssistantSession`: profile/rikma/wish, `startedVia: agent/site`, לינק שיתוף עם תפוגה) | ✅ | `src/lib/server/assistant/*`, `/assistant/receive/[token]` |
| "הכנה" בלי כתיבה (prepare tier: URL ממולא / טיוטה) | ✅ | `prepareMissionTool`, `prepareResourceTool`, `prepareForSomeoneElseTool` |
| סוכן צמיחה: מחקר עסקים, טיוטות פנייה, **המפעיל שולח בעצמו** | ✅ | `src/lib/server/growth/*`, `growthTools.ts`, `GrowthProspect` (`sources`, `fieldSources`, `dedupeKeys`, `outreach`) |
| חיפוש ברשת עם grounding להשלמת פערים בקונסיירז' | ⚠️ (מאחורי `CONCIERGE_EXTERNAL=on`) | `src/lib/server/concierge/{externalOffers,coverage}.ts`, `searchProviders/gemini.ts` |

### 1.5 קישוריות חיצונית

| יכולת | מצב | איפה |
|---|---|---|
| **1lev1 כשרת MCP**: 103 כלים במניפסט, 6 דרגות "רדיוס פגיעה" (`read` → `sharedWrite`), guard פר-רקמה, rate limit, audit | ✅ | `src/lib/server/mcp/toolManifest.ts`, `guard.ts`, `rateLimit.ts`, `audit.ts`, `src/routes/api/mcp/` |
| שער לאתרים אחים (`/api/mcp/tower`) | ⚠️ | `PLAN_MCP_GATEWAY` |
| WebMCP (כלים בדפדפן) | ⚠️ מאחורי `WEBMCP` | `src/routes/api/webmcp`, `PLAN_WEBMCP` |
| REST ציבורי | ✅ | `src/routes/api/v1/{tasks,r,rikma,sales,places,...}` |
| webhooks יוצאים (משימות, הזמנות) | ✅ | `src/lib/server/webhooks/{targets,orderEvents,dispatch}.ts` |
| n8n | ⚠️ | `PLAN_N8N_INTEGRATION` (N0 חלקי) |
| **1lev1 כלקוח MCP** (צורך שרתי MCP חיצוניים) | ❌ | `@mastra/mcp` כבר ב-`package.json`, אבל אין שימוש ב-`MCPClient` בקוד |
| ingestion נכנס (פיד, מייל נכנס, webhook נכנס כללי) | ❌ | יש רק `POST /api/v1/tasks` (מטלה לרקמה), לא הזדמנות |
| ערוצי יציאה: מייל, טלגרם, push, socket | ✅ | `src/lib/server/notifications/*` |
| מתזמן | ✅ | `src/routes/api/cron/*` (10 משימות קיימות) |

### 1.6 מסך הבית היום, ולמה הוא מרגיש כמו מרקטפלייס

- `/` (`src/routes/+page.svelte` → `src/lib/components/main/fpage.svelte`, 2,827 שורות)
  הוא דף השיווק, **גם למשתמש מחובר**. אין הפניה ל-`/hub`.
- אחרי login, ברירת המחדל היא `/onboard` (`DEFAULT_REDIRECT` ב-`src/lib/auth/redirectTarget.js`),
  ולקוחת קונסיירז' נשלחת לרשימת המשאלות שלה (`signInHome`).
- `/hub` (`src/routes/(reg)/hub/+page.svelte`) הוא הבית של המחובר בפועל (ניווט
  `AppHeader`, `mobileFooter`). הוא מציג, בסדר הזה: `UrgentVotePill`, `KpiBar`
  (חמישה מונים), `HubNotices` (משפטים), `DailyBrief`, `CustomPurchaseCta`,
  `DemandMapTeaser` (מונים של כל הביקוש באתר), ושורת קיצורים (לב/מוח/אני/בקשות).
- משתמש חדש מקבל את `FirstSteps`: שלושה כרטיסים (onboard, ‏`/chat`, ‏`/concierge`).
  **חוב i18n:** יש בו מילון `{ he, en }` מוטבע, מה ש-`CLAUDE.md` מגדיר כרגרסיה.

**האבחנה:** כל החלקים של "מנהל אישי" כבר מחושבים בשרת: משפטים (`loadMyUpdates`),
בריף (`composeDigest`), התאמות עם "למה" (`209`), אחוזים (`memberShares`) ובוט עם
כלים. אבל המסך מסדר אותם כמו לוח מחוונים של שוק: מונים, טיזר למפה, CTA לרכישה,
קיצורים לארבעה מסכים. העוזר עצמו (Lev) הוא בועה צפה בפינה, ולא הדבר הראשון שרואים.

### 1.7 סיכום: מה ממחזרים, מה חסר

| ממחזרים כמו שהוא | מרחיבים | בונים חדש |
|---|---|---|
| Action System, authz סטטי + entity rules | `MatchSuggestion` (‏kind חדש: opportunity / person) | ישות `Opportunity` (פריט חיצוני או מיובא, עם provenance) |
| Decision / Nego / timegrama / Forum | `AssistantSession` (‏kind: `proposal`) | העדפות גילוי והסכמות (`DiscoveryPref`) |
| `memberShares`, revenue | `scoring.ts` (ממדי תגמול, זמינות) | דלת קליטה אחת (`ingestOpportunity`) + מתאמים (adapters) |
| `loadMyUpdates`, `composeDigest`, notices | `findPartnersTool` → ניקוד משלימות | לקוח MCP (שלב 5) |
| שרת MCP + OAuth + api-keys + audit | `GrowthProspect` כתבנית ל-provenance | רישום הסכמות פרטיות (שימוש ב-`ConsentEvent`) |
| Pinecone + Gemini embeddings | namespace חדש ל-opportunities | |
| cron, notifications, webhooks | | |

---

## חלק 2 — ארכיטקטורה מוצעת

### 2.1 התרשים

```
                         ┌───────────────────────────────────────────────┐
                         │  מסך הבית = המנהל האישי (/hub)                  │
                         │  בריף ← ממתין לך ← מה שלך (מכומת) ← נמצא לך    │
                         │  + שדה אחד: "ספרי ל-Lev מה את צריכה / מה הבאת"  │
                         └──────────────▲───────────────────┬────────────┘
                                        │ קריאה              │ כוונה
     ┌──────────────── גילוי פסיבי ──────┼──────┐    ┌──────── גילוי אקטיבי ───────────┐
     │                                  │      │    │                                  │
 [המשתמש מדביק לינק/טקסט]  [פיד RSS/JSON]  │      │    │  DiscoveryPref (מה אני מחפש/מציע) │
 [מייל מועבר]  [n8n/webhook]  [סוכן MCP]   │      │    │            │                     │
     │            │             │         │      │    │            ▼                     │
     ▼            ▼             ▼         │      │    │   חיפוש פנימי + (אופציונלי)        │
 ┌────────────────────────────────────┐   │      │    │   חיפוש רשת/MCP חיצוני             │
 │ ingestOpportunity (action אחד)     │   │      │    └────────────┬─────────────────────┘
 │  normalize (LLM זול, פעם אחת)       │   │      │                 │
 │  dedupe (contentHash, sourceRef)   │   │      │                 ▼
 │  provenance + trust                │   │      │   ┌────────────────────────────────┐
 └───────────────┬────────────────────┘   │      │   │  מנוע התאמה אחד                  │
                 ▼                        │      └──▶│  1. סינון מובנה (Strapi filters) │
        ┌─────────────────┐               │          │  2. ניקוד חוקים (scoring.ts)     │
        │  Opportunity    │──────────────────────────▶│  3. embeddings (Pinecone) כ-recall│
        └─────────────────┘               │          │  4. LLM רק על top-k, רק לנימוק   │
                                          │          └───────────────┬────────────────┘
                                          │                          ▼
                                          │              MatchSuggestion (+why)
                                          │                          │
                                          │        המשתמש: "הכן הצעה"  ▼
                                          │          ┌──────────────────────────────┐
                                          │          │ טיוטת הצעה = AssistantSession │
                                          │          │ (kind: proposal) — עריכה,     │
                                          │          │ חתימה של המשתמש               │
                                          │          └───────────────┬──────────────┘
                                          │                          ▼ רק אחרי חתימה
                                          │    ערוץ מורשה: משתמש פנימי ← Ask/Decision/Nego
                                          │                 חיצוני ← לינק receive/מייל אחד
                                          │                 מקור ← "השב במקור" (המשתמש שולח)
                                          │                          ▼
                                          └──── רקמה: Decision, Nego, timegrama, hours → shares
                                                (המנגנון הקיים, בלי שינוי)

 ── שכבת סוכנים ──────────────────────────────────────────────────────────────
  שרת MCP קיים (/api/mcp, OAuth, tiers)  +  כלים חדשים: submitOpportunity,
  listMyOpportunities, prepareProposal  ·  לקוח MCP (שלב 5): שרתים שהמשתמש חיבר
```

### 2.2 עקרונות שהארכיטקטורה שומרת

1. **דלת אחת, הרבה מתאמים דקים.** כל מקור הוא adapter שמחזיר `RawOpportunity`.
   כל השאר (נרמול, dedupe, התאמה, הצגה) משותף. מתאם שנשבר לא שובר כלום אחר.
2. **AI מכין, אדם חותם.** אותן דרגות של `toolManifest.ts`: גילוי והתאמה הם `read`,
   טיוטה היא `prepare`, שליחה היא `communicate` ודורשת לחיצה של המשתמש. הסכם
   הוא `sharedWrite` ועובר את `Decision` הרגיל.
3. **ארבעה מצבים שאסור לבלבל בממשק:** המלצה פנימית (רק המשתמש רואה) · טיוטת הצעה
   (נערכת, לא נשלחה) · פנייה מאושרת (נשלחה בשם המשתמש, לא מחייבת) · הסכם (Decision
   בשל). לכל אחד צבע ותווית קבועים.
4. **פריט חיצוני אינו אדם.** מאחורי `Opportunity` חיצוני אין משתמש, ולכן אין לו
   "הסכמה להיות מותאם". לכן אסור לפנות אליו בשם הפלטפורמה. רק המשתמש פונה, בערוץ
   של המקור.
5. **לא מחליפים את Strapi.** הכול ב-Strapi + SvelteKit + Pinecone הקיימים. אין
   microservice חדש עד שלב 6, ואולי גם לא אז.

---

## חלק 3 — מודל נתונים

### 3.1 החלטה: ישות נפרדת לפריט חיצוני, לא `open-mission`

**שאלה אסטרטגית 2.** שתי אפשרויות:

| | לייבא ל-`open-mission` / `ratson` הקיימים | ישות `opportunity` נפרדת |
|---|---|---|
| התאמה | מקבלים את המנוע בחינם | צריך להרחיב את המנוע (קטן: `scoring.ts` טהור) |
| נכונות | משימה פתוחה היא **של רקמה**, עם שעון, מועמדות והון. לפריט מ-LinkedIn אין אף אחד מאלה | נכון סמנטית |
| זיהום | מסננים בכל האתר (`/demand`, לב, sitemap, תרגום, backfill) יציגו פריטים שאינם שלנו | מבודד |
| מחיקה ושמירת נתונים | מעורבב עם נתוני ליבה | מדיניות retention נפרדת |

**ההמלצה: ישות נפרדת**, עם **המרה מפורשת**: כשמשתמש מחליט לפעול על הזדמנות היא
הופכת לאובייקט אמיתי (משאלה בקונסיירז', משימה פתוחה ברקמה שלו, או רקמה חדשה דרך
`AssistantSession` kind `rikma`), וה-`opportunity` שומר `convertedTo`.

### 3.2 ישויות חדשות (Strapi, ריפו `1.0b`)

#### `opportunity`
| שדה | סוג | הערה |
|---|---|---|
| `kind` | enum `need \| offer \| project \| person` | צורך (מחפשים מישהו), הצעה (מישהו מציע), פרויקט, או פרופיל |
| `title`, `summary` | string / text | `summary` מנורמל. **לא** העתקת הטקסט המלא (ר׳ §3.2 ב-`PLAN_CONCIERGE_EXTERNAL_SOURCES`, זכויות יוצרים) |
| `skills`, `tafkidims`, `work_ways` | relations | אותו אוצר מילים, ממופה דרך `src/lib/embed/matcher.ts` |
| `location` | `ComponentNewLocation` | אותו רכיב כמו ב-open-mission |
| `compensation` | enum `cash \| equity \| mixed \| barter \| volunteer \| unknown` | ממד שהמנוע היום לא יודע |
| `budgetMin`, `budgetMax`, `currency` | number/string | אופציונלי |
| `availability` | JSON | חלון, היקף שעות |
| `expiresAt` | datetime | ברירת מחדל 30 יום, ואז מתויק |
| `source` | enum `paste \| email \| feed \| webhook \| mcp \| agent \| search` | |
| `sourceName`, `sourceRef`, `sourceUrl` | string | מזהה מקורי (לייבוא חוזר ו-dedupe) |
| `retrievedAt`, `syncStatus` | datetime / enum `fresh \| stale \| gone` | |
| `contentHash` | string | `hashSource(normalizeForHash(...))` מ-`src/lib/translation`. אותו רעיון של cache מבוסס תוכן |
| `trust` | enum `self \| verified_source \| unverified` | `self` = המשתמש הביא בעצמו |
| `contactPolicy` | enum `via_source_only \| direct_ok \| none` | ברירת מחדל `via_source_only` |
| `visibility` | enum `private \| rikma \| public` | ברירת מחדל `private` למי שייבא |
| `importedBy` | relation user | הבעלים, ומי שרשאי למחוק |
| `project` | relation project | אם יובא לרקמה |
| `status` | enum `new \| saved \| acting \| converted \| archived` | |
| `convertedTo` | JSON `{ type, id }` | ratson / open-mission / project / assistant-session |
| `pinecone_id` | string | אותו דפוס כמו ב-`Ratson` וב-`ProviderProfile` |

**כלל null:** כמו `lifecycle`, כל מסנן `archived` צריך לכלול `null` (`or: [{status:{null:true}}, {status:{ne:"archived"}}]`).

#### `discovery-pref` (one-to-one ל-user)
| שדה | סוג | הערה |
|---|---|---|
| `mode` | enum `off \| passive \| active` | **null = off.** אף אחד לא נכנס לגילוי אקטיבי בלי לבחור |
| `seeking`, `offering` | text | "מה אני רוצה לבנות / מה אני מביא", מנורמלים ל-skills דרך `analyze-cv` הקיים |
| `compensationAccept` | JSON (רשימת enum) | |
| `maxPerWeek` | int | תקרה קשיחה על מה שמוצג (ברירת מחדל 5) |
| `allowDrafts` | bool | AI רשאי להכין טיוטות הצעה |
| `allowSendFor` | enum `never \| each_time` | **אין `always`** בשלבים 1–5. ר׳ §7 |
| `externalSearch` | bool | רשאי לחפש ברשת/MCP בשמי (עולה כסף) |
| `channels` | JSON | איפה לקבל: hub / מייל / טלגרם / digest |

הערה: את `findableByAgents` משאירים כמו שהוא ומציגים באותו מסך. הוא כבר אומר
"מותר לסוכנים חיצוניים לראות את השם שלי".

### 3.3 הרחבות לישויות קיימות

| ישות | הרחבה | למה |
|---|---|---|
| `match-suggestion` | `opportunity` (relation), `kind` += `opportunity \| person`, `person` (relation user), `reasonText` (string), `feedback` (enum `good \| not_relevant \| wrong_person \| too_far \| bad_terms`) | אותה טבלה, אותו qid לקריאה, אותו "למה". `feedback` הוא הבסיס ללמידה (§5.3) |
| `assistant-session` | `kind` += `proposal`, `opportunity` (relation), `counterparty` (relation user, אופציונלי), `sentAt`, `sentVia` | הצעה היא טיוטה שהמשתמש עורך וחותם: בדיוק מה ש-`AssistantSession` כבר עושה (revisions, version, `shareExpiresAt`, receive link) |
| `consent-event` | `subjectType: 'discovery' \| 'outreach'` | רישום כל שינוי הסכמה וכל שליחה (audit) על אותה ישות. בלי טבלה חדשה |
| `api-key` | scope חדש `opportunities:write` | סוכן חיצוני יכול להגיש הזדמנויות בלי לקבל כתיבה לרקמות |

### 3.4 גבולות בעלות

- **Opportunity** שייך למי שייבא אותו. רק הוא (וחברי הרקמה, אם `visibility=rikma`)
  רואה אותו. פריט `public` מופיע ב-`/demand` רק אם `trust ≠ unverified`.
- **הצעה** שייכת לשולח עד שנחתמה. אחרי החתימה היא הופכת לאובייקט של הנמען
  (Ask / Decision) לפי הכללים הקיימים.
- **הסכם** הוא תמיד Decision של רקמה. אין "הסכם בין שני משתמשים" מחוץ לרקמה:
  שיתוף פעולה של שניים הוא רקמה של שניים (כבר נתמך, `QA_SOLO_RIKMA`).

---

## חלק 4 — תרחישים מקצה לקצה

### 4.1 גילוי אקטיבי ופנייה מאושרת (פנימי)

1. **נועה** כותבת ב-hub: "אני בונה אפליקציה לגננות, יש לי עיצוב ומוצר, חסר לי מפתח
   מובייל, מוכנה לתת אחוזים." Lev ממלא את `discovery-pref` (`seeking`, `offering`,
   `compensationAccept: [equity, mixed]`) ושואל אם להפעיל `mode: active`. היא מאשרת
   ונרשם `consent-event`.
2. **סינון מובנה:** users עם skill "React Native" או קרוב (הרחבה דרך Pinecone
   `skills` namespace), לא חסומים, `noMail=false`, בגאוגרפיה תואמת. **רק מי שיש לו
   `discovery-pref.mode ≠ off` או `findableByAgents=true`.** מי שלא בחר לא מוצע כאדם.
3. **ניקוד:** `computeMissionMatchScore` מורחב (§5.1) מול ה"משימה הווירטואלית"
   שנגזרה מ-`seeking`. בנוסף, משלימות: מה שהמועמד *מחפש* (`seeking` שלו) מול מה
   שנועה *מציעה*.
4. **נימוק:** LLM רק על top-3, פעם אחת, נשמר ב-`reasonText`.
5. ב-hub, תחת "נמצא בשבילך": **דני**, ‏87%, "מפתח React Native, רוצה להצטרף לסטארט-אפ
   חינוכי תמורת אחוזים, זמין 10 ש׳ בשבוע". כפתורים: `הכן הצעה` · `לא רלוונטי` (משוב,
   לא דחייה של דני, כי דני לא יודע כלום).
6. **הכן הצעה** → `AssistantSession kind=proposal`. הטיוטה כוללת את הבעיה, למה הם
   משלימים, מה כל צד מביא, מבנה מוצע (משימה פתוחה "אפליקציית מובייל" עם שעות ומחיר
   לשעה, כלומר **הון לפי המודל הקיים**), ושלוש מטלות ראשונות. נועה עורכת.
7. **חתימה ושליחה:** נועה לוחצת "שלחי לדני". השרת יוצר את מה ש-1lev1 כבר יודע:
   רקמה (אם אין) + משימה פתוחה + `invitePartnerToOpenEntities` לדני. דני רואה בלב
   שלו הזמנה עם ההצעה המלאה.
8. דני: מאשר · מדבר · מציע גרסה (פחות שעות, יותר אחוז). זה `Nego` הקיים. השעון של
   הרקמה רץ, ושתיקה מאשרת את הגרסה האחרונה על השולחן לפי הכללים הקיימים.
9. מכאן זו רקמה רגילה: טיימר, אישור שעות, אחוזים. ה-hub של שניהם מראה "מה שלך".

**מה חדש כאן:** `discovery-pref`, הרחבת ניקוד למשלימות, `kind=proposal`. כל השאר קיים.

### 4.2 גילוי פסיבי: הזדמנות חיצונית שנכנסת ומותאמת

1. **אבי** רואה בקבוצת פייסבוק: "מחפשים מפתח ל-MVP, תקציב מוגבל, אפשר שותפות."
   הוא מעתיק את הטקסט והלינק ל-hub (או מעביר במייל ל-`in@…`, או שולח מסוכן). זה
   מקור `paste`, ‏`trust: self`.
2. `ingestOpportunity` (action אחד): נרמול ב-LLM זול (אותו דפוס כמו
   `extractWish`/`missionsfromtext`) ל-`kind: need`, skills, `compensation: mixed`,
   ‏`expiresAt` 30 יום. `contentHash` ← dedupe. `visibility: private`.
3. **התאמה דו-כיוונית:**
   - *לאבי:* "זה מתאים לך ב-82%: יש לך Svelte ו-Node, הם מוכנים לאחוזים, ואתה ביקשת
     equity." (בדיוק מה שהוא רצה לדעת.)
   - *לרקמות של אבי:* אם אבי ייבא לרקמה, ייתכן שחבר אחר מתאים יותר. אז זה עולה
     כהמלצה לחבר (`visibility: rikma`).
4. אבי לוחץ **"אני רוצה את זה"** ומקבל שתי אפשרויות:
   - **לענות במקור:** Lev מכין טיוטת תשובה. אבי מעתיק ושולח בעצמו, בפייסבוק. ב-1lev1
     נשמר `status: acting` ותזכורת. זה עוקב אחרי ההזדמנות גם כשהיא לא אצלנו.
   - **להזמין אותם ל-1lev1:** טיוטת הצעה עם לינק `receive` (‏`AssistantSession`,
     כמו `prepareForSomeoneElseTool`). הצד השני פותח, רואה הצעה מסודרת עם מבנה
     בעלות, ונרשם רק אם הוא רוצה. **זה מנוע הצמיחה:** כל הזדמנות חיצונית שהופכת
     לשיתוף פעולה מביאה משתמש חדש, בלי שליחה בשם הפלטפורמה.
5. אם הם מצטרפים: `AssistantSession` → `materialize` → רקמה. ה-`opportunity` מקבל
   `converted` ו-`convertedTo`.

### 4.3 סוכן AI חיצוני מגלה משתמש 1lev1 ומציע שיתוף פעולה

1. **הסוכן של מאיה** (Claude/ChatGPT/n8n, מחובר ל-`/api/mcp` דרך OAuth עם הסכמה של
   מאיה) מחפש עורך וידאו לסדרה.
2. `findPartnersTool` (קיים) מחזיר: "3 עורכי וידאו. 1 בחר להיות גלוי: **עומר**
   (skills, דרכי עבודה, לינק לפרופיל ציבורי)." בלי מייל, טלפון או מיקום. זה כבר
   עובד היום.
3. **חדש:** `prepareProposalTool` (tier `prepare`) יוצר טיוטת `kind=proposal` מ-מאיה
   לעומר ומחזיר לינק. **הסוכן לא שולח.** מאיה פותחת, עורכת וחותמת ב-1lev1.
4. רק אחרי החתימה: עומר מקבל הזמנה בלב. אם גם לעומר יש סוכן מחובר, הוא רואה אותה
   ב-`getMyUpdatesTool` כמשפט ("מאיה מציעה לך…, שתיקה לא מאשרת, ממתין לחתימתך").
   **הסוכן של עומר לא מאשר.** עומר מאשר, מדבר או מציע גרסה.
5. **כשלמאיה אין חשבון:** הסוכן משתמש ב-`prepareSignup`/`agent-sign` הקיים
   (`src/routes/api/assistant/agent-sign`, `PLAN_AI_SIGNUP_CONCIERGE`). היא מקבלת לינק
   אחד שמקים חשבון + רקמה + הצעה. אף פרופיל לא נבנה ידנית (שאלה 4).
6. **הגנות:** rate limit לכל מפתח על `prepareProposal` (למשל 10 ליום), תקרה לכל
   נמען (אדם מקבל לכל היותר 3 הצעות חדשות בשבוע מאנשים שלא עבד איתם, השאר מחכות
   ב-digest), ו-audit ב-`consent-event`.

### 4.4 (בונוס) רקמה קיימת שולחת צורך החוצה

רקמה עם משימה פתוחה שלא נמצא לה אדם תוך X ימים: Lev מציע לחבר הרקמה "לפרסם את
המשימה גם ב-[פיד ציבורי / n8n / לינק לשיתוף]". זה כבר כמעט קיים
(`publishWishNeedToCommunity`, `/api/v1/r/…`, ‏OG images). הכיוון ההפוך של הגילוי
הפסיבי: **1lev1 כמקור** שמרקטפלייסים אחרים צורכים, לא רק כצרכן.

---

## חלק 5 — מנוע ההתאמה

### 5.1 מנוע אחד לשני סוגי הגילוי (שאלה 1: כן)

אקטיבי ופסיבי נבדלים **רק בטריגר ובמה שנכנס**. הניקוד זהה. לכן:

```
candidates  = structuredFilter(target)          // Strapi filters, זול, תמיד
            ∪ vectorRecall(target, k=50)         // Pinecone, רק אם הסינון החזיר מעט
scored      = candidates.map(c => score(target, c))   // scoring.ts, טהור, נבדק
top         = scored.filter(qualifies).sort(compareMatches).slice(0, N)
explained   = top.slice(0, 3).map(llmReason)     // LLM רק כאן, נשמר
```

הרחבות ל-`scoring.ts` (שומרות על הכלל "כישור מוחזק תמיד מתאים, עונשים רק מדרגים"):

| ממד | היום | מוצע |
|---|---|---|
| skills / roles / work-ways | ✅ | ללא שינוי |
| תאריכים | ✅ `computeDateFit` | ללא שינוי |
| מיקום | ✅ `isLocationCompatible` (סינון) | ללא שינוי |
| מודל תגמול | ❌ | `compensationFit`: התאמה ±1, `unknown` ניטרלי. **דירוג בלבד, לא סינון** |
| זמינות (שעות לשבוע) | ❌ | `availabilityFit` מ-`availability_pref` |
| עומס קיים | ❌ | עונש קל לפי מספר משימות בתהליך (מניעת הצפה של אותם אנשים) |
| משלימות הדדית | ❌ | `reciprocity`: מה ש-B מחפש ∩ מה ש-A מציע. זה ההבדל בין "התאמה" ל"שותפות" |
| אמינות מקור | ❌ | `trust` של opportunity כמכפיל |

### 5.2 גישות, ומה כל אחת דורשת

| גישה | תשתית היום | עלות | תפקיד |
|---|---|---|---|
| סינון מובנה | ✅ Strapi GraphQL | ~0 | השער הראשון, תמיד |
| ניקוד חוקים | ✅ `scoring.ts` | ~0 | המיון. שקוף, ניתן להסבר, נבדק ב-PBT |
| embeddings | ✅ Pinecone + Gemini | זול (embedding פעם אחת לפריט) | recall כשאין חפיפה מילולית ("מפתח" ↔ "Full-stack") |
| נימוק ב-LLM | ✅ Mastra / Gemini | יקר יחסית | **רק** top-3, **רק** כשמוצג, נשמר ב-cache |
| למידה מפידבק | ⚠️ סטטוסים נאספים | ~0 | שלב 1: התאמת משקלות ידנית מדוח. ML רק עם הרבה נתונים |

### 5.3 למידה מפידבק, בפשטות

`match-suggestion.feedback` + `status` (`applied`, `dismissed`) → דוח שבועי
(cron קיים) של precision לפי ממד. משקלות ב-`scoring.ts` הם קבועים בקוד. משנים
אותם ב-PR עם הדוח, לא באופן אוטומטי. זה שקוף, ואי אפשר להרעיל את המודל.

---

## חלק 6 — קישוריות: MCP, API, webhooks, פידים

### 6.1 איזה מנגנון למה (MCP הוא לא אוטובוס סנכרון)

| מקרה | המנגנון הנכון | למה לא MCP |
|---|---|---|
| המשתמש מביא הזדמנות שראה | **הדבקה / מייל מועבר / share target במובייל** | אין צורך בחיבור בכלל. אפס תחזוקה. פותר את שאלה 6 |
| מקור עם פיד ציבורי (RSS/Atom/JSON Feed) | **cron + adapter** | פיד הוא pull פשוט. MCP מוסיף רק עלות |
| מערכת שיכולה לדחוף (n8n, Zapier, Make, מערכת ארגונית) | **webhook נכנס** `POST /api/v1/opportunities` עם api-key ו-scope `opportunities:write` | push מבוסס אירועים. MCP הוא request/response לסוכן |
| סוכן AI של משתמש (Claude, ChatGPT, n8n AI Agent) | **שרת MCP** (קיים) + 3 כלים חדשים | זה בדיוק המקרה של MCP: סוכן שצריך כלים וקונטקסט |
| המשתמש רוצה ש-Lev יקרא ממערכת שלו (Notion, Linear, GitHub...) שיש לה שרת MCP | **לקוח MCP** (שלב 5), OAuth של המשתמש מול השרת החיצוני | כאן MCP מתאים: יש כבר שרת, והחלופה היא אינטגרציה ייעודית |
| מרקטפלייס עם API רשמי | **adapter ייעודי, רק אם יש ביקוש מוכח** | API רשמי יציב יותר מ-MCP של צד שלישי |
| scraping של אתרים בלי הסכמה | **לא.** | תנאי שימוש, זכויות יוצרים, אמינות. חיפוש עם grounding (קיים) מחזיר לינק ותקציר, וזה הגבול |

### 6.2 1lev1 כשרת MCP: מה מוסיפים

השרת קיים ושמור היטב (OAuth, tiers, guard, audit, `findableByAgents`). מוסיפים:

| כלי | tier | מה |
|---|---|---|
| `submitOpportunityTool` | `selfWrite` | הסוכן מגיש הזדמנות לתיבה של המשתמש **שלו**. scope `opportunities:write` |
| `listMyOpportunitiesTool` | `read` | התיבה + ההתאמות + "למה" |
| `prepareProposalTool` | `prepare` | טיוטת הצעה, מחזיר לינק לחתימה. **אף פעם לא שולח** |
| `getDiscoveryPrefsTool` | `read` | מה המשתמש מחפש ומציע, כדי שהסוכן שלו יחפש בשבילו במקומות אחרים |

**הכלי האחרון חשוב אסטרטגית:** הוא הופך את 1lev1 ל"פרופיל אחד שכל סוכן קורא".
המשתמש מתחזק את מה שהוא מחפש ומציע במקום אחד, והסוכן שלו לוקח את זה לכל
מרקטפלייס. אנחנו לא מתחרים במרקטפלייסים, אנחנו **מקור האמת שלהם על המשתמש**
(שאלה 4).

### 6.3 1lev1 כלקוח MCP (שלב 5, לא לפני)

- `@mastra/mcp` כבר ב-`package.json`. `MCPClient` לא בשימוש.
- מודל: המשתמש מחבר שרת MCP חיצוני ב-`/me/settings/connections` (OAuth של
  השרת החיצוני, token מוצפן ב-Strapi). Lev מקבל את הכלים של השרת **רק בשיחה של
  אותו משתמש**, ורק כלים שסומנו read-only.
- **סיכונים:** prompt injection מתוצאות כלים (קיים `toolResultGuard`), דליפת token,
  עלות. לכן רק read, allowlist של שרתים מוכרים, ותקרת קריאות לשיחה.
- **עדיפות נמוכה** כי שלושת המנגנונים האחרים (הדבקה, webhook, השרת שלנו) מכסים את
  רוב הערך בלי הסיכון הזה.

### 6.4 אבטחת MCP (מבוסס על הקיים)

- OAuth 2.1 + PKCE, ה-token הוא api-key עם scopes, ניתן לביטול (`PLAN_MCP_OAUTH`).
- מפתח של רקמה לא מגיע לכלים אישיים (התיקון של 2026-12-09, `PLAN_MCP_PARTNER_INTEGRATION` §9).
- המפרט העדכני של MCP דורש resource indicators וחסימת token passthrough. **לבדוק מחדש
  מול המפרט לפני שלב 5**: התחום זז מחודש לחודש (כמו ש-`PLAN_WEBMCP` §1 מתעד).

---

## חלק 7 — פרטיות, אבטחה ואמון

| סיכון | הגנה | על מה נשען |
|---|---|---|
| פנייה אוטומטית בשם המשתמש | אין `allowSendFor: always`. כל שליחה = לחיצה + `consent-event` | tiers במניפסט, `CLAUDE.md` "AI prepares, people approve" |
| ספאם לנמענים | תקרה לכל נמען (3 הצעות חדשות בשבוע ממי שלא עבד איתו), השאר ב-digest. תקרה לכל שולח (10 ליום). חסימה אוטומטית ליד יחס גבוה של "לא רלוונטי" | `emailPolicy.ts` (אותו דפוס) |
| חשיפת מידע פרטי לסוכן חיצוני | שתי רמות של `findPartnersTool`: ספירה בלי זהות, שם רק עם opt-in. לעולם לא מייל, טלפון או מיקום | קיים |
| נתונים מיובאים זדוניים או מטעים | `trust: unverified` לא יוצא ל-`public`. תוכן חיצוני עובר `promptGuard` לפני שנכנס ל-LLM. לינקים מוצגים עם דומיין גלוי | `promptGuard`, `toolResultGuard` |
| כפילויות | `contentHash` + `(source, sourceRef)` ייחודי | דפוס `GrowthProspect.dedupeKeys` |
| שימור ומחיקה | `opportunity` נמחק אחרי `expiresAt` + 90 יום. מחיקת משתמש מוחקת את מה שייבא | cron קיים (`assistant-cleanup` כתבנית) |
| ביטול הרשאות | מפתח/OAuth: מסך קיים. גילוי: `mode: off` מוחק התאמות `new` ומפסיק הכול | |
| audit | כל שינוי הסכמה, הגשה דרך MCP ושליחה → `consent-event` + `mcp/audit.ts` | קיים |
| זכויות יוצרים | `summary` מנורמל ולינק בלבד, לא העתקת תוכן | `PLAN_CONCIERGE_EXTERNAL_SOURCES` §3 |

---

## חלק 8 — חוויית משתמש: מסך הבית כמנהל אישי

זה **הלב של הבקשה** והשלב הראשון בביצוע. אין בו מודל נתונים חדש. הוא מסדר מחדש
את מה שכבר מחושב, סביב שאלה אחת: *"מה אני צריך לדעת ולעשות היום לגבי שיתופי
הפעולה שלי?"*

### 8.1 עקרונות

1. **משפטים, לא מונים.** "2 דברים מחכים לך. אחד יאושר בשתיקה ביום חמישי." במקום
   `KpiBar` עם חמישה מספרים.
2. **שדה אחד במקום ארבעה קיצורים.** "ספרי ל-Lev מה את צריכה, מה הבאת, או הדביקי
   לינק." הכוונה מנותבת לכלים שכבר קיימים: משאלה (קונסיירז'), רקמה/פרופיל
   (`AssistantSession`), הזדמנות (שלב 2), שאלה (בוט).
3. **"מה שלי" מכומת.** לכל רקמה: האחוז שלי, השעות שלי החודש, כסף שממתין לי. זה
   מה שמבדל מכל מרקטפלייס, וזה היום קבור בתוך `/moach`.
4. **"נמצא בשבילך" מוגבל ומוסבר.** לכל היותר 3, כל אחד עם "למה", ו"לא רלוונטי"
   שמלמד. לא פיד אינסופי.
5. **בלי שוק כללי במסך הבית.** `DemandMapTeaser` ו-`CustomPurchaseCta` יורדים
   לקישור אחד בתחתית ("לראות מה מחפשים באזור"). הם מתאימים ל-`/demand` ולדף
   הבית הציבורי.

### 8.2 המבנה

```
┌───────────────────────────────────────────────────────┐
│ בוקר טוב, נועה.                                         │  ← HubHeader + בריף בפסקה אחת
│ 2 דברים מחכים לך (1 יאושר בשתיקה ביום ה׳). רקמת "גפן"   │     (תבנית, לא LLM; מ-composeDigest
│ מכרה ב-₪1,200 השבוע, החלק שלך ₪180. מצאתי לך 1 שותף.    │      + loadMyUpdates)
├───────────────────────────────────────────────────────┤
│ [ ספרי ל-Lev מה את צריכה, מה הבאת, או הדביקי לינק… ] 🎤 │  ← שדה Lev מוטמע (אותו /api/chat)
│   הצעות: "מה חדש?" · "תכיני לי הצעה לדני" · "כמה הרווחתי?"│
├───────────────────────────────────────────────────────┤
│ ממתין לך                                               │  ← HubNotices (קיים), ללא שינוי
│  • בקשה מדנה: +5 שעות ל"עיצוב לוגו" [הרחבה] [אישור]     │
├───────────────────────────────────────────────────────┤
│ שיתופי הפעולה שלך                                       │  ← חדש: CollaborationLedger
│  גפן      12%   18 ש׳ החודש   ₪180 ממתין   ●  פעילה     │     (memberShares + 85levHubSummary)
│  אפליקציה  40%   —             —            ●  ממתינה לדני│
├───────────────────────────────────────────────────────┤
│ נמצא בשבילך (1)                                         │  ← 209levMatchSuggestions, top 3
│  דני · מפתח RN · 87% · "רוצה אחוזים, 10 ש׳/שבוע"        │     + reasonText
│  [הכן הצעה] [לא רלוונטי]                                │
├───────────────────────────────────────────────────────┤
│ לראות מה מחפשים באזור →   ·   לב · מוח · אני            │  ← הורדה לקישורים
└───────────────────────────────────────────────────────┘
```

**משתמש חדש** (`isNewUser`): שדה Lev הוא כמעט כל המסך, עם שאלה אחת: "מה את רוצה
לבנות, או במה את טובה?" התשובה מנותבת ל-`AssistantSession kind=profile` או `rikma`
(הקיים, `PLAN_AI_SIGNUP_CONCIERGE`). כך שלושת הכרטיסים של `FirstSteps` נעלמים.
הם היו שלושה מסלולים שהמשתמש היה צריך לבחור ביניהם, ועכשיו Lev בוחר.

### 8.3 שינויי ניתוב (קטנים, משמעותיים)

| היום | מוצע | הערה |
|---|---|---|
| `/` למחובר = דף שיווק | `/` למחובר עם `onboarding_status` גמור → 303 ל-`/hub` | לסורקים אין cookie, אז SEO לא נפגע. לשמור `?home=1` לצפייה בדף הציבורי |
| login → `/onboard` | login → `/hub`. ה-hub עצמו מזהה משתמש חדש ומציג את מצב ה-onboarding | `DEFAULT_REDIRECT`. לבדוק את `signInHome` (לקוחת קונסיירז' נשארת עם משאלות) |
| Lev = בועה צפה | ב-`/hub`: מוטמע במסך, והבועה מוסתרת שם. בשאר האתר: הבועה נשארת | `Bot.svelte` מקבל prop/route check |

### 8.4 שאר הממשקים (שלבים 2–5), כתוספות קטנות בלבד

| מושג מהבריף | איפה | חדש/קיים |
|---|---|---|
| Discovery inbox | **לא מסך חדש.** "נמצא בשבילך" ב-hub + `/hub/opportunities` לרשימה המלאה | חדש, קטן |
| העדפות גילוי | `/me/settings/discovery` לצד `/me/settings/mcp` הקיים | חדש |
| Active discovery | מתג ב-hub ("לחפש לי שותפים באופן פעיל") → `discovery-pref.mode` | חדש |
| Connected sources | `/me/settings/connections`: api-keys/OAuth (קיים) + פידים + שרתי MCP | הרחבה |
| Proposal review | `/assistant/continue` הקיים עם `kind=proposal` | הרחבה |
| ניהול שיתוף פעולה | הרקמה, הלב, המוח: **ללא שינוי** | קיים |

---

## חלק 9 — מפת דרכים

הסדר שונה מהבריף בשתי נקודות, בכוונה: **מסך הבית קודם** (ערך מיידי, אפס סיכון,
ומשנה את הנרטיב), ו**"הבא בעצמך" לפני כל מקור חיצוני** (אפס תחזוקה, ופותר את בעיית
הביצה והתרנגולת).

### שלב 0 — אודיט (המסמך הזה) ✅

### שלב 1 — מסך הבית כמנהל אישי
- **מה משתנה:** `/hub` לפי §8.2. רכיבים חדשים: `HubBriefSentence`, `LevInline`,
  `CollaborationLedger`, `FoundForYou`. ניתוב לפי §8.3. `FirstSteps` מוחלף, ומילון
  ה-`{he,en}` שלו יוצא ל-`hub.json`.
- **ממחזר:** `loadMyUpdates`, `composeDigest`, `HubNotices`, `85levHubSummary`,
  `209levMatchSuggestions`, `memberShares` (דרך qid `getProjectFinancials`), `/api/chat`, `Bot.svelte`.
- **חדש:** qid קריאה אחד אם `memberShares` לכל הרקמות יקר מדי (לבדוק). תבניות
  משפט ב-6 שפות. הרחבת `DigestLang` ל-`ru/es/zh`.
- **תלויות:** אין. (`PLAN_SMART_NOTICES` כבר בנוי ב-hub.)
- **מורכבות:** בינונית-נמוכה, 1–2 שבועות.
- **סיכונים:** עומס על Strapi אם `CollaborationLedger` מחשב לכל רקמה (להזרים אחרי
  ה-summary, כמו `brief`). משתמשים ותיקים שמחפשים את ה-KPI (להשאיר קישור "פירוט").
- **הצלחה:** % כניסות ל-hub שמסתיימות בפעולה (אישור / שיחה עם Lev / פתיחת התאמה)
  לעומת היום. זמן עד הפעולה הראשונה אצל משתמש חדש. שימוש בשדה Lev לעומת הבועה.
- **gates:** `npm run check`, `check:i18n`, `check:dir`, `check:ui-hebrew` (להוסיף את
  `src/lib/components/hub` ל-`ROOTS`).

### שלב 1ב — דף הבית הציבורי (`/`) מבטיח את המנהל
- **מה:** `/` מוצג רק למי שעוד לא בפנים, ומבטיח בדיוק את מה ש-`/hub` של שלב 1 נותן:
  H1 על הסכמים ולא על שותפויות, כרטיס בריף במקום הלב התלת-ממדי, שדה אחד עם שלושה
  מצבים (צריך / בונה / עסק), ותוכן שעובר לדפים קיימים (`/structure`, ‏`/partnership`,
  ‏`/demand`, ‏`/its-yours`) בלי שנמחק.
- **התכנית המלאה:** [`PLAN_HOMEPAGE_AS_MANAGER`](./PLAN_HOMEPAGE_AS_MANAGER.md). שלושה PRs,
  כשבועיים וחצי. אפשר במקביל לשלב 1. ההפניה של מחובר מ-`/` ל-`/hub` (§8.3) היא
  התלות היחידה ביניהם.

### שלב 2 — "הבא בעצמך": מודל הזדמנות מינימלי ודלת אחת
- **מה:** ישות `opportunity` (§3.2, השדות ההכרחיים בלבד), action `ingestOpportunity`,
  ובשדה Lev זיהוי של לינק או טקסט הזדמנות. מקורות: `paste` ו-`email` (כתובת העברה
  אישית). **אין עדיין פידים.**
- **ממחזר:** `extractWish`/`missionsfromtext` לנרמול, `embed/matcher.ts` למיפוי
  skills, Action System, `hashSource`.
- **חדש:** content-type ב-`1.0b`, qids + `qidsAccess`, action config, מסך
  `/hub/opportunities`, `npm run types:update`.
- **תלויות:** שלב 1 (השדה). מייל נכנס דורש ספק (לבדוק עלות. אפשר לדחות ולהתחיל
  בהדבקה בלבד).
- **מורכבות:** בינונית, 2–3 שבועות.
- **סיכונים:** איכות הנרמול (מדידה על 50 דוגמאות אמיתיות לפני שמשחררים).
- **הצלחה:** הזדמנויות מיובאות לכל משתמש פעיל בשבוע. % שמגיעות ל-`acting`.

### שלב 3 — התאמה מאוחדת ותיבת גילוי
- **מה:** הרחבת `scoring.ts` (§5.1). `match-suggestion` מקבל `opportunity` ו-`person`.
  `reasonText` ב-LLM על top-3. `feedback`. adapter ראשון לפיד (RSS/JSON Feed אחד
  שנבחר לפי ביקוש) + webhook נכנס `POST /api/v1/opportunities`.
- **ממחזר:** `engine.ts`, Pinecone (namespace `opportunities`), cron, `emailPolicy`.
- **חדש:** adapter interface, cron `opportunity-sync`, דוח precision שבועי.
- **תלויות:** שלב 2.
- **מורכבות:** בינונית, 3 שבועות.
- **סיכונים:** עלות LLM (מוגבל ל-top-3 ונשמר). רעש מפידים (רק `trust: verified_source`
  אחרי בדיקה ידנית של המקור).
- **הצלחה:** precision ("לא רלוונטי" < 40%), זמן תגובה להתאמה.

### שלב 4 — גילוי אקטיבי והצעות שנכתבות ב-AI
- **מה:** `discovery-pref` + מסך. התאמת person↔person עם `reciprocity`.
  `AssistantSession kind=proposal`. שליחה = הזמנה פנימית (`invitePartnerToOpenEntities`)
  או לינק `receive` לחיצוני. תקרות ספאם.
- **ממחזר:** `AssistantSession` (revisions, share link, materialize), `Nego`, `Decision`,
  `prepareForSomeoneElseTool`, `growth` (תבנית טיוטת פנייה).
- **חדש:** kind ב-enum, proposal composer, תקרות לכל נמען, `consent-event` subjectType.
- **תלויות:** שלב 3.
- **מורכבות:** גבוהה, 4–5 שבועות.
- **סיכונים:** אנשים שמקבלים הצעות שלא ביקשו. לכן כמועמדים נכנסים רק מי שבחר
  `mode ≠ off` או `findableByAgents`, עם תקרות קשיחות וחסימה אוטומטית.
- **הצלחה:** % הצעות שמגיעות ל-Decision בשל. % שמסתיימות ברקמה פעילה אחרי 30 יום.

### שלב 5 — MCP: כלים חדשים ולקוח
- **מה:** 4 הכלים מ-§6.2 + scope `opportunities:write`. לקוח MCP read-only לשרתים
  מ-allowlist.
- **ממחזר:** כל שכבת ה-MCP, OAuth, `/me/settings/mcp`, n8n node (`PLAN_N8N_INTEGRATION`).
- **חדש:** שמירת tokens מוצפנים לשרתים חיצוניים, הזרקת כלים לשיחה של Lev.
- **תלויות:** שלב 4 (הצעות), `PLAN_MCP_GATEWAY` G1 (scopes לאזורים).
- **מורכבות:** בינונית לכלים, גבוהה ללקוח.
- **סיכונים:** prompt injection, שינויים במפרט.
- **הצלחה:** הזדמנויות שהוגשו מסוכנים. סוכנים חיצוניים פעילים בשבוע.

### שלב 6 — סוכן לסוכן
- **מה:** כשלשני הצדדים יש סוכן מחובר, הסוכן של B יכול לקרוא **הצעה שנשלחה ל-B**
  ולהכין גרסה נגדית (`prepare`), ו-B חותם. פרוטוקול: אותו Nego, עם `via:'mcp'`.
  לא ערוץ חדש.
- **אופציונלי:** שקילת A2A (Agent2Agent) או פרוטוקולים דומים **רק** אם יהיו
  לקוחות שדורשים אותם. כנראה ש-MCP + Nego מספיקים.
- **סיכונים:** שני סוכנים "מסכימים" בלי בני אדם. **חסום מבנית**: חתימה היא תמיד
  click של אדם ב-session, ומפתח API לא יכול לחתום.
- **מורכבות:** בינונית (אם שלבים 4–5 בנויים).

---

## חלק 10 — תשובות לשאלות האסטרטגיות

1. **מנוע אחד לאקטיבי ולפסיבי?** כן. ההבדל הוא רק בטריגר (§5.1).
2. **לייבא למודל הקיים או לישות נפרדת?** ישות נפרדת עם המרה מפורשת (§3.1).
3. **איך לא לטבוע בתחזוקת אינטגרציות?** סדר עדיפויות: המשתמש מביא (אפס) → push
   מבחוץ (n8n/webhook: הם מתחזקים) → סוכנים (MCP: הם מתחזקים) → פיד (זול) → API
   ייעודי רק עם ביקוש מוכח. **לעולם לא scraping.**
4. **סוכנים חיצוניים בלי פרופיל ידני?** כן: `getDiscoveryPrefsTool` + `agent-sign` +
   `AssistantSession`. הפרופיל נבנה מהשיחה עם הסוכן ומאושר במסך אחד.
5. **ערך עם מעט משתמשים?** שלושה מקורות לא תלויים בגודל הרשת: (א) מסך הבית מנהל
   את שיתופי הפעולה **הקיימים** של המשתמש, גם אם הם עם אנשים מחוץ לאתר. (ב) "הבא
   בעצמך": ההזדמנויות מגיעות מכל האינטרנט. (ג) כל הצעה לחיצוני היא הזמנה, כלומר
   הרשת גדלה מהשימוש.
6. **להביא הזדמנויות בלי גישה לחשבונות?** כן: הדבקה, מייל מועבר, share target. אף
   סיסמה ואף OAuth למרקטפלייס.
7. **המינימום לגרסה מועילה?** שלב 1 + הדבקה משלב 2: מסך מנהל + "הדבק הזדמנות → מה
   זה, כמה זה מתאים לי, טיוטת תשובה, תזכורת".
8. **מיליוני הזדמנויות בלי להציף ובלי עלות?** התאמה מכוונת-משתמש ולא כל-מול-כל:
   סינון מובנה → וקטור → חוקים, ו-LLM רק על top-3 שמוצגים. `maxPerWeek`. תפוגה
   (`expiresAt`). embedding פעם אחת לפריט. מעבר ל-~1M פריטים: Pinecone מחזיק,
   Strapi לא (להעביר את `opportunity` ל-Postgres ישיר, `@mastra/pg` כבר קיים).
9. **לשמור את מודל הבעלות במרכז?** כל מסלול מסתיים ב-Decision/Nego של רקמה. הצעה
   תמיד מציעה מבנה (משימה עם שעות ומחיר = הון). מסך הבית מציג קודם "מה שלך".
10. **מה מבדל?** (א) הסכמה בלי וטו ושעון שתיקה: שיתוף פעולה לא נתקע. (ב) תרומה → בעלות
    שקופה ומחושבת. (ג) ניהול חוצה-פלטפורמות: אנחנו לא מתחרים על ההזדמנות, אנחנו
    מנהלים מה שקורה אחריה. (ד) פרופיל אחד שכל סוכן קורא.

**שכבת תיאום ניטרלית בין מרקטפלייסים:** כן, וזה הכיוון הנכון. מרקטפלייס מרוויח
מהעסקה. 1lev1 מרוויח מהשותפות (site-share, `PLAN_SITE_SHARE`), ולכן אין לו אינטרס
לנעול משתמשים. זה מה שמאפשר לו להיות ניטרלי באמת.

---

## חלק 11 — צעדים מיידיים

**הצעד הקטן ביותר עם ערך אמיתי, בלי שכתוב:** שלב 1, בשלושה PRs:

1. ✅ **PR א׳: ניתוב + בריף במשפט** (בנוי 2026-12-09, לא נפרס). ר׳ "מה נבנה" למטה.
2. **PR ב׳: Lev מוטמע.** `LevInline` ב-hub עם 3 הצעות פתיחה, אותו `/api/chat`,
   הבועה מוסתרת ב-`/hub`. משתמש חדש: שאלה אחת שמנותבת ל-`AssistantSession`.
   *3–4 ימים.*
3. **PR ג׳: "שיתופי הפעולה שלך" + "נמצא בשבילך".** `CollaborationLedger` (אחוז,
   שעות, ממתין) ו-`FoundForYou` (top-3 מ-209 עם `matchedOn` כטקסט). המפה וה-CTA
   יורדים לקישור. *4–5 ימים.*

במקביל: PR א׳ של [`PLAN_HOMEPAGE_AS_MANAGER`](./PLAN_HOMEPAGE_AS_MANAGER.md) (קופי וסדר של `/`, בלי רכיבים חדשים).

אחרי זה: מדידה של שבועיים, ואז שלב 2 (הדבקת הזדמנות).

### מה נבנה ב-PR א׳ (2026-12-09)

| מה | איפה |
|---|---|
| `/` למחובר בלי query → 303 ל-`/hub` (לקוחת קונסיירז' → `/concierge`, דרך `signInHome`). כל query (`?home=1`, ‏`?from=` של ההרשמה) משאיר את הדף הציבורי. אורח וסורק לא מושפעים | `src/lib/auth/homeRedirect.js` (+test), `src/routes/+page.server.js` |
| login בלי יעד → `/hub` (היה `/onboard`). משתמש שאישר מייל במכשיר אחר עדיין מגיע ל-`/onboard`, עכשיו דרך `from` | `DEFAULT_REDIRECT` ב-`redirectTarget.js`, `login/+page.svelte`, `confirm-email/+page.server.ts` (`loginFor`) |
| פסקת בריף מתבנית, בלי LLM: מה מחכה, מתי הקרוב יאושר בשתיקה (רק `clockRuns`), משימות בתהליך, מטלות באיחור, פניות, מכירות וחדשות מאתמול, התאמות. מתחילה מה-summary וגדלה כשה-brief מגיע | `src/lib/digest/briefSentence.ts` (+test, +בדיקת מחרוזות ב-6 שפות), `HubBriefSentence.svelte`, `hub.sentence.*` |
| `KpiBar` לא נמחק: יורד ל"פירוט" מקופל בתוך הפסקה (החלטה 2) | `hub/+page.svelte` |
| `FirstSteps` ו-`HubHeader` ל-`$t()` (`hub.firstSteps.*`, `hub.greeting.*`). ל-`HubHeader` לא היה `es` בכלל | |
| `src/lib/components/hub` נכנס ל-`ROOTS` של `check:ui-hebrew` | `scripts/check-ui-hebrew.mjs` |

לא נבנה ב-PR א׳: "בוקר טוב, נועה" נשאר ב-`HubHeader` הקיים ולא בתוך הפסקה. סכומי כסף ("החלק שלך ₪180")
לא בפסקה, כי ה-payload של הבריף נושא ספירות בלבד. זה עובר ל-PR ג׳ עם `CollaborationLedger`.
`DigestLang` לא הורחב: הפסקה מנוסחת בדפדפן ב-`$t()` בכל 6 השפות, וההרחבה נדרשת רק כשהמייל נשלח.

### מה נבנה: "הדלת" לסוכן חיצוני (2026-12-10, מוקדם משלב 2 וחלק משלב 5)

בקשת בעל המוצר: לחבר סוכן AI שגולש ברשת (Stav AI או כל סוכן אחר) כך שיחפש הזדמנויות ויחבר אותן ל-1lev1.
העיקרון נשאר: **1lev1 לא סורק את הרשת.** הסוכן של המשתמש מחפש, 1lev1 הוא דלת אחת שמנרמלת, מסירה כפילויות,
מגבילה כמות ומכניסה לתיבה פרטית. שום דבר לא מתפרסם, ואף אחד לא נפנה בלי לחיצה של אדם.

| מה | איפה |
|---|---|
| ישויות `opportunity` ו-`discovery-pref` (+ קשרים ב-User/Project) | ריפו `1.0b`, `src/api/opportunity`, `src/api/discovery-pref` |
| נרמול טהור: ניקוי תווים נסתרים/bidi, `canonicalUrl` (רק http/s, בלי פרמטרי מעקב), `inferCompensation`, `contentKey`/`urlKey` לכל משתמש | `src/lib/opportunities/normalize.ts` (+test, fast-check) |
| קליטה: ספירה ב-24 שעות (`DAILY_CAP` 50, `BATCH_MAX` 20), כפילות לפי `contentKey`/`urlKey`, יצירה עם `trust:'unverified'` לסוכן (`self` להדבקה/מייל), `contactPolicy:'via_source_only'`, `visibility:'private'`. בדיקת מוכנות (`opportunitiesSchema`) עד ש-1.0b נפרס | `src/lib/server/opportunities/ingest.ts` (+test) |
| qids: `opportunitiesSchema`, `opportunityByKeys`, `opportunityCountSince`, `opportunityCreate`, `myOpportunities`, `discoveryPrefFor`, כולם `serviceAdmin` | `src/routes/api/send/qidsOpportunities.js` |
| 3 כלי MCP אישיים: `getDiscoveryPrefsTool`, `submitOpportunityTool`, `listMyOpportunitiesTool` | `src/mastra/tools/opportunityTools.ts`, `toolManifest.ts`, `instructions.ts` (צעד 0a) |
| REST לסוכן/אוטומציה שלא מדברים MCP: ‏`POST`/`GET /api/v1/opportunities`, ‏503 + `Retry-After` עד הפריסה | `src/routes/api/v1/opportunities/+server.ts` (+test) |
| מפתח צר "לסוכן שלי": scopes ‏`opportunities:read`/`write`, בלי רקמה. ב-MCP הוא מגיע ל-3 הכלים בלבד, לא לרקמות/משאלות/שיחות | `apiKeys.ts` (`opportunitiesAgentKey`), `/api/api-keys` (`purpose:'opportunities'`), `keyAccess.ts` (`PERSONAL_CAPABILITIES`), `guard.ts`, `keyPolicy.ts` |
| כרטיס בהגדרות MCP: יצירת מפתח, כתובות MCP ו-REST, ופרומפט לדוגמה | `AgentKeyCard.svelte`, `mcp.agentKey.*` ב-6 שפות |

**ערוצים וכללים:** MCP ו-REST קוראים ל-`ingestOpportunities` ישירות, כמו כלי MCP קיימים. האתר עובר דרך Action
System (למטה). שלושתם עוברים באותה "דלת", כך שהכללים (בעלות, נרמול, כפילות, מכסה) זהים.
**לא נבנה:** `promptGuard` בקליטה (הטקסט נשמר כנתון. סוכני צ'אט מסננים תוצאות כלים ב-`toolResultGuard`, ופלט
ה-MCP נושא הערה "טקסט של צד שלישי").

### מה נבנה: התיבה באתר, שלב 2 (2026-12-10)

| מה | איפה |
|---|---|
| 5 actions על `context.userId` בלבד: `submitOpportunities` (הדבקה, `source:'paste'`, `trust:'self'`), `listMyOpportunities`, `setOpportunityStatus` (new/saved/acting/archived. `converted` שמור לזרימת ההמרה), `getDiscoveryPrefs`, `saveDiscoveryPrefs`. לפני הפריסה כל אחד מחזיר `{ ready:false }` | `src/lib/server/actions/configs/opportunityActions.ts` |
| שינוי סטטוס בודק בעלות. פריט של מישהו אחר נקרא "לא נמצא", ושום דבר לא נכתב | `src/lib/server/opportunities/manage.ts` (+test) |
| נרמול "מה אני מחפש": טקסט מנוקה וחסום, רק צורות תמורה מוכרות, 1–50 בשבוע. `mode` לא משתנה מהטופס | `src/lib/opportunities/prefs.ts` (+test) |
| qids: `opportunityOwner`, `opportunityUpdate`, `discoveryPrefCreate`, `discoveryPrefUpdate` (`serviceAdmin`) | `qidsOpportunities.js` |
| `/hub/opportunities`: הדבקה (טקסט + קישור), לשוניות הכול/חדשות/שמורות/בטיפול, כרטיס עם "לפתוח במקור" (`noreferrer nofollow`), סימון "סוכן מצא, לא נבדק" מול "הוספתם בעצמכם", טופס "מה אני מחפש/ת", וקישור למפתח הסוכן. קיצור דרך 🛰️ בבית | `src/routes/(reg)/hub/opportunities/`, `src/lib/components/hub/opportunities/`, `hub.nav.opportunities`, `hub.opps.*` ב-6 שפות |

"לשים בצד" (`archived`) הוא "לא" על פתק פרטי של החבר/ה עצמו/ה, לא על הצעה של מישהו. לכן הוא לא נוגע בעקרון
"אין לא מוחלט", ו-`check:no-veto` עובר.

**נשאר בשלב 2:** מייל נכנס (החלטה 3 עדיין פתוחה), והמרה של הזדמנות למשימה פתוחה או למשאלה (`converted`).

### מה נבנה: שלב 3, ההתאמה (2026-12-10)

**החלטה: לא `match-suggestion`.** §5.1 הציע שורת `match-suggestion` לכל הזדמנות. בפועל להזדמנות יש מראש בעלים
אחד בדיוק, כך ששורת הצעה רק משכפלת אותה. בנוסף, הלב קורא את `match-suggestion` ישירות (qid 209) ומכיר רק משימות
ומשאבים. לכן ההתאמה נשמרת על ההזדמנות עצמה: `fitScore`, ‏`fitReasons` (המילים שיצרו את הציון), ‏`fitAt`,
‏`reasonText`/`reasonLang`, ‏`feedback`/`feedbackAt` (ב-1.0b, באותו ענף).

| מה | איפה |
|---|---|
| ניקוד טהור, טקסט מול טקסט: שמות הכישורים והתפקידים של החבר/ה (בכל locale ש-Strapi מחזיק) ומה שכתב/ה ב"מה אני מחפש/ת", מול הכותרת, התקציר ומילות הכישור. כישור של כמה מילים צריך את כולן. מילה שכישור כבר "תפס" לא נספרת שוב. צורת תמורה ±10. מקור לא מאומת ×0.9. **מדרג בלבד, לא מסנן**: כל פריט נשאר בתיבה | `src/lib/opportunities/fit.ts` (+test, fast-check) |
| ציון בכניסה (פרופיל נטען פעם אחת לאצווה), וניקוד מחדש בכל קריאה של התיבה. נכתבות רק שורות שהציון שלהן השתנה, וציון שזז מוחק את הנימוק הישן. התיבה חוזרת מהמתאימה ביותר | `src/lib/server/opportunities/fit.ts` (+test), `ingest.ts` |
| נימוק במשפט אחד ל-3 הראשונות בלבד, בשפת הקורא, נשמר על השורה. **כבוי** עד `OPPORTUNITY_REASONS=on` (ובתנאי שיש `GEMINI_API_KEY` או Groq). הטקסט החיצוני מגודר ומסומן כנתון, והפלט מנוקה לשורה אחת בלי קישורים, בלי כתובות מייל ובלי markup | `reason.ts` (+test), `reasonModel.ts` |
| 👍/👎 "מתאים לי / לא מתאים לי" על כל כרטיס. משנה רק את השורה. לחיצה חוזרת מבטלת | `setOpportunityFeedback` (action), `manage.ts` |
| דוח precision שבועי: לפי טווח ציון, ולפי אות (כישור, מילים בלבד, כלום, תמורה תואמת או לא). ספירות בלבד, בלי טקסט ובלי חברים. ביום שני מ-08:00 | `/api/cron/opportunity-precision`, `precision.ts` (+test), `scripts/scheduler` |
| כרטיס: "מתאימה לכם מאוד / מתאימה / חלקית", "מתאים ב: …", התאמת תמורה, ונימוק ה-AI כשיש, רק בשפת הקורא. שמירת "מה אני מחפש/ת" קוראת את התיבה מחדש, ממוינת מחדש | `OpportunityCard.svelte`, `hub.opps.fit.*`, `hub.opps.feedback.*` |
| הסוכן החיצוני רואה ב-`listMyOpportunitiesTool` את הציון ואת הפידבק, ומונחה להביא יותר מהסוג שסומן "מתאים" | `opportunityTools.ts`, `instructions.ts` |

**המשקלות** הם קבועים ב-`FIT_WEIGHTS`. משנים אותם ב-PR, עם הדוח השבועי (§5.3). הסף מהתוכנית: פחות מ-40% "לא מתאים"
(`notRelevantShare` בדוח).

**לא נבנה בשלב 3:**
- **adapter לפיד** (RSS/JSON Feed). צריך קודם החלטת מוצר: איזה פיד, לפי ביקוש, ואחרי בדיקה ידנית של המקור
  (`trust: verified_source`). ה-webhook הנכנס (`POST /api/v1/opportunities`) כבר קיים.
- **recall ב-embeddings** (Pinecone), ל"מפתח" ↔ "Full-stack". הניקוד היום מילולי בלבד, עם קידומת עברית אחת.
  שווה להוסיף אם הדוח יראה הרבה "מתאים" בפריטים עם ציון 0.
- **שיתוף הזדמנות עם רקמה** (§4.4) והתאמה person↔person: שלב 4.

### מה נבנה: שלב 4, חברים מוצאים חברים (2026-12-10)

**שלוש החלטות שסוטות מהתוכנית, ולמה:**
1. **לא `consent-event`.** זו מראה של אירועים חתומים (D-11), וכתיבה לא חתומה אליה הייתה שוברת את ההבטחה שלה.
   במקומה יש ישות חדשה `outreach` ב-1.0b: כל הזמנה וכל "לא בשבילי" על אדם מוצע הם שורה אחת. היא משמשת
   גם audit וגם מונה לתקרות.
2. **לא `AssistantSession kind=proposal` (עדיין).** ההזמנה עוברת דרך `invitePartnerToOpenEntities` הקיים, כלומר
   כרטיסי הזמנה בלב של הנמען ומייל, ואז מועמדות רגילה וחתימה של הרקמה. זה מכסה את §4.1 שלבים 6–8 בלי זרימת
   טיוטה חדשה. הצעה ש"בונה רקמה חדשה לשניים" נבנתה בשלב 4ב, בלי `kind=proposal` (ראו שם).
3. **שלושה מצבים, והסכמה הדדית.** `passive` = "חברים שמתאימים יכולים למצוא ולהזמין אותי". `active` = זה, וגם "לחפש
   לי". אין דרך לראות אנשים בלי להיות בעצמך גלוי/ה להם. `findableByAgents` **לא** מכניס אדם לרשימה. הוא נשאר
   מה שהיה, נראות לסוכנים חיצוניים, כי מי שבחר בו לא הסכים להזמנות מחברים.

| מה | איפה |
|---|---|
| ישות `outreach`: ‏`from`, ‏`to`, ‏`project`, ‏`kind` (`invite \| pass`), ‏`note`, ‏`noteByAi`, ‏`openMissionIds`/`openMashaabimIds`, ‏`status` (`sent \| seen \| notRelevant`), ‏`inviteResult`. קשרים ב-User וב-Project | 1.0b `src/api/outreach` |
| התאמה דו-כיוונית: הם מביאים את מה שאני מחפש/ת (×0.6), אני מביא/ה את מה שהם מחפשים (×0.4), ‏+5 על צורת תמורה משותפת. בלי כיוון ראשון אין הצעה. לכל היותר 3 | `src/lib/opportunities/people.ts` (+test, fast-check) |
| תקרות: 10 הזמנות לשולח ביום, אחת לאותו אדם ב-30 יום, 3 לנמען בשבוע ממי שלא חולק/ת איתו רקמה, והשהיה של שולח שלפחות 60% מ-5 ההזמנות האחרונות שלו (או יותר) סומנו "לא בשבילי" | `outreachRefusal` |
| שרת: מועמדים רק עם `mode ∈ {passive, active}` ולא חסומים. מי שהזמנתי או ויתרתי עליו יוצא מההצעות ל-90 יום. הזמנה רק לרקמה שאני בה, רק למה שפתוח בה, רק למי שלא חבר בה כבר. המייל של הנמען לא יוצא מהשרת | `src/lib/server/discovery/people.ts` (+test) |
| טיוטת מילה ב-AI, שמולאת לשולח לעריכה, נשמרת עם `noteByAi`, ומוצגת לנמען כ"נוסחה עם AI". **כבויה** עד `DISCOVERY_DRAFTS=on`. הפרופיל של הצד השני מגודר כנתון. הפלט בלי קישורים, מיילים, טלפונים ו-markup | `src/lib/server/discovery/draft.ts` (+test) |
| 7 actions: `getPeopleForMe`, ‏`passSuggestedPerson`, ‏`getMyInviteTargets`, ‏`draftPartnerInvite`, ‏`sendPartnerInvite` (realtime גם לנמען), ‏`getIncomingInvites` (קריאה = `seen`), ‏`setIncomingInviteStatus` | `src/lib/server/actions/configs/discoveryActions.ts` |
| `/hub/opportunities`: "הזמנות אליכם", "שותפים בשבילכם" (למה, בשני הכיוונים, להזמין / לא בשבילי), מלחין הזמנה (רקמה, פריטים פתוחים, מילה, טיוטה), ובחירת מצב ב"מה אני מחפש/ת" עם משפט שאומר מה מוצג | `PeopleForYou`, `InviteComposer`, `IncomingInvites`, `DiscoveryPrefsForm`, `hub.opps.people/invite/incoming/prefs.mode.*` |

"לא בשבילי" של נמען הוא "לא" על הזמן שלו עצמו. הוא לא מחייב אף אחד, ולא סוגר שום Decision. ההזמנה
עצמה לא מחליטה כלום: הנמען מציע את עצמו או לא, והרקמה חותמת כרגיל. `check:no-veto` עובר.

**סדר פריסה (מעודכן):** 1.0b (עכשיו כולל `outreach`) → `npm run types:update` → `validate:qids` → 1.0. עד אז כל
ה-actions עונים `{ ready:false }` והמקטעים פשוט לא מופיעים.

### מה נבנה: שלב 4ב (2026-12-10)

**שלוש החלטות שסוטות מהתוכנית, ולמה:**
1. **"רקמה חדשה לשניים" בלי `AssistantSession kind=proposal`.** השותפים ב-blueprint מזוהים במייל
   (`BlueprintPartnerSchema`), ולשתמש בו כאן היה חושף לשולח את המייל של הנמען. במקום זה action אחד,
   `foundRikmaWithPartner`, שעושה את שלושת הצעדים ששולח היה עושה בעצמו: `createWeave` (רקמה שלו, הוא החבר
   היחיד), `createMission` (משימה פתוחה אחת, בלי משובץ), ו-`sendInvite` של 4א למשימה הזו בדיוק. אותם כללים: ההזמנה
   לא משבצת אף אחד, הנמען מציע את עצמו במועמדות רגילה, ומהרגע שהצטרף כל החלטה משותפת. **הבדיקה קודמת ליצירה**
   (`precheckInvite`), כך שסירוב (תקרה, מישהו שסגר הזמנות) לא משאיר רקמה ריקה. אם רק המשימה נכשלה, הרקמה נשארת
   (היא של השולח) והתשובה אומרת `MISSION_FAILED`.
2. **הסוכן מכין, האדם שולח.** במקום `prepareProposalTool` יש שני כלי MCP: `listPeopleForMeTool` (קריאה, גם במפתח
   הצר של הסוכן, כי זה בדיוק מה שהתיבה מציגה) ו-`preparePartnerInviteTool` (`prepare`, ‏`pure`), שמחזיר קישור
   `/hub/opportunities?invite=…` שפותח את המלחין ממולא. הקישור נושא מזהים ומילים בלבד, ושום דבר בו לא נסמך עליו:
   הדף קורא את האדם מחדש (`getInvitablePerson`, רק מי שפתוח להזמנות), והשרת בודק רקמה, פריטים ותקרות בשליחה.
   כלי ההכנה **לא** פתוח במפתח הצר `opportunities:*`, כי הוא נוגע ברקמות של החבר (`project: 'member'`).
3. **תקרת נמען = תור, לא סירוב.** השולח לא עשה שום דבר רע כשלנמען היה שבוע עמוס. הזמנה כזו נשמרת `queued`:
   בלי מייל, ולא נראית לנמען. ג'וב `discovery-queue` (כל 6 שעות) שולח את הוותיקות כשמתפנה מקום, אחרי שבדק שוב
   הכול: שהנמען עדיין פתוח, שהשולח עדיין ברקמה, שהנמען לא הצטרף בינתיים, ושמה שנבחר עדיין פתוח (נשלח רק מה
   שפתוח). אחרת, או אחרי 21 יום, היא `expired`. תקרת הנמען סופרת עכשיו לפי `sentAt` (מה שבאמת הגיע), וההשהיה של
   שולח שוקלת רק הזמנות שהגיעו. מה שבתור עדיין נספר בתקרה היומית של השולח ובכלל "אחת לאותו אדם ב-30 יום".

| מה | איפה |
|---|---|
| `outreach.status` מקבל `queued \| expired`, ושדה `sentAt` | 1.0b `src/api/outreach` |
| `precheckInvite`, ‏`recipientGate`, ‏`invitablePerson`. ‏`sendInvite` כותב `queued` כשהשבוע של הנמען מלא, ו-`sentAt` כשנשלח | `src/lib/server/discovery/people.ts` (+test) |
| מסירת התור: בדיקה מחדש, שליחה בשפת הנמען, `expired` למה שכבר לא יכול לצאת | `src/lib/server/discovery/queue.ts` (+test), `engine.ts`, ‏`/api/cron/discovery-queue`, ג'וב `discovery-queue` ב-scheduler |
| `foundRikmaWithPartner`, ‏`getInvitablePerson` | `discoveryActions.ts`, ‏`foundRikmaWithPartner.test.ts` |
| קישור הזמנה מוכנה (בנייה וקריאה, עם גבולות) | `src/lib/opportunities/inviteLink.ts` (+test) |
| `listPeopleForMeTool`, ‏`preparePartnerInviteTool` | `src/mastra/tools/discoveryTools.ts`, ‏`toolManifest.ts` |
| מלחין: "✨ רקמה חדשה יחד" (שם, משימה, שעות, שווי לשעה), וכשאין רקמה זו ברירת המחדל. "ההזמנה ממתינה" כשנכנסה לתור. הזמנה מוכנה מקישור בראש הדף | `InviteComposer`, ‏`PreparedInvite`, ‏`hub.opps.invite.found/queued/prepared`, ‏`hub.opps.prepared.*` |

**נשאר:** קנה מידה. היום נבחנים עד 300 מועמדים (`CANDIDATE_LIMIT`), מהעדכניים ביותר, וזה מספיק לגודל הנוכחי.
מעבר לזה צריך סינון מוקדם בשרת (`$filters` עם `containsi` על המילים של מה שאני מחפש/ת) או recall ב-Pinecone.
טיוטת AI לא זמינה במצב "רקמה חדשה" (היא צריכה רקמה קיימת כדי לדעת מה מציעים).

**סדר פריסה (מעודכן):** 1.0b (עכשיו כולל `outreach` עם `queued`/`expired`/`sentAt`) → `npm run types:update` →
`validate:qids` → 1.0 → ג'וב `discovery-queue` בשרת ה-scheduler (צריך `CRON_SECRET`).

**סדר פריסה:**
1. לפרוס את `1.0b` (ענף `ccr-1e76d3b4-jzqx74` → `shabab`). הכתיבות רצות בטוקן השירות, אבל אם רוצים לקרוא את
   הישויות מ-Strapi admin או ב-JWT, לסמן הרשאות לתפקידים.
2. ב-`1.0`: `npm run types:update`, ‏`npm run validate:qids`.
3. לפרוס את `1.0`. עד שלב 1, כלי ה-MCP מחזירים "עוד לא זמין" וה-REST עונה 503. שום דבר לא נשבר.

### החלטות שצריך מבעל המוצר לפני שמתחילים

> ב-PR א׳ נלקחו ברירות המחדל: (1) כן, `/` למחובר עובר ל-`/hub`. (2) `KpiBar` יורד לשורה
> מקופלת ("פירוט"), לא נמחק. אפשר להפוך כל אחת מהן בשורה אחת.

1. האם `/` למשתמש מחובר עובר ל-`/hub` (מומלץ), או שנשאר דף השיווק עם באנר?
2. האם `KpiBar` נעלם לגמרי או יורד לשורה מקופלת?
3. כתובת מייל נכנס להזדמנויות (שלב 2): כן או לא, ואיזה ספק?
4. ברירת מחדל ל-`discovery-pref.mode` למשתמשים קיימים שיש להם `findableByAgents=true`:
   `passive` או `off`? (מומלץ `off` עם הצעה חד-פעמית ב-hub.)
