# PLAN — Rikma timeline chat: the rikma's actions as cards inside its conversations

> Status: **in progress** — T0–T2 built 2026-12-15, see
> [§0.1](#01-what-is-built-2026-12-15). The new qids ran read-only against
> the live Strapi (2026-12-15, no errors); the two-member QA of T2 is open. T3–T6 not started.
> Revised 2026-12-14 after `origin/main` was merged (merge 58f05371, chat work
> in 2d43ff92 "Fix list 13.12"). The rikma's general conversation and a
> per-rikma conversation list are now **live in the UI** (`RikmaChatsButton`
> in the moach header, `/forum?project=`), so this plan builds on them instead
> of adding a new list.
> Origin: the "Chats" board of the moach UX sketches (Claude Design canvas). It
> shows a rikma-wide conversations page with threads tagged *mission ·
> decision · process · money · customer*, and an inline consent card ("Dana
> proposes 10 hours instead of 8", with approve · another version) placed
> between the messages.
> Related: [PLAN_OBJECT_ARCHIVAL](../done/PLAN_OBJECT_ARCHIVAL.md),
> [PLAN_NEGOTIATION_EVERYWHERE](./PLAN_NEGOTIATION_EVERYWHERE.md),
> [PLAN_REALTIME_MIGRATION](../done/PLAN_REALTIME_MIGRATION.md),
> [PLAN_MCP_TOOLS_V2](./PLAN_MCP_TOOLS_V2.md) §M4b,
> [PLAN_rikma_as_state_machine](./PLAN_rikma_as_state_machine.md),
> `src/lib/components/process/PROCESS_DATA_MODEL.md`.

---

## סיכום מנהלים

**מה בונים.** כל נושא ברקמה, למשל משימה, משאב, החלטה או תהליך, מקבל שיחה
אחת. בשיחה מופיעים לא רק הדברים שנכתבו, אלא גם כל מה שקרה לנושא, ככרטיסים
בין ההודעות ולפי סדר הזמן. במשימה, למשל: ההצעה וסבבי הגרסאות, המועמדויות,
האישור, ואחר כך מטלות, טיימרים ואישורי שעות. גוללים למעלה כדי לחזור אחורה
בזמן. בראש השיחה מוצמד מה שממתין לך עכשיו.

**למה זה חשוב.** היום ההיסטוריה של משימה מפוזרת בין הלב, עמוד ההצבעות, עמוד
התהליך וכמה שיחות נפרדות. כאן היא נקראת כסיפור אחד, במקום שבו כבר מדברים
עליה, ואפשר להגיב או להסכים בלי לעבור למסך אחר.

**מה כבר קיים.** רוב התשתית כבר קיימת:
- יש שיחה לכל נושא.
- השיחה הכללית של הרקמה כבר מוצגת באתר.
- כפתור השיחות בכותרת של המוח מרכז את כל השיחות של הרקמה.
- לכל משימה יש שיחה ראשית יציבה.
- כל סבב, חתימה ושעון של הסכמה כבר נשמרים עם התאריך שלהם.
- הכרטיסים של ההצבעות כבר בנויים בלב, וכאן משתמשים באותם כרטיסים במקום לכתוב
  אותם מחדש.

**ההחלטה המרכזית: בלי שינוי במסד הנתונים.** את ציר הזמן מרכיבים בזמן הקריאה
מהנתונים שכבר שמורים, ולא מוסיפים יומן אירועים חדש. כך כל ההיסטוריה של כל
רקמה קיימת מופיעה כבר ביום הראשון. שלושה רגעים לא שמורים כתאריך, וצריך
להסיק אותם:
- מתי משהו אושר;
- מתי נושא צורף לתהליך;
- מתי מטלה סומנה כבוצעה.

כרטיס לא טוען יותר ממה שהנתונים מראים.

**מה נוסף בפועל.**
- **בעמוד השיחה הקיים:** כרטיסים בין ההודעות, וגלילה אחורה בעמודים. היום
  העמוד טוען עד 500 הודעות בבת אחת.
- **ברשימת השיחות:**
  - הרשימה תקרא רק את הרקמה הנוכחית. היום היא טוענת את כל הרקמות ומסננת
    בדפדפן.
  - לכל שיחה תהיה תגית, מספר הודעות שלא נקראו וסימון "ממתין לי".
  - יופיעו גם נושאים פתוחים שעוד אין להם שיחה.
- **בשרת:** פעולת קריאה חדשה אחת, `getSubjectTimeline`.

לא נוספת שום פעולת כתיבה: הכפתורים בכרטיסים מפעילים את הפעולות שכבר קיימות.

**מהירות.** הטאבים של המוח לא משתנים. הרשימה נטענת רק כשפותחים אותה. שיחה
נטענת בשתי פניות לשרת לכל היותר, וגלילה אחורה קוראת רק הודעות.

**הסכמה ופרטיות.**
- בכל כרטיס פתוח יש רק **אישור · שיחה · גרסה אחרת**.
- "לא" מופיע רק על התחייבות של הקורא עצמו, למשל ביטול מועמדות.
- כל כרטיס מראה את השעון של הרקמה ואת הגרסה שתאושר אם אף אחד לא יענה.
- הסיכון העיקרי הוא שמיזוג של כמה שיחות יחשוף משהו למי שאסור לו לראות אותו,
  למשל תביעת מכירה שהיא בין שני אנשים בלבד. לכן כל שיחה עוברת את בדיקת
  ההרשאה הקיימת לפני שהיא נכנסת לזרם, ונכתבת בדיקה אוטומטית לכל סוג שיחה.

**שלבים.**

| שלב | מה נבנה |
|---|---|
| T0 | הליבה: בניית ציר הזמן, השוואה בין גרסאות, קיפול ודפדוף. בלי ממשק. |
| T1 | קריאה מהשרת והרשאות. |
| T2 | כרטיסים לקריאה בלבד בשיחה של משימה. זה החלק הראשון שחברי הרקמה יראו. |
| T3 | רשימת השיחות: סינון בשרת, תגיות, "ממתין לי". |
| T4 | פעולות בתוך הכרטיסים, ואחר כך משאבים, החלטות, תהליכים, כסף ולקוחות. |
| T5–T6 | אופציונליים, רק אם יהיה בהם צורך. |

השלב הקטן שכבר שימושי הוא T0–T2. את T3 אפשר לבנות גם לפני T2.

**החלטות שמחכות לך** (הפירוט בסעיף 12):
1. האם להציג את החלטות הרקמה גם בשיחה הכללית. ההמלצה: שורה מקופלת אחת לכל
   החלטה, עם קישור לשיחה שלה.
2. האם השיחות יישארו בעמוד `/forum` (ההמלצה), או שיעברו לטאב בתוך המוח.
3. האם תהליך מציג את ההיסטוריה המלאה של כל נושא שצורף אליו, או כרטיס סיכום
   אחד לכל נושא (ההמלצה).
4. לאן הולכת תשובה: לשיחה של הכרטיס שעונים עליו (ההמלצה), או לשיחה הראשית.
5. האם מועמד שעוד אינו חבר ברקמה רואה את שיחת המשימה.
6. האם להציג כל הפעלה של טיימר, או רק אישורי שעות וסכום כולל.
7. האם שווה להוסיף שדה שישמור מתי נושא צורף לתהליך.
8. האם כפתור השיחות יראה גם נושאים שממתינים לך ועוד אין להם שיחה.

---

## 0. In one paragraph

A rikma's conversations page lists one **thread per subject**: a mission, a
resource, a decision or a process. Opening a thread shows its messages
**interleaved with cards** for everything that happened to that subject, in
time order. For a mission in progress, those cards are the original proposal
(pendm) and its rounds, every candidacy (Ask) with its counters, the approval,
and then the acts, timers, hour approvals (finiapruval), archive or edit
proposals and the processes it belongs to. You scroll up to go back in time.
Open items carry inline actions in the house grammar: **approve · chat ·
another version**, never a hard reject. **No new Strapi schema is needed for
v1.** The timeline is derived at read time from entities and timestamps that
already exist, by one server action per thread that returns one page at a
time. The entry points already exist: the chat icon in the moach header
(`RikmaChatsButton`) and the `/forum` inbox and thread pages. The feature
adds cards to the thread page and a few rows and signals to the list. It is
not a second chat UI.

---

## 0.1 What is built (2026-12-15)

| Part | Where |
|---|---|
| Core (pure) | `src/lib/timeline/` — `buildMission`, `stream` (order, window, folding, joining pages), `diffRound`, `subject`, `patterns` |
| Read | `src/lib/server/timeline/readMission.ts`, action `getSubjectTimeline`, qids `timelineMissionBy{Progress,Open,Proposal}` + `timelineForumMessages` (service-only) |
| Screen | `src/lib/components/timeline/`, mounted by `/forum/[forumId]`; namespace `timeline` in 7 locales |

Two Strapi reads for the first page, one for every earlier page. A mission's
conversation falls back to the plain one if its story cannot be read.

Decided or changed while building:

- **Members only.** A candidate in their own conversation keeps the plain
  thread: the story holds the rikma's other candidates and votes.
- **Every merged conversation is checked** with `userCanAccessForum`, on the
  first page and again on each earlier one.
- **A reply goes to the opened conversation** unless the reader presses "reply
  there" on a message from another one; the composer names the target, and says
  when a candidate reads it too.
- **No "N of M signed".** A partner rikma's signers may join the quorum, so the
  card lists who signed and does not promise how many are needed.
- **No separate clock card.** The deadline is on the open card; "approved when
  the clock ended" is said only when the stored dates show it.
- **Task, hours and change threads stay plain pages**; their messages do appear
  in the mission's stream.
- **UGC (§8):** no new `SurfaceKey`; members' text renders as written.
- Deferred to T4: `buildResourceTimeline`, "attached to process" chips.
- **Not covered:** the floating `ChatDock` on wide screens has its own chat view
  and shows no cards; "open in full page" from it does.

## 1. What already exists (investigation, 2026-12-14)

The user's intuition holds. Most of the infrastructure is already in place.

### 1.1 Forums and messages

- **`Forum`** (`src/generated/STRAPI_SCHEMA_REFERENCE.md`) has relations to
  almost every subject: `mesimabetahaliches`, `pendms`, `pmashes`, `asks`,
  `askm`, `acts`, `decisions`, `finiapruvals`, `mashabetahalich`, `haluka`,
  `sheirutpend`, `sheiruts`, `matanotpend`, `ratson`, `ratson_proposal`,
  `lead`, `pgisha`, `maaps`, **`partofs`** (processes) and **`project`**.
  It also has `subject`, `spec` (`general | spesifica | spesificm`) and `done`.
- **`Message`**: `content`, `when`, `forum`, `users_permissions_user`,
  `raplyTo`/`replys`, `editHistory`, `seen`, `archived`, `guestName`, and
  `via` (`agent`).
- **`ForumLastSeen`** (`forum`, `user`, `lastReadAt`) already provides unread
  state per member and thread.
- Each subject's forum is created on demand by an `ensure*Forum` action:
  `ensureMissionForum`, `ensureVoteForum`, `ensureProcessForum`,
  `ensureHalukaForum`, `ensureSheirutpendForum`, `ensureRatsonProposalForum`,
  `ensureLeadForum`, `ensureStageForum`.
- **A mission now has one stable main thread.** Since 2026-12-13,
  `ensureMissionForum` first looks the thread up through qid `missionForumOf`
  (the oldest forum linked to the mesimabetahalich, `sort: id:asc`) and
  returns it. Before that, every call created another forum. MCP opens the
  same thread through `openMissionConversationTool`. Older missions may still
  have several forums from before the fix, which is one more reason the
  timeline reads **all** of a subject's forums (§3.2).
- **The rikma's general conversation is live.** `ensureProjectForum`
  (PLAN_MCP_TOOLS_V2 §M4b) lazily creates a forum with `project = rikma`,
  `subject = RIKMA::<projectId>` and `spec: 'general'`, and finds it again
  through qid `323projectGeneralForum`. Its participants are the rikma's
  members. `forumAccess.ts` now exports `RIKMA_FORUM_PREFIX` /
  `isRikmaForumSubject`, and `ForumView.channel = 'rikma'` marks it. The
  thread is titled with the rikma's name in the reader's language
  (`common.forumInbox.rikmaChannelTitle`), and the raw subject is never shown.
  It is reachable from the site (`RikmaChatsButton`, §1.6) and from MCP
  (`openRikmaConversationTool`).
- **Notification policy for it already exists.** `createChatMessage` sends the
  rikma channel with `intent: 'ambient'`, so it reaches members over the
  socket only, never as push or email. It uses its own `templatesFor` title,
  and members who were away see it in the daily digest (`WhatsNewKind`
  `messages`, alias `newRikmaMessages`, qid `345digestWhatsNewFor`). Every
  other thread stays `personal`. Notification titles use
  `threadTitle(projectName, title)` (`configs/chat.ts`).
- **Reads go through actions.** `getForumThread` (`configs/forum.ts`,
  participant-checked in `src/lib/server/actions/forumAccess.ts`) runs qid
  `103getForumThreadById`. That qid loads **up to 500 messages, `when:asc`, with
  no cursor**. `getUserForums` builds the inbox (`104getUserForumSources` plus
  the member's own lead forums, filtered by `userCanAccessForum`, sorted by
  `updatedAt`). It takes **no project parameter**: it returns every forum the
  member can see in every rikma. The thread page is `/forum/[forumId]`
  (`+page.server.ts` → `actionViaProxy('getForumThread')`,
  `depends(rtKey('forum:<id>'))`). The `/forum` layout runs `getUserForums`
  and now accepts **`?project=<id>`**, which filters the inbox to one rikma
  on the client and titles the rikma channel by name.
- **Writes**: `createChatMessage` (`configs/chat.ts`). Typing tickets come from
  `getForumTypingTicket`, and presence from `$lib/realtime/typing.svelte.ts` /
  `presence.svelte.ts`.
- **Candidacies also have inline chat arrays.** `Ask.chat` / `Askm.chat` are
  `ComponentProjectsVots[]`, written by `addAskChatEntry` / `addAskmChatEntry`.
  This is a second message store that the timeline has to merge in, next to
  `Ask.forums` / `Askm.forum` (see `PROCESS_DATA_MODEL.md`: *"`chat` is a
  component of votes, not a forum"*).

### 1.2 Consent objects and their history

- **`Decision`**: `kind` (34 kinds, e.g. `archiveObject`, `editObject`,
  `saleClaim`, `stipendPledge`, `shiftSwap`, `name`, …), `targetKind`
  (`missionInProgress | openMission | openResource | resourceInProgress |
  matanot`), `vots` (`ComponentProjectsVots`: `what`, `why`, `order` = round,
  `zman` = when, `users_permissions_user`), the `votes` relation (`Vote`:
  `what`, `why`, `order`, `createdAt`), round components (`negodes`, `negom`,
  `negoarch`, `negostip`, `negopromo`), `negos`, `timegrama`, `forums`, and the
  `arch*` links (`archMesimabetahalich`, `archOpenMission`,
  `archMashabetahalich`, `archOpenMashaabim`, `archMatanot`, `archMember`,
  `archEndsMembership`). `Mesimabetahalich` points back through `decisions`
  and `archive_decisions`.
- **Pendm** (proposed mission): `users` (`ComponentProjectsPendmnego`, read
  with `what why order zman`), `nego` (versions), `diun`, `negopendmissions`,
  `timegrama`, `forums`, `acts`, `partofs`. **Pmash** is the same for
  resources: `users`, `negom`, `nego_mashes`, `diun`, `forums`.
- **Ask / Askm** (candidacy): `vots`, `chat`, `negopendmissions` /
  `nego_mashes`, `timegrama`, `lapsedAt`, `archived`, `partofs`. **Negopendmission
  / NegoMash** (counters): `ordern`, `proposedBy`, `isOriginal`, the terms
  (`noofhours`, `perhour`, `dates` / `price`, `hm`), `vots`, `createdAt`.
- **Finiapruval** (hours for approval): `noofhours`, `perhour`, `month`,
  `why`, `what` (files), `vots`, `timegrama`, `forum`, `timer`,
  `mesimabetahalich`, `partofs`, `isTimerSave`.
- **Timegrama** is the restime clock for all of them (`date`, `done`, plus a
  back-link to whichever object it times).
- The round engine for actions already exists: `addVote`, `counterDecision`,
  `counterOnAsk` / `candidateCounterOnAsk` / `acceptCounterOnAsk` (and the
  `Askm` twins), `finalizeAskAcceptance`, `counterFiniapruval`,
  `closeFiniapruval`, `counterObjectChange`, `counterSaleClaim`,
  `counterStipendTerms`, `counterDealEdit`, `counterRatsonProposal`. Lev
  already renders their cards: `src/lib/components/lev/cards/*`
  (`hachlata`, `pending`, `reqtojoin`, `fini`, `ArchiveObjectCard`,
  `StipendDecisionCard`, `DecisionCounter`, `VoteStatusDisplay`, …).

### 1.3 The work itself

- **Mesimabetahalich** (mission in progress): `acts`, `timers`, `activeTimer`,
  `finiapruvals`, `finnished_missions`, `forums`, `decisions`,
  `archive_decisions`, `open_missions` (back to its open offer → `pendm`,
  `asks`), `partofs`, `lifecycle`, `start`, `admaticedai`, `createdAt`.
  **Mashabetahalich** is the same for resources (`timers`, `maaps`,
  `quantity*`, `archive_decisions`, `pmash`, `partofs`, `lifecycle`).
- **Act**: `shem`, `des`, `status`, `naasa`, `myIshur`, `valiIshur`, `dateS`,
  `dateF`, `my`, `vali`, `forums`, `timers`, `pendm`, `open_mission`,
  `mesimabetahaliches`, `partofs`, `timegrama`, `createdAt`.
- **Timer**: `start`, `finnish`, `timers` (segments, `ComponentNewTimes`
  `{start, stop}`), `totalHours`, `saved`, `forApruve`, `appruved`, `saveText`,
  `saveLinks`, `saveFiles`, `isActive`, `votes`, `finiapruvals`.

### 1.4 Processes

- A process is a **`Partof`** row (`createProcess` → `91createPartof` + its
  main forum, subject `PROCESS::<id>::<name>`). `Partof` holds `acts`, `asks`,
  `askms`, `finiapruvals`, `forums`, `maaps`, `mashabetahaliches`,
  `mesimabetahaliches`, `open_missions`, `open_mashaabims`, `pendms`,
  `pmashes`, `matanots`, `ratson`, `sheirut_fulfillments`.
- `attachEntityToProcess` attaches an object, and MCP wraps it as
  `listRikmaProcessesTool` / `startProcessTool` / `attachToProcessTool`.
- **The lifecycle view already exists, as a page and not as a chat.**
  `src/lib/utils/reconstructChains.js` (pure, tested) rebuilds mission and
  resource chains. `src/lib/utils/processLifecycle.ts`
  (`groupVotesByRound`) groups rounds. `ProcessLifecycle.svelte`,
  `LifecycleStation.svelte`, `VoteRounds.svelte` and `TimersPanel.svelte`
  render "initial decision → open offer + join requests → execution (acts,
  timers per month) → finish approvals → archive". `objectTypes.js` maps
  every object type to its votes field, forum and vote page. The pages are
  `/moach/[projectId]/processes/[processId]`, `/chains/[chainId]` and
  `/object/[type]/[id]`.
- **Its loader is the thing the timeline must not copy.** Those pages read qid
  `processLifecycleData`, which is about 120 lines long and returns **the
  whole rikma** (all acts, pendms, open missions, …) with no pagination, on the
  client through `sendToSer`.

### 1.5 Logs and change signals

- **There is no general activity log.** `ConsentEvent` (`action`, `actor`,
  `subjectType`, `subjectId`, `payload`, `ts`, `stateRoot`) is the
  signed-chain mirror of PLAN_rikma_as_state_machine. It is written in
  **shadow mode** only, and only for the actions registered in
  `$lib/consent/specs/s2b` and the `addVote` / `createSale` call sites. It
  covers too few actions to drive a UI, and it is not meant to be the UI's
  source of truth.
- `RikmaEvent` is webinars and meetings, not an activity log.
- The notices layer (`src/lib/server/notices/*`, `getMyUpdates`) and the
  digest (`src/lib/server/digest/collect.ts`) already **derive** "what
  happened" from entity reads, with sentences resolved per reader language.
  That is the same pattern this plan uses.
- Realtime: `$lib/realtime/scopes.ts` (`scope(entity, id)`,
  `decisionScope(kind, id)`, `DECISION_KINDS = pendm, pmash, maap, decision,
  ask, askm, finiapruval, tosplit`), `rtKey`, and the moach adapter
  (`$lib/realtime/adapters/moach.ts`, `moachBaseKey`).

### 1.6 Moach shell

- `+layout.server.ts` runs one light qid (`getProjectBaseInfoWithAuth`) and the
  membership check. Each tab is its own route with its own loader.
- The tab groups are declared in `+layout.svelte`: `main · work · flows ·
  money · opps · votes`. A new tab needs a `moach.tour.group.*` /
  tab label in every locale.
- **The conversations entry already sits in the header, not in a tab.**
  `src/lib/components/moach/RikmaChatsButton.svelte` (mounted in
  `+layout.svelte`) is a dropdown. It lists **the rikma's general conversation
  first** (and calls `ensureProjectForum` the first time someone opens it),
  then **every thread of this rikma the member takes part in**: missions,
  acts, decisions, profit splits, processes, newest first. Each row links to
  `/forum/<id>`, and "all" links to `/forum?project=<pid>`. It loads only when
  opened, so it costs the moach tabs nothing. It calls `getUserForums` and
  filters by `projectId` **on the client**, so it reads every forum of every
  rikma the member belongs to (§5.1, §11).
- `ForumInboxList.svelte` gained the `channel` field, with the tag
  `common.forumInbox.rikmaChannel`.

---

## 2. Event model: derived at read time, zero new schema (decision)

**Decision: v1 derives the timeline from existing entities. It adds no event
log and no new content type.**

Why:

1. Every step we want to show already has a row or a component with a
   timestamp (§2.1).
2. A parallel log would need a write in each of ~200 actions. Those writes
   would drift, and the log would be empty for every rikma that existed
   before it. A derived view covers all history on day one.
3. The project already works this way: `reconstructChains`, the notices
   layer and the digest all derive.
4. The real append-only log will be the signed `ConsentEvent` chain once
   PLAN_rikma_as_state_machine moves from shadow to primary. The timeline
   builder is written against an internal `TimelineItem` type (§4), so its
   source can change later without touching the UI (§9, phase T6).

### 2.1 Where each timestamp comes from

| Event | Source | Time field |
|---|---|---|
| Mission proposed | `Pendm` | `createdAt` |
| Vote / sign on a proposal round | `Pendm.users[]` / `Decision.vots[]` / `Askm.vots[]` / `Finiapruval.vots[]` | `zman` (component); `order` = round |
| Vote via relation | `Vote` | `createdAt`; `order` |
| Counter version (another version) | `Negopendmission` / `NegoMash` / `Decision.nego*` | `createdAt` (rows); component rounds use the round's first `vots.zman` |
| Clock running / matured | `Timegrama` | `date` (deadline), `done`; `updatedAt` approximates the moment it matured |
| Open offer published | `OpenMission` / `OpenMashaabim` | `createdAt` |
| Candidacy | `Ask` / `Askm` | `createdAt`; `lapsedAt`; inline `chat[].zman` |
| Approval → work starts | `Mesimabetahalich` / `Mashabetahalich` | `createdAt`, `start` |
| Act | `Act` | `createdAt`, `dateS`, `dateF`; status flags without times |
| Timer session | `Timer` | `start`, `finnish`, `timers[].start/stop` |
| Hours submitted / decided | `Finiapruval` | `createdAt`; `vots[].zman`; `timegrama` |
| Finished / rate era | `FinnishedMission` | `createdAt`, `start`, `finish` |
| Archive / edit proposal | `Decision` (`kind: archiveObject / editObject`) | `createdAt`; `negoarch` rounds |
| Attached to a process | `Partof` relation | **no time** (see §2.2) |
| Message | `Message` | `when` |

### 2.2 What is missing, stated plainly

- **"When did this become approved"** is not stored as a timestamp. We infer
  it from the child's `createdAt` (pendm → open mission → mesimabetahalich),
  or from `timegrama.done` plus `updatedAt`. The card says "approved" without
  claiming silence or a vote unless the votes show which one it was. A
  timegrama that is `done` while the votes fall short of quorum reads
  "approved by silence".
- **Attach and detach to a process** have no time. v1 shows a "part of
  process X" chip on the thread header instead of an item in the stream. If
  the user wants it in the stream, phase T5 adds `attachedAt` on a
  `Partof` join component. That is the only schema candidate, and it is
  optional.
- **Act status changes** (`naasa`, `myIshur`, `valiIshur`) have no
  timestamps. v1 shows the act's current state as one card at `createdAt`,
  updated in place, and does not invent "done at" moments.
- **Edits of free text** (mission description) leave no history unless they
  went through `editObject`. Those are covered, because each has a Decision.
- **Who did a silent maturation**: nobody. That is the point, and the card
  says so.

If later phases need any of these, the fix is a narrow field on the owning
entity, not a general log.

---

## 3. Threads: what anchors a thread, and what is gathered into it

### 3.1 Anchors

A thread is keyed `{ kind, id }`:

| `kind` | Anchor entity | Lifetime covered |
|---|---|---|
| `mission` | the **chain** root: `pendm` id, or `openMission` id when there was no pendm (the same id `reconstructChains` uses) | proposal → open → in progress → finished / archived |
| `resource` | chain root: `pmash` id or `openMashaabim` id | proposal → open → provided → consumed / released |
| `decision` | `Decision` id (rikma-level kinds: name, playbook, splitRule, stipendProgram, …) | proposal → rounds → matured |
| `process` | `Partof` id | its own forum, plus a digest card for each attached object |
| `money` | `Haluka` / `Tosplit` / `Sale` with `saleClaim` | as in the lev pipeline (phase T4) |
| `customer` | `Sheirutpend` / `Sheirut` / `RatsonProposal` / `Lead` | phase T4 |
| `rikma` | the general forum (`RIKMA::<pid>`, live since 2026-12-13) | messages only in v1; see §6 |

**A mission is one thread across its stages, not three.** The chain root is
stable: a pendm becomes an open mission, which becomes a mesimabetahalich, and
the thread stays the same. The tags on the Design board (mission · decision ·
process · money · customer) are exactly these kinds.

### 3.2 Gathering (the "subject graph")

For a `mission` thread the server walks, with one or two qids:

```
pendm ─┬─ users[] (rounds), nego[], negopendmissions[], timegrama, forums[]
       └─ open_mission ─┬─ asks[] ─ vots[], chat[], negopendmissions[], forums[], timegrama
                        ├─ archive_decisions[]
                        └─ mesimabetahaliches[] ─┬─ acts[] (+ their forums)
                                                 ├─ timers[]
                                                 ├─ finiapruvals[] ─ vots[], forum, timegrama
                                                 ├─ finnished_missions[]
                                                 ├─ decisions[], archive_decisions[] (editObject/archiveObject)
                                                 ├─ forums[]
                                                 └─ partofs[]  → header chips
```

- **Messages**: the union of every forum met in the walk (pendm, ask, act,
  finiapruval, decision and mission forums). Each message keeps a small
  "from: candidacy of Dana" label, so the merged stream still says where a
  line was written. Replying in the merged view posts to **the forum of the
  card being replied to**, or to the mission's main forum by default.
  `ensureMissionForum` / `missionForumOf` now resolve that main forum
  stably (the oldest one). A mission that collected several forums before
  2026-12-13 still shows all of them in one stream. No forum is moved and
  none is merged in storage.
- **Inline candidacy chat** (`Ask.chat`, `Askm.chat`) is read as messages.
- **Resource** threads mirror this through `pmash → open_mashaabim → askms →
  mashabetahalich (timers, maaps, archive_decisions)`.
- **Process** threads show the process forum's messages, plus one *summary
  card* per attached object ("mission X · in progress · 12/20h"). The summary
  links to that object's own thread and does not inline its history. Inlining
  it would make a process thread load every child's history.

This walk is the same graph `reconstructChains` + `objectTypes.js` already
encode. The builder reuses their field knowledge. It does **not** reuse
`processLifecycleData`, because that qid reads the whole rikma.

---

## 4. Cards

One internal type, built on the server:

```ts
type TimelineItem = {
  key: string;            // `${type}:${id}:${sub}` — stable, used for dedupe + cursor tiebreak
  at: string;             // ISO time used for ordering (§2.1)
  type: CardType;         // below
  subject: { kind; id };  // the object the card is about (may be a child, e.g. one ask)
  actorId?: string;       // who did it; absent for silence/system
  data: …;                // the minimal fields for that card, never a raw Strapi blob
  open?: OpenState;       // present only while something can still be done (§7)
};
```

| Card | Built from | Shows | Inline actions (when `open`) |
|---|---|---|---|
| `message` | `Message`, `Ask.chat[]` | author, text (UGC via `<Translated>`), reply-to, source label | reply |
| `proposal` | `Pendm` / `Pmash` / `Decision` (round 0) | name, hours × rate / price, dates, proposer | approve · chat · another version |
| `round` | a counter version (`Negopendmission`, `NegoMash`, `nego*` component) | **diff against the previous round** ("10h instead of 8"), who proposed | approve · chat · another version |
| `signatures` | the `vots` of one round, folded | "3 of 5 signed · 2 waiting · clock ends in 2 days" (`VoteStatusDisplay` logic) | approve (if mine is missing) |
| `clock` | `Timegrama` | deadline countdown; when matured: "approved by silence" | — |
| `candidacy` | `Ask` / `Askm` | candidate, their terms, state (open / countered / accepted / lapsed / withdrawn) | approve · chat · another version; for the candidate: withdraw (own commitment) |
| `approved` | inferred transition (§2.2) | "work started · assigned to Dana · 20h at ₪X" | — |
| `act` | `Act` | name, who, status chips (done, approved by me/vali) | open act (claim / report use the existing act UI) |
| `timerSession` | `Timer` (folded **per day per member**) | "Dana logged 3.5h · saved: <saveText>" | — |
| `hours` | `Finiapruval` | hours × rate, month, why, files | approve · chat · another version (`counterFiniapruval`) |
| `finished` | `FinnishedMission` | total hours, rate era rows | — |
| `change` | `Decision` `editObject` / `archiveObject` | the proposed change, `mode: archive/keep`, settlement, `archEndsMembership` warning | approve · chat · another version (`counterObjectChange`) |
| `processLink` | `partofs` | chip in the thread header (v1), not a stream item | open process |

Rules:

- **Card components wrap the lev cards; they do not copy them.** The voting
  UI for each `kind` already exists (`hachlata`, `pending`, `reqtojoin`,
  `fini`, `ArchiveObjectCard`, `StipendDecisionCard`, `DecisionCounter`). The
  timeline adds a compact frame (`TimelineCard.svelte`) with a time,
  actor and source line, and mounts the same inner body in a `compact`
  variant. One rendering per kind across lev, the vote pages and the
  timeline.
- **Folding**: timer sessions fold per member per day. Signatures fold per
  round. A run of more than N system cards with no message between them
  collapses into "7 updates · show". This keeps a busy mission readable.
- **Diff, not dump**: a `round` card shows only what changed from the previous
  round, through a pure `diffRound(prev, next)` in `$lib/timeline/`, with tests.

---

## 5. Loading and pagination — each tab stays fast

### 5.1 Build on the existing list and thread page

**The list (T3) starts from what is live: `RikmaChatsButton` + `/forum?project=`.**
No new list UI and no new moach tab are needed. The changes are:

- **Filter on the server.** Give `getUserForums` an optional `projectId`
  parameter that narrows the read in the qid, instead of returning every
  rikma's forums and filtering on the client. With no `projectId` the
  behaviour stays as today (the global inbox). Both `RikmaChatsButton` and
  the `/forum` layout pass `projectId` when `?project=` is set.
- **Rows only, cheap.** The row keeps today's `ForumSummary` shape (kind,
  title, `channel`, `updatedAt`, last line) and adds `tag` (mission ·
  resource · decision · process · money · customer · rikma), `unread`
  (`ForumLastSeen`), and `waitingForMe`: an open consent item in the
  thread's subject where my signature is missing. That last flag comes from
  the same reads the votes tab badge already uses, joined by subject. The
  list never loads a timeline. Page it at 30 once a rikma has more threads
  than that.
- **Subjects with no forum yet.** An open proposal or candidacy nobody has
  chatted on has no forum, so today it is missing from the list. T3 adds it as
  a row whose first open calls the subject's `ensure*Forum`. This is the same
  lazy rule `ensureProjectForum` follows.

**The thread (T2) is the existing `/forum/[forumId]` page plus cards.** When
the forum resolves to a subject (a mission forum via `mesimabetahaliches`,
`pendms`, `asks`; a resource; a decision; a process via `partofs`), the
page's loader also calls
`getSubjectTimeline({ projectId, kind, id, before?, limit: 40 })` and
renders the merged stream. Every place that already links to a thread then
gets the timeline for free: the header button, the inbox, notifications, MCP
links. A forum with no subject (the rikma channel, a meeting) renders exactly
as today. On a wide screen the inbox and the thread sit side by side, as on
the Design board.

Nothing here touches the moach tabs. `+layout.server.ts` keeps its one base
read, the header button loads only when opened, and nothing reads
`processLifecycleData`. A moach-scoped route
(`/moach/[projectId]/chats/...`) stays an option only if the user wants the
conversations inside the moach shell (Q2).

### 5.2 Paging a derived stream backwards

The source rows are small per subject. A single mission rarely has more than
a few hundred items, while the messages can be many. So:

1. **Structure first, cheaply.** One qid reads the subject graph (§3.2) with
   **ids, timestamps and the few card fields only**: no message bodies, no
   avatars beyond `id`. This is bounded by the subject, not by the rikma.
2. **Messages by cursor.** A new qid, `timelineForumMessages($fids, $before,
   $limit)`, reads `messages(filters: { forum: { id: { in: $fids } },
   archived: { ne: true }, when: { lt: $before } }, sort: ["when:desc"],
   pagination: { limit: $limit })`. This adds the cursor that
   `103getForumThreadById` (500, asc) lacks, across all of the subject's
   forums at once.
3. **Merge on the server**: take the newest `limit` items from (structure
   items with `at < before`) ∪ (messages page), sorted by `at` desc then
   `key`. Return them oldest-first for display, with `nextBefore = at` of
   the oldest item returned plus its `key` as a tiebreak.
4. **Scroll up** asks for `before = nextBefore`. The structure read is cached
   per `(subject, version)` for the session, so paging re-reads only
   messages.
5. **Open item pin**: whatever is `open` (§7) is also returned in a separate
   `pinned` array, so "waiting for you" is visible at the top of the thread
   even when the open proposal is 300 messages back.

Budgets, enforced by a test on the builder with fixture graphs: one thread
page needs **≤ 2 Strapi round trips** (structure + messages). The list needs
**≤ 2**. No N+1 per card. Avatars are resolved from the member list the layout
already knows.

### 5.3 Live updates

The thread page already `depends()` on `rtKey('forum:<id>')` for its own
forum. With the timeline it also `depends()` on `rtKey('forum:<id>')` for
every other forum id in the subject. It also depends on `decisionScope(kind, id)` for each open consent
object and on `scope('mesimabetahalich', id)` (or the equivalent), so the
existing realtime bus (`bus.svelte.ts`) invalidates it when a vote, counter,
timer save or message touches the subject. On invalidation the client reads
only the **newest page** (`before = now`) and merges it by `key`. It never
reloads the history that is already scrolled.

---

## 6. The rikma-wide general thread (decided in part: it is live)

**Option A is built.** Since 2026-12-13 the rikma's general conversation
(`ensureProjectForum`, `RIKMA::<pid>`) is the pinned first row of
`RikmaChatsButton`, is titled with the rikma's name, notifies over the socket
only (`intent: 'ambient'`), and reaches absent members through the daily
digest. This plan does not change any of that. In the timeline the rikma
channel is a thread **with messages only** (no subject, so no cards), and
`/forum/[forumId]` renders it as today.

What is still open is the old option B, now as its own question (Q1):

- **B. Mirror rikma-level decisions into the general conversation.** Decisions
  with no object (`name`, `playbook`, `splitRule`, `look`,
  `restime`/`timtoM`, `stipendProgram`, …) would appear there as cards, which
  would make it the rikma's "town square". Each card is derived, so it adds no
  notification: the decision itself already notifies through its own action,
  and the channel stays `ambient`. Risks: noise, and the same decision shows
  in two threads (its own `decision` thread and the channel).
- **B′ (lighter).** Show one folded line per rikma-level decision in the
  channel ("a vote on the rikma's name is open · 2 days left"), linking to its
  `decision` thread. No inline actions there.
- **No mirror.** Rikma-level decisions live only in their own threads and on
  the votes tab.

Recommendation: **B′ in T4** behind a per-rikma setting, defaulting to on for
rikmas with up to ~10 members. Rikma-level decisions keep their own
`decision` threads in every option.

---

## 7. Authorization (Unified Action System + static authz)

- **Reads become actions, not raw qids from the client.** That means one new
  action, `getSubjectTimeline`, in `src/lib/server/actions/configs/`,
  registered in `registry.ts` with `access` for the static layer (`user`,
  `serviceAdmin`; API keys only if an MCP tool is added later). The list
  keeps using **`getUserForums`**. Its new optional `projectId` (§5.1) needs no
  `projectMember` rule, because the read stays scoped to the caller's own
  forums (`userCanAccessForum`) and the parameter only narrows it.
- **`authRules`** for `getSubjectTimeline`: `jwt` +
  `projectMember({ projectIdParam: 'projectId' })`.
  Beyond that, the builder must **check that the subject belongs to the rikma**
  (anchor's `project.id === projectId`) before it walks the graph. Otherwise a
  member of rikma A could read rikma B's mission by passing its id. This goes
  in a `custom` rule with a test.
- **Forums with outsiders.** Some forums in a subject's graph have
  participants who are not members, or are hidden from some members: a
  candidate's Ask forum (the candidate is not a member yet), customer forums
  (`sheirutpend`, `lead`), and `saleClaim`, which is **bilateral**. The
  builder filters every forum through the existing `forumAccess.ts`
  (`forumKind` + `forumParticipantIds`) for the reader, and drops cards whose
  subject the reader may not see. Example: a `saleClaim` Decision appears only
  to its two parties, exactly as on lev. **This filter is the main security
  property of the feature**, so it gets a test per `ForumKind`.
- **The rikma channel is not a subject.** `isRikmaForumSubject` forums
  return no cards, so the builder never walks a graph for them. Their
  visibility stays exactly as `forumAccess` defines it today.
- **qidsAccess**: the new read qids (`timelineMissionGraph`,
  `timelineResourceGraph`, `timelineForumMessages`, and the narrowed
  `104getUserForumSources` variant for one rikma) go
  in `qidsAccess.js` as `{ allow: ['serviceAdmin'] }`. Only the actions call
  them, with the service path, after the rules above. Then run `npm run
  validate:qids` and `npm run check:proxy`.
- **Writes are unchanged.** Inline actions call the **existing** actions
  (`addVote`, `counterDecision`, `counterOnAsk`, `candidateCounterOnAsk`,
  `acceptCounterOnAsk`, `counterFiniapruval`, `counterObjectChange`,
  `createChatMessage`, `withdrawCandidacy`, …), with their own `authRules`
  and notifications. The timeline adds no write action. The `open` state on a
  card only decides which buttons to *show*. The server stays the authority.

---

## 8. i18n, direction, terminology

- **Every string goes through `$t()`** in a new routed namespace, `timeline`
  (cards, folding, "approved by silence", diffs such as "{{newHours}}h
  instead of {{oldHours}}h"), added to `ROUTED` for the `/forum` routes only (and the moach
  routes only if Q2 brings a moach tab). Thread names and tags keep using the
  existing `common.forumInbox.*` keys (`rikmaChannel`,
  `rikmaChannelTitle`). Use
  `{{double}}` placeholders with names of at least two letters (`{{count}}`,
  never `{{n}}`). Run `npm run check:i18n`, `check:locales`, `check:script`,
  and add the new folders to `check:ui-hebrew` `ROOTS` when they are done.
- **Member text** (messages, mission names, `why`, act `des`) renders through
  `<Translated>` / `pageTranslations`. The timeline is a new UGC surface, so
  it needs a `SurfaceKey`, manifest rows in `src/lib/translation/fields.js`
  for any field not listed yet, and a `backfillSources.ts` walker that hashes
  exactly what the card renders. Messages are member-only and never crawled,
  so the walker may cover only mission/resource names and `descrip`. Messages
  translate on demand (`clientSurface` path). Decide this in T2, not
  afterwards.
- **Layout is logical**: `ms-/me-`, `start/end`, `text-start`. "Mine" bubbles
  sit at `end` and others at `start` in both directions. No `dir="rtl"` on any
  container. `dir="auto"` goes only on the message body. Time-forward arrows
  get `ltr:-scale-x-100`. `npm run check:dir` must stay green.
- **Terminology**: the group is a **rikma** in every locale (`רקמה`, `ريكما`,
  `рикма`, `里克玛`, …). The thread tag for a process is "process", never
  "project". `Rikmash` never appears.
- Dates and durations use the reader's `Intl` locale (`LOCALE_INFO`), and
  money uses `Money.svelte`.

---

## 9. Consent rules (CLAUDE.md "Consent & decisions")

- **No veto in the timeline.** An `open` card shows **approve · chat ·
  another version**. "Chat" focuses the composer on that card (reply-to), or
  opens the consensus site for a deep discussion. "Another version" opens the
  existing counter form for that kind (`DecisionCounter`, the Ask counter
  drawer, the finiapruval counter). Wanting nothing to change is the "keep
  it as it is" version.
- **The only "no" is on the reader's own commitment.** The candidate sees
  "withdraw" on their own candidacy (`withdrawCandidacy`). An assignee sees
  "decline" on an open mission offered to them (`declineOpenMission`).
  Nothing else gets a reject button. The one outsider exception
  (`$lib/nego/outsiderNo`: the rikma may decline a candidate or customer
  request **while no member has backed it**) appears exactly as the server
  allows it today (`declineMissionRequest`, `declineAskmRequest`,
  `rejectSheirutpend`). The card asks the server; it never decides by itself.
  `npm run check:no-veto` must stay green, and the plan adds no `reject*` /
  `decline*` action.
- **Silence is consent, at the rikma's pace.** Every open card shows its clock
  (`Timegrama.date` from the rikma's `restime`) and the version that silence
  will approve: "if nobody answers by Thursday, *10h at ₪120* is approved".
  When it matures, the card reads "approved by silence". A counter card
  states that it resets the clock.
- **Bilateral kinds stay bilateral** (`saleClaim`, `stipendPledge` with
  `(k−α)=0`). Only the parties see them (§7).
- **Customer co-signing** (C-19): a candidacy on a deal's BOM line shows the
  customers' signatures among the required ones. Silence is not her yes, so
  the card never says "approved by silence" for her part.

---

## 10. Phases

Already done outside this plan (2d43ff92, 2026-12-13): the general
conversation in the UI (old §6 option A), `RikmaChatsButton`, `/forum?project=`,
socket-only notices plus the digest count for the rikma channel, and a stable
main thread per mission (`ensureMissionForum` + `missionForumOf`).

| Phase | Scope | Done when |
|---|---|---|
| **T0** | Pure core in `$lib/timeline/`: `TimelineItem`, `buildMissionTimeline(graph)`, `buildResourceTimeline`, `diffRound`, folding, cursor merge. Fixtures from real-shaped graphs. **No UI.** | Unit + property tests (fast-check: paging any graph in any page size yields every item exactly once, in order) |
| **T1** | Read side: qids (`timelineMissionGraph`, `timelineForumMessages`) + action `getSubjectTimeline` with the authz of §7 and the per-`ForumKind` visibility tests; a `forumSubjectOf(forum)` resolver (forum → `{kind, id}` or none, the rikma channel → none) | `validate:qids`, `check:proxy`, action tests; round-trip budget test |
| **T2** | Cards on the **existing** `/forum/[forumId]` page for **mission** forums: read-only cards, the existing composer (`createChatMessage`, reply goes to the card's forum, else the main one), scroll back by cursor instead of the 500-message read, realtime newest-page refresh, `timeline` namespace in 7 locales, UGC surface decision | Two-member QA on a mission with rounds, asks, timers, finiapruval, opened from `RikmaChatsButton` |
| **T3** | The list, extending `RikmaChatsButton` and `/forum?project=`: `getUserForums({ projectId })` filtered on the server, `tag` / `unread` / `waitingForMe` on each row, rows for open subjects that have no forum yet (lazy `ensure*Forum`) | The dropdown reads one rikma only; ≤ 2 round trips on a rikma with 100+ forums |
| **T4** | **Inline actions** (approve · chat · another version) by mounting the lev card bodies; resource, decision, process threads; then money and customer kinds; §6 option B′ if chosen | `check:no-veto` green; QA: counter from the timeline = counter from lev |
| **T5** | Optional: `attachedAt` for process links, act status times, full option B of §6 | Only if the user asks for them after T4 |
| **T6** | Optional, long-term: read structure from the signed `ConsentEvent` chain once it is primary; the derived builder stays as a fallback | Same `TimelineItem` output, both sources compared in tests |

T0–T2 is the smallest useful slice, and it ships through an entry point
members already use. T3 can also run before T2, because its server filter is
useful on its own. T4 is where the Design board's inline consent card
becomes real.

---

## 11. Risks

1. **Visibility leaks across forums.** Merging forums is the feature, and
   also its main risk (§7). Mitigation: one visibility function
   (`forumAccess.ts`), tested per kind, applied before merging, never
   in the component.
2. **A heavy subject.** A recurring mission over years has thousands of timer
   rows and finiapruvals. Mitigation: timers fold per day in the qid
   (`pagination` + a date window on the structure read when the subject is
   old), and the structure read itself pages by `createdAt` for `timers` and
   `finiapruvals` once they pass a threshold.
3. **Inferred moments are wrong.** "Approved at" is inferred. Mitigation: the
   card wording never claims more than the data shows (§2.2), with tests on
   the wording rules.
4. **Two message stores** (`Forum.messages` and `Ask.chat`). Mitigation: read
   both in v1. Separately, consider migrating `Ask.chat` writes to the Ask
   forum as a follow-up (out of scope here).
5. **Duplicated UI.** If timeline cards re-implement voting, the lev, vote
   and timeline pages will drift apart. Mitigation: mount the same bodies
   (§4).
6. **Slow first paint on the moach tab.** Mitigation: the conversations
   entry is a header dropdown that loads on open, the list is rows-only
   (§5.1), and nothing reads `processLifecycleData`.
7. **The list reads every rikma.** Today `RikmaChatsButton` calls
   `getUserForums`, which reads all of the member's forums in all rikmas, and
   filters on the client. For a member of many busy rikmas that is the
   slowest read of the feature. Mitigation: the server-side `projectId`
   filter in T3, and a check that `104getUserForumSources` returns only the
   last message per forum, not whole threads.
8. **Mission threads from before the fix.** Missions that collected several
   forums before 2026-12-13 would split their history if only the main forum
   were read. Mitigation: the timeline reads every forum of the subject
   (§3.2).
9. **Noise.** A thread with 200 system cards and 5 messages is unreadable.
   Mitigation: folding, plus a "messages only" toggle on the thread.

---

## 12. Open questions for the user

- **Q1.** The general conversation is live (old option A). Should rikma-level
  decisions show up in it: full cards (B), one folded line each linking to
  the decision thread (B′, recommended), or not at all (§6)?
- **Q2.** Is `/forum/[forumId]` the timeline's home (recommended, §5.1: every
  existing link gets it), or should the conversations also live inside the
  moach shell as a tab (`/moach/[projectId]/chats/...`)?
- **Q3.** Should a process thread inline its children's histories (heavy), or
  show one summary card per child (recommended, §3.2)?
- **Q4.** Should replies in a merged mission thread go to the main mission
  forum, or to the forum of the card being replied to (recommended:
  replied-to card, else main)?
- **Q5.** Should candidates who are not members yet see the mission thread,
  limited to their own Ask, or only their Ask forum as today?
- **Q6.** Do timer sessions belong in the stream at all, or only the hour
  approvals (finiapruval) plus a running total in the header?
- **Q7.** Is "attached to process X at <time>" worth the one optional field
  (`attachedAt`, T5)?
- **Q8.** Should `RikmaChatsButton` list open subjects that have no
  conversation yet (an open proposal nobody has chatted on), so it shows
  everything waiting for the member and not only existing threads (T3)?
