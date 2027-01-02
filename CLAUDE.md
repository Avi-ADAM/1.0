# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

This file is read automatically by Claude Code (and other agents that honour
`CLAUDE.md`). Read [`AGENTS.md`](./AGENTS.md) too — it holds the project config,
the Unified Action System, and the Svelte MCP workflow.

---

## Commands

SvelteKit + Svelte 5 app, npm, Node 22.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server (`vite dev --host`). |
| `npm run build` | Production build (adapter chosen by env). |
| `npm run check` | `svelte-kit sync` + `svelte-check` against `jsconfig.json` — the typecheck. |
| `npm test` | Vitest, single run. |
| `npm run test:watch` | Vitest watch mode. |
| `npx vitest run path/to/file.test.ts` | Run **one** test file. |
| `npx vitest run -t "name"` | Run tests matching a name. |
| `npm run types:update` | Regenerate GraphQL types after schema changes (`codegen` + `types:extract` + `data:model`). |
| `npm run check:data-model` | Fails when our own engine's model (`src/lib/dataLayer/model.generated.json`) is behind the Strapi repo; `npm run data:model` rebuilds it. |
| `npm run validate:qids` | Validate every qid in `qids.js` against the Strapi schema. |
| `npm run check:proxy` | Proxy-security lint (see `docs/done/PLAN_PROXY_SECURITY.md`). |
| `npm run check:i18n` | Verifies every `$t('ns.…')` is reachable on the routes that use it (see i18n section). |
| `npm run check:script` | Flags words that mix alphabets (a Cyrillic `г` inside a Hebrew word, …). |
| `npm run check:translatable` | Verifies the UGC translation manifest (`src/lib/translation/fields.js`) against the generated Strapi schema. |
| `npm run check:ui-hebrew` | Fails on Hebrew typed straight into `.svelte` markup on the screens localised so far (see i18n section). |
| `npm run check:dir` | Fails on direction-bound layout (`dir="rtl"`, `ml-`/`text-right`, `margin-left:`) anywhere in `src/` — layout is logical start/end, direction comes from `<html dir>` (see i18n section). |
| `npm run check:locales` | Fails on a hand-written list of every locale (derive it from `src/lib/i18n/locales.js`), a translations folder/namespace/key out of step with `en`, or a locale missing from the rikma table below. |
| `npm run check:titles -- [base]` | Fetches every static sitemap page in every locale from a running site and reports homepage-fallback, untranslated and duplicate `<title>`s. |
| `npm run check:no-veto` | Fails on a new `what: false` vote or a new `reject*`/`decline*` action — a "no" is allowed only on the speaker's own commitment (see "Consent & decisions"). |

Tests are colocated (`*.test.ts` / `*.integration.test.ts` / `*.pbt.test.ts`
property-based via fast-check) and run on the `happy-dom`/`jsdom` environment.
There is no separate lint script — `npm run check` is the gate.

**Plans live in `docs/`, sorted by implementation state** — `docs/done/`,
`docs/inprogress/` (partly built, or built and awaiting deploy), `docs/tbd/`;
evergreen how-to guides stay at `docs/` root. `docs/README.md` is the index. A
new plan starts in `tbd/`; when its state changes, `git mv` it and update every
`docs/<folder>/NAME.md` reference to it.

## Architecture — request & data flow

The browser never talks to Strapi directly. Two server proxies front the
**Strapi** backend (GraphQL), and both now pass through a shared static
authorization layer.

**1. `/api/send` — the QIDS proxy** (`src/routes/api/send/+server.js`)
- The client calls it with a `queId` naming a **pre-vetted** query from
  `src/routes/api/send/qids.js` (the whitelist — raw GraphQL is dev-only).
- Client helpers live in `src/lib/send/`: `sendTo.svelte` (cookie/JWT path),
  `sendToSer.js` / `sendToSerTyped.ts` (service path), `canI.js` (permission
  introspection against `/api/permissions`).
- `isSer:true` requests get the admin/service token, but **only** when the
  request also carries the internal secret (`isInternalRequest`) injected by
  `handleFetch`. A client cannot forge it.

**2. `/api/action` + `/api/v1/actions` — the Unified Action System**
(`src/lib/server/actions/`) — the required path for all **writes** / server-side
operations. Flow: Validation → Authorization → Execution → Notifications →
structured result. Actions are defined in `src/lib/server/actions/configs/`
(~140 configs, one per action) and registered via `registry.ts`. Execute with:
```typescript
import { actionService } from '$lib/server/actions/index.js';
const result = await actionService.executeAction('actionKey', params, context);
```

**Authorization is two-layered** (`src/lib/server/authz/`, see
`docs/done/PLAN_API_PERMISSIONS.md`):
- **Static** — principal-kind × operation, answered synchronously from manifests
  (`qidsAccess.js` for qids, `ActionConfig.access` for actions). Gated by
  `AUTHZ_MODE` env: `off` / `log` (shadow-only) / `enforce` (**default** — an
  unset env blocks unauthorized kind×op pairs). API-key traffic is **always**
  enforced. This layer also powers `/api/permissions`.
- **Entity-level** — ownership/membership rules in the action's `authRules`
  (`jwt`, `self`, `projectMember`, `sheirutCustomer`, `sheirutpendRequester`,
  `forumParticipant`, `or`, `custom`) and inline guards in `/api/send`,
  evaluated at execution. When these exist the static answer is `conditional`,
  not `allowed`. The `self` rule verifies a target-user param equals the
  authenticated `context.userId` (from the cookie), so a client cannot act on
  another user's behalf.

**A rikma's tools are plugins** (`src/lib/plugins/`, `docs/inprogress/PLAN_PLUGINS.md`).
A *store* plugin (`store` in its manifest, `byDefault: 'off'`) is code in this repo
that a rikma adds from `/plugins` by decision; its records go through
`src/lib/server/plugins/hosted.ts` (rows of `plugin-record`), never a collection,
qid or action of its own. Writing one: `docs/HOWTO_ADD_PLUGIN.md`.
What a plugin, a tool in its frame or a connected site asks the rikma is a
`Decision` of kind `question` (`src/lib/decision/question.ts`): fields the members
can counter, and the result goes back through `onDecision`, `/api/v1/r/<rikma>/decisions`
or a webhook. Code outside 1lev1 signs for nobody: until a first member approves,
silence completes nothing. A member brings one by choice with `bringToConsent`
(`/moach/<id>/votes/bring`, `docs/inprogress/PLAN_BRING_TO_CONSENT.md`). Connecting a site: `docs/HOWTO_CONNECT_SITE.md`; the
prompts developers copy into their agent are `src/lib/plugins/agentPrompts.ts`, and
a change to the contract changes all three.

**The living wish** (`/plan/<key>`, "what it takes", `docs/inprogress/PLAN_LIVING_WISH.md`) is a
breakdown others complete by its link: an `assistant-session` of kind `wish` with `state.plan`. It is an
*estimate, never a quote*. The person's own agent does the thinking over MCP
(`src/mastra/tools/wishPlanTools.ts`, no account needed); who may read, offer and edit is decided only in
`src/lib/server/wishPlan/store.ts`, and `planView` (`src/lib/wishPlan/view.ts`) is the only way out of its
state — an offer's words and contact are the owner's alone. What a visitor sends (an answer or a change to a
row) waits until the owner puts it in: no votes, and setting aside tells nobody. The talk beside a row is read by
everyone with the link. An editor the owner chose changes rows through a personal link, and nothing else.
`/plan/new` is only the landing page: the work starts in the concierge ("plan it together" → `planForWish`), and its owner
works on the board inside `/concierge/<id>` (`home` on the opened plan); `/plan/<key>` is for the people it was sent to.
A plan is the working stage of a wish in the concierge, and the two hold **one list**: the wish has every row
of the chosen way, and `ai_meta.plan` marks by position the rows someone already does (`src/lib/wishPlan/link.ts`).
Whatever looks for people skips `heldRows(aiMeta)`. A plan edit writes the wish through `saveWishFromPlan`; code that
rewrites a wish's rows calls `planFollowsWish`, and code that rewrites its `ai_meta` keeps the mark (`keepMark`, `freshAiMeta`).

**Several people paying for one thing** (`docs/inprogress/PLAN_GROUP_BUYERS.md`): each payer is a `ratson-share` row, never
another owner of the wish, and signs a version of it with their own ceiling. Every road from a wish to a provider, and
its closing, passes `requirePayers` (`src/lib/server/wish/payers.ts`), and so must a new one; code that changes what was
signed calls `signaturesFollow`. An answer to a provider (approve, counter, silence) goes through `passBuyers`
(`src/lib/server/wish/buyersSide.ts`): inside what was signed it goes out at once, outside it is held and the provider
is told nothing until the signatures cover it. A deal can have several customers: each owes only their own part (`payerShares.ts`), and
who is a customer is `isSheirutCustomer`, never "the one who sent the request" or `users_permissions_users.data[0]`.

**Strapi is on its way out** (`docs/inprogress/PLAN_OWN_DATA_LAYER.md`). `src/lib/dataLayer/` is our
own read engine for the same GraphQL queries, on the same tables; with `DATA_DB_URL` set it runs in
**shadow** (`src/lib/server/dataLayer/`): Strapi answers, the engine is asked after it, and
differences are logged by place, never by value. Off: `DATA_ENGINE=off`. A new content-type needs a
class in `classes.ts` (who may hold a copy of it); a test fails without one.
Every part has its own switch, read in the server's `fetch` so no caller knows which side answered:
`DATA_ENGINE=own` (reads), `DATA_WRITES=shadow|own` (the write door, with a line in `own.audit` for every row)
and `AUTH_ENGINE=shadow|own` (`src/lib/server/auth/`: sessions, passkeys, passwords). So **a new write goes
through GraphQL, never Strapi's REST**, which the door does not see. A member's device keeps the rows of one
question (`LEDGER_QUERY`, `/moach/<id>/ledger`, `src/lib/device/`; off: `DEVICE_DB=off`): what the question
reads is what the device may hold.

**What is published is read by an AI right after it is written** (`docs/inprogress/PLAN_PUBLISH_SCAN.md`,
`src/lib/server/report/published.ts`, on the server's `fetch`): severe is hidden until a person decides, a doubt only
tells the team. A new public content type needs a row in `WATCHED` and in `SPECS` (`report/items.ts`), and `isHeld`
asked wherever it is listed or opened. Off: `PUBLISH_SCAN=off`; needs `CONTENT_REPORTS=on` and `REPORT_AI_KEY`.

**All mail leaves in one slow line** (`src/lib/server/mailQueue.ts`): one a minute for the whole site, with a cap for the hour
and the day, kept in the Postgres all its copies share. Send only with `sendMailSafe` (`ok` means it was taken, not that it left);
`urgent` for a mail somebody waits for, `goodForMs` for one that expires. A block stops the line and tells the team
(`mailAlarm.ts`). Off: `MAIL_QUEUE=off`. Who carries it is `MAIL_OWN` (`off` = Zoho, `notices`, `all` = our own Stalwart,
`docs/inprogress/PLAN_OWN_MAIL.md`); what a recipient's server refuses comes back later, to `/api/mail/bounce`.

**Server→Strapi fetch** is globally patched in `hooks.server.js` to stamp the
`x-strapi-gate` secret (nginx blocks ungated requests) and CORS for the
`api.1lev1.com` instance. Use `STRAPI_URL` from `src/lib/server/strapiUrl.js` in
server code — never `import.meta.env.VITE_URL`.

**SvelteKit 3** (since 2026-12-23). There is no `svelte.config.js`: the options are in
`kit.config.js`, shared by `vite.config.js` and `vitest.config.js`. An environment variable
read through `$env/dynamic/*` must be declared in `src/env.ts` — an undeclared one reads
`undefined` with no error (`envDeclared.test.ts` catches it). A `redirect` that leaves this
origin needs `{ external: true }`, and `goto` rejects an address with no page behind it:
use `goToPath` (`$lib/func/goToPath`) for one that came from data. Files named `server.*`
or `remote.*` are reserved. A module that opens a native handle on import (a database)
must not do so while `building` — see `src/mastra/lib/storage.ts`.

**Route groups** under `src/routes/`: `(reg)` = registered-user-only pages
(`lev`, `moach`, `hub`, `me`, `onboard`, …); `(regandnon)` = public/mixed
(`project`, `user`, `consensus`, `meeting`, …). `src/routes/api/` holds all
server endpoints.

---

## 🔑 Backend types live in `generated` folders — always look there first

The backend is **Strapi**, consumed over **GraphQL / QIDS**. Do **not** guess the
shape of a Strapi entity, a GraphQL response, or a component. The generated,
authoritative type sources are:

| Folder / file | What it contains | Use it when |
|---|---|---|
| **`src/generated/STRAPI_SCHEMA_REFERENCE.md`** | Human-readable dump of every Strapi content-type, component and field. | You need to know which fields an entity has (Sale, Tosplit, Haluka, Sheirut, User…). |
| **`src/generated/graphql.ts`** | Generated GraphQL operation & result types (graphql-codegen). | Typing a query/mutation result or variables. |
| **`src/generated/index.ts`** | Barrel re-exporting the generated types. | Importing generated types from app code. |
| **`src/lib/generated/contentTypes.d.ts`** | Strapi content-type TS declarations. | Strongly typing an entity attribute object. |
| **`src/lib/generated/components.d.ts`** | Strapi component (repeatable/embedded) declarations. | Typing components like `projects.hervachti`. |

Regenerate with `npm run types:update` (`codegen` + `types:extract`). GraphQL
query ids ("QIDS") live in `src/routes/api/send/qids.js`.

> **Parent/orchestrator agents:** when you spawn a sub-agent that will touch
> backend data, point it at `src/generated/` and `src/lib/generated/` so it reads
> real types instead of inventing them.

---

## i18n — `$t()` + JSON namespaces

All UI text lives in `src/lib/translations/<locale>/<namespace>.json` (he, en,
ar, ru, es, fr, zh, hi, ja) and is read with `$t('namespace.key')`. A `{ he: …, en: … }` object
inside a component is a regression — the only correct multi-locale objects are
the ones indexed by the *recipient's* language (server notification payloads,
action configs, `src/lib/components/mail/*`), which `$t()` cannot express.

**The locales themselves come from one registry, `src/lib/i18n/locales.js`**
(`CODES`, the `Locale` type, `isLocale`, `LOCALE_INFO` with direction, BCP-47,
Intl locale and what Strapi can store). Never write a locale list by hand —
derive it; `npm run check:locales` fails otherwise. Adding a language:
`docs/HOWTO_ADD_LOCALE.md`; SEO and order: `docs/inprogress/PLAN_MULTILINGUAL_SEO.md`.
A language variant of a page is `?lang=xx`: hooks stamp internal links with it
(`$lib/i18n/href.js`) and remember it in the `lang` cookie, and a member-written
page's untranslated variant is `noindex` (`$lib/server/seo/ugcIndex.js` — call
`markTranslated` in a new UGC loader that reads the cache).

**On the server, `t` / `locale` are one instance shared by every concurrent
request**, and `locale.set()` takes effect only when *some* load resolves. A
page render is safe because the root layout `forceSet`s the request's locale on
its first line (the render is synchronous). Server code that looks a string up
after any `await` — an endpoint, a job — uses `translatorFor(lang)` from
`$lib/translations`, never `t.get` / `get(t)`; otherwise it can answer in
another caller's language.

The loader table in `src/lib/translations/index.js` is **generated** from
`routes.js`: every locale gets the same namespace list and the same route gate.
Most namespaces load globally; the ones in `ROUTED` are fetched only on the
routes listed there.

> Four ways `$t()` silently renders **nothing** — no warning, no crash, and both
> `svelte-check` and key-parity checks pass:
> 1. the namespace isn't loaded on the current route (the key does exist in the
>    JSON — it was just never fetched);
> 2. the store is used as a dictionary, `t[key]` / `t.foo`, which is what a
>    deleted `const t = { he: …, en: … }` leaves behind when its lookups stay;
> 3. a placeholder written `{name}` — the default parser only substitutes
>    `{{name}}`, so the user reads the placeholder itself;
> 4. a placeholder name shorter than two characters. `{{n}}` cannot be matched
>    by the parser's key regex, so it resolves to the empty default. Use
>    `{{count}}`.
>
> `npm run check:i18n` catches all four. Run it after moving a component between
> routes, after removing an inline dictionary, or after adding an interpolation.
> The checker also understands `get(t)('ns.…')` in plain `.js` / `<script>`,
> which is how the `ask` namespace is really called.
>
> A fifth failure has no key to check at all: text typed straight into the
> template. `npm run check:ui-hebrew` reads the markup half of the screens
> localised in `docs/done/PLAN_EN_READINESS.md` and fails on Hebrew left
> there. Add a screen to its `ROOTS` when you finish localising it, so it stays
> clean; a single finished component in a folder that is not clean yet goes in
> `FILES`. It now covers 289 components in 35 roots plus twelve
> single files.

**Direction is not text.** The text goes through `$t()`; the layout direction
comes from `<html dir>` alone, set by the server from the locale (`dirOf` in
`src/lib/translations/dir.js`) — `he`/`ar` RTL, `en`/`es`/`fr`/`ru`/`zh`/`hi`/`ja` LTR. So a
component never writes `dir="rtl"`, and styles only in logical terms:
`ms-/me-/ps-/pe-`, `start-/end-`, `text-start/end`, `rounded-s/e`,
`margin-inline-start`, `inset-inline-end`, `text-align: start`. A forward arrow
written for Hebrew (`←`) gets `ltr:-scale-x-100`. `dir="auto"` goes only on the
element holding a member's text, never on a container; `dir="ltr"` stays on
URLs, emails, code. A deliberate exception carries a `dir-ok: <why>` comment.
Inside a `dir="ltr"` subtree (the coin view, code blocks) `start` is left even in
Hebrew, so physical styling there is correct and stays. A ternary that already
branches on `$isRtl`/`$locale` collapses to one logical value instead of being
converted on both sides. `npm run check:dir` holds the whole site to this
(`docs/done/PLAN_LTR_LAYOUT.md`); charts, mail and the deliberately-Hebrew
screens are in its `SKIP`.

Interpolation is `$t('ns.key', { count })` against `"… {{count}} …"`. A few
older call sites substitute by hand instead — `$t(k).replace('{restime}', v)` —
and the checker allows a single-brace placeholder when a matching `.replace()`
exists.

Hebrew, Arabic and Cyrillic have look-alike letters, and a bad bulk edit leaves
one alphabet's glyph inside another's word (`מפгש`, `ליוوي`, `pתוח`). It renders
as garbage and reorders the RTL run, and no other check sees it —
`npm run check:script` does.

### T3 — translating what *members* wrote

`$t()` covers the platform's own words. Text **members** typed — project names
and descriptions, mission `descrip`, bios, product names — is a separate layer
with its own machinery in `src/lib/translation/` (pure) and
`src/lib/server/translation/` (the cache read, the engine, the governor, the
backfill). See `docs/inprogress/PLAN_UGC_TRANSLATION.md`; P0–P3 are in and P4 covers
the public directories and their entity pages (missions, resources, rikmot,
products) and the `/demand` map. A page reads its loader's payload through `pageTranslations`
(`src/lib/translation/pageTranslations.svelte.ts`) — never by hand.
A page with no loader (the lev feed) gets the same payload from
`clientSurface` → `/api/translate/lookup` (§20), and its policy of what to look
up lives in one builder (`levGroups`).

**The whole thing is off unless the env says otherwise**, so the default
behaviour is still "every string renders as the author wrote it". Three
switches, and they are independent on purpose: `TRANSLATE_SURFACES` decides
which surfaces read the cache at all, `TRANSLATE_WRITE` (+ a Gemini key)
decides whether anything may be *bought*, and `TRANSLATE_STATE_DIR` is where
the quota counter, the backfill cursor and the guest demand log live. A page
that is not translated almost always means "nobody has paid for these strings
yet", not a bug — `npx tsx src/lib/jobs/backfill-translations.ts --status`
says which.

- What may be translated at all is the manifest, `src/lib/translation/fields.js` —
  never a decision at a call site. `npm run check:translatable` holds it to the
  generated Strapi schema.
- The cache is **content-addressed** (`hashSource(normalizeForHash(text))`), so
  editing the source misses the cache and the stale row is simply never looked
  up again. There is no invalidation code, deliberately.
- Rendering goes through `<Translated>`, which always states that a translation
  is a translation and always keeps the original one tap away.
- A guest can never fill the cache — no account means the `onDemand` default,
  and only `always` readers warm, deliberately, because an anonymous public
  page is what a crawler walks. The cache is filled *before* they arrive, by
  `/api/cron/translate-backfill` on a daily clock. So a new public surface is
  not finished when its loader reads the cache: it also needs a row in
  `src/lib/server/translation/backfillSources.ts`, or nothing will ever fill it
  (a test fails for any `SurfaceKey` no walker feeds).
- Whatever a surface renders is what the backfill must hash, **byte for byte**
  — a card shows a 220-char excerpt, its page shows the whole flattened
  description, and those are two different rows. A walker that flattens text
  even slightly differently from its loader spends the entire quota on rows no
  page can look up, and nothing errors: every page just renders source.
- An `identity` row (source language = reader's language) is a cache **hit**
  but **not a translation**. `isRealTranslation` in `src/lib/translation/hits.js`
  is the only predicate for that distinction — `!!hit.text` is the bug.
- A rikma's **name** is a brand or a description, judged name by name (§21): the
  manifest asks in mode `name`, the engine answers, and the row's `mode` keeps it
  (`transliterate` = brand: shown as written, its sound small beside it). A name has its
  own hash, `hashFor(text, 'name')`; read it through `hitFor` / `<Translated>`. What the rikma itself said
  (`Project.nameKind`, a `Decision` like a rename) comes before the engine, in `withNameKinds` alone — never in a loader.
- The inverse regression to watch for: routing **UI** text through this to avoid
  adding a JSON key. `$t()` stays the only path for anything the platform says.
- The shared catalog (skills, roles, work-ways, values, resource templates) rides the same cache in
  **every language, `he` and `en` included** (§19). A row is stored as it was
  typed; that name is the source and the fallback. Show one with
  `vocabLabel(row, field, lang)` (or `vocabName(name, lang)`) from
  `$lib/translation/vocab.svelte.ts`, lead a chip back to its row with
  `findVocabRow`, and never read `localizations` for it. A public page's loader
  sends `vocab: await vocabFor(...)` and the page calls `primeVocab`. Reviewed
  names live in `src/lib/server/translation/vocabReviewed.json`.
- **What the site renders ≠ what Strapi can store.** `text-translation`'s
  `srcLang`/`tgtLang` and `User.lang` are GraphQL enums, and an enum rejects
  the *whole* request. `src/lib/translation/storable.ts` is the one list of
  what can be stored: every cache path gates on `isCacheLocale` (a reader whose
  locale is missing reads the surface as off), `updateUserBasic` saves `lang`
  only from `PROFILE_LANGS`, and `profileLangFor` keeps such a device from
  being reset to an older saved language. Never write a locale list into a
  cache or profile write path — use these. A new locale: backend enums first,
  `npm run types:update`, then `storable.ts` (`storable.test.ts` fails in
  between). `zh` went through this on 2026-12-07
  (`docs/done/PLAN_ZH_LOCALE.md`), `fr` on 2026-12-09
  (`docs/done/PLAN_FR_LOCALE.md`). `ja` shares Han with `zh`; `detect.ts` tells them apart by kana.

## Terminology — the group is a **rikma**, in every language

A rikma (Hebrew `רקמה`: biological tissue, and also embroidery/weave) is the
consensual partnership the whole platform is built around. It has exactly **one**
name in user-facing text, in all nine locales — the transliteration:

| he | en | es | fr | ar | ru | zh | hi | ja |
|---|---|---|---|---|---|---|---|---|
| `רקמה` / `רקמות` | `rikma` / `rikmas` | `rikma` / `rikmas` | `rikma` / `rikmas` | `ريكما` / `ريكمات` | `рикма` / `рикмы` | `里克玛` | `रिक्मा` / `रिक्माएँ` | `リクマ` |

- **Hebrew spelling is `רקמה`, never `ריקמה`.** Per the Academy, an *i* vowel before
  a letter with shva nach takes no yud (the `שִׂמְחָה` pattern). The yud spelling was
  once dominant here and was normalised away — don't reintroduce it.
- **English `rikma` is a common noun**, lowercase like *kibbutz* (`a rikma`,
  `the rikma's clock`); capitalised only sentence- or label-initially.
- **Grammatical gender:** feminine in every language that marks it — `la rikma`
  (never `el rikma`; in French `la rikma`, `une rikma`), `الريكما … تفعل`, `рикма` declines as a feminine 1st-declension
  noun (`рикмы / рикме / рикму / рикмой`, pl. `рикмы / рикм / рикмам / рикмами`).
  Chinese marks neither gender nor number: `里克玛` is singular and plural alike
  (`这个里克玛`, `三个里克玛`, `所有里克玛`). Hindi `रिक्मा` is feminine (`नई रिक्मा`,
  `रिक्मा की घड़ी`, `रिक्मा बनती है`), plural `रिक्माएँ`, oblique plural `रिक्माओं`.
  Japanese, like Chinese, marks neither: `このリクマ`, `3つのリクマ`, `すべてのリクマ`.
- **These are retired — never reintroduce any of them:** `FreeMate`/`FreeMates`
  (it named *people*, and read as a plural for a singular group), `weave`,
  `tissue`, `tejido`, `tissu`, `tissage`, `نسيج`, `شبكة`, `نسائج`, `ткань`, `плетение`, `переплетение`,
  as the group's name in `zh`, `组织` / `编织`, and in `hi`, `ऊतक`, `बुनाई`, `कढ़ाई`, `जाल`, and in `ja`, `組織`, `織物`, `刺繍`, `組合` (`组织` / `組織` stay fine where they mean
  *organisation*, `组织 / 公司`).
- **The native tissue-word survives only as an explanatory gloss** where the text
  actually explains the metaphor — `en` "inspired by living tissue", `fr`
  « inspirée du tissu vivant d’un corps », `es` "el tejido vivo de un cuerpo", `ar` `نسيج الخلايا في جسم حيّ` / `ريكما (نسيج)`,
  `ru` «тканью клеток», `zh` `灵感来自活体中有生命的组织`, `hi` `जीवित शरीर के ऊतक से प्रेरित`, `ja` `生きた体の組織から着想を得た` — plus genuine other senses (`شبكة أمان` safety net,
  `Ошибка сети` network error, `شبكة من الريكمات` / `сеть рикм` a *network of*
  rikmas). Don't "fix" those into `rikma`.
- **`project` is the DB entity, not the UI word.** Strapi calls the group
  `Project` (`api::project.project`) and that stays; user-facing copy says rikma.
  Plain-English "project" is still fine where it isn't the entity ("start with one
  side project").
- **`Rikmash` is a different thing entirely** — `api::rikmash.rikmash` is a
  *received resource*, not a plural of rikma. Never surface it in UI.

## Money / revenue domain (site-share)

Site-share = the platform (1lev1) taking part in a rikma's profit split as a
service-providing partner. Key locations:

- **Plans:** `docs/done/PLAN_SITE_SHARE.md`, `docs/done/PLAN_SITE_SHARE_PER_MEMBER.md`,
  `docs/done/PLAN_MOACH_SITE_SHARE_DISPLAY.md`.
- **Math (pure, tested):** `src/lib/revenue/` — `computeSiteShare.ts`,
  `buildSiteShareLines.ts`, `parseSiteShareNote.ts`.
- **Server actions:** `src/lib/server/actions/configs/` (`createPlatformSale.ts`,
  `decideSiteShare.ts`, `createSiteShareTransfer.ts`, …).
- **Lev (heart) UI:** `src/lib/components/lev/cards/SiteShare*.svelte`.
- **Moach (project) sales UI:** `src/lib/components/prPr/hamatanot.svelte` (renders the
  site-share line itself through `parseSiteShareNote`).

Site-share income is recorded as a `Sale` with **no linked product** and a
structured `note` (`site-share · … · from_project=… · halukas=…`). Parse it with
`parseSiteShareNote` — never display the raw note string to users.
# Project super-principles

These are cross-cutting rules that apply beyond the feature that introduced
them. Change them only deliberately.

## Consent & decisions

- **No absolute "no".** A unilateral rejection ends a conversation; the system
  encourages agreement and discussion instead. For anything that needs another
  member's consent, the choices are **approve · chat (clarify/deep discussion on
  the separate consensus site) · negotiate (a more precise counter-claim that
  ping-pongs until both sides sign the same version)** — never a hard reject.
  "I received nothing" is expressed as a counter to quantity/amount 0, not a veto.

- **The only "no" is on your own commitment.** Declining, withdrawing or
  cancelling something *the speaker* would owe (`declineOpenMission`,
  `withdrawCandidacy`, `declineWishOffer`, `cancelResourceBooking`) is sovereign
  and stays. A "no" over someone else's proposal is at most an objection to the
  standing round, with a counter beside it — it never closes the clock. Wanting
  nothing to change is a counter too: the "keep it as it is" version. One
  exception, from **outside** the rikma (a customer's request, a candidate, an
  offered resource): the rikma may still decline it plainly **while no member
  has backed it** — no member's yes on any round, no counter of the rikma's own
  (`$lib/nego/outsiderNo`, held server-side in `rejectSheirutpend`,
  `declineMissionRequest`, `declineAskmRequest`). From the first backing on,
  it is approve · chat · another version. `npm run
  check:no-veto` fails on a new `what: false` or a new `reject*`/`decline*`
  action; the existing ones are listed there as debts that only shrink
  (`docs/inprogress/PLAN_NEGOTIATION_EVERYWHERE.md` §1.4).

- **Silence is consent, at the rikma's pace.** Any standing claim stays open for
  the project's `restime` (via `timegrama`). No response in time ⇒ the last
  version on the table is auto-approved. A counter-proposal resets the clock.
  This applies to every new consent flow, not just sales. **Except a new partner:** a
  person or a rikma joins only after at least one existing member said an explicit yes
  to the standing version (`computeNegoGate`, `sidesWithoutYes`); silence completes the rest.

- **Ride the `Decision` model; don't invent new voting.** New consent flows add
  a `kind` to `Decision` and reuse its `votes`/`vots` (with `order` = round),
  `timegrama`, `forums` (chat) and the lev-page decision pipeline. A `kind`'s
  consensus scope can differ: most are rikma-wide, but `saleClaim` is **bilateral**
  (reporter + claimed holder only).

## Sale holder consent (`kind: 'saleClaim'`)

See `docs/done/PLAN_sale_holder_consent.md`. Reporting a sale where the money is held
by someone else is a claim about that person's financial state and needs their
consent: it opens a bilateral `saleClaim` Decision (`holderStatus:'open'`) that
matures by mutual agreement, a matured counter round, or restime silence. "Money
is with me" is a sovereign self-report (`holderStatus:'self'`), final immediately.
A sale is counted in balances/tosplits only when **effective**
(`holderStatus` is `self`, `confirmed`, or null-legacy) — never while `open`.

## A customer's deal: she co-signs what she pays for

See `docs/inprogress/QA_CONCIERGE_E2E_2026-10.md` C-19. A part of a deal still open in
its rikma is an **unassigned BOM line of the deal's product** with an open mission /
resource on it. Whoever takes it is added to what the customer pays, so its candidacy
(Ask/Askm) needs **every customer of that deal** to say yes to the standing round
(`computeNegoGate.clientIds`, resolved by `$lib/server/deal/offerDeal`). Silence is
not her yes. The link is **product-scoped, never rikma-scoped** (offer → spec → BOM
line → product → its sheiruts → their customers), so a rikma selling several
products to several customers needs no new model. A wish deal reads **paid**
(`moneyTransfered`) only when every provider (BOM line holder) has confirmed receiving
their part in full (`Sheirut.iGotMoney`, `$lib/sheirut/partsReceived`). The customer's
payment covering what she owes moves only `iTransferMoney`.

## How money is split: cover first, then surplus

See `docs/inprogress/PLAN_COVER_THEN_SURPLUS.md`. One rule for the whole site, never a
rikma setting. An income first **covers** what each one brought and has not had
covered yet, at the agreed value (short of money: everyone gets the same percent of
what they are missing). What is left, the **surplus**, goes by everything each one
brought since day one. Only the first split equals `share × income`, so never compute
an amount that way: `src/lib/revenue/coverSplit.ts` is the single source of truth, and
`shareIncome` / `splitPreview` are how a screen asks it.

What was covered is `Tosplit.cover` + `Project.coverOpening`, written only by the
server (`src/lib/server/haluka/coverFirst.ts`), which computes every proposal again and
answers `SPLIT_CHANGED` when the books moved. A screen reads it through `getSplitCover`:
`covered: null` is "by the shares alone" (the rule is off, or an older proposal), while
*unread* means no amount may be shown. `COVER_FIRST=off` is for an emergency only. In
copy, a member's percent is their part **of the surplus**, not of every sale.

## Object archival & edit (`kind: 'archiveObject' | 'editObject'`)

See `docs/done/PLAN_OBJECT_ARCHIVAL.md`. Removing or changing a rikma object
(open/in-progress mission, open/in-progress resource, product) goes through the
same consent flow its creation did. **Never reuse `archived` for this** — it
already means "taken/assigned" on an open mission and "vote closed" on
pendm/pmash/decision. The archival state is the separate `lifecycle` enum
(`active | archiveProposed | archived | released`; **null = legacy = active**,
so every filter must be
`or: [{lifecycle:{null:true}}, {lifecycle:{ne:"archived"}}]` — a bare `ne`
excludes NULL rows in SQL and would hide every pre-existing object).

A negotiation round carries `mode: 'archive' | 'keep'`, so countering a removal
proposal *is* proposing an edit — the object survives with different terms
instead of being removed. Accrued hours settle as `credit | waive | transfer`,
or `endOfCycle` for a recurring commitment, which schedules
`archiveEffectiveFrom` rather than cutting mid-cycle.

**Membership follows the last commitment.** If the archived/released object was
a member's only tie to the rikma **and nothing accrued** (no hours, no
finnished-mission, no received resource (`rikmash`), no sale, no haluka, no open
offer), their membership ends with it — otherwise they keep counting toward
every future quorum in a rikma they have no stake in. The consequence is stated
on the Decision (`archEndsMembership` + `archMember`) *before* anyone signs,
re-checked at maturation, and never removes the rikma's last member.

**Dormancy is a rikma parameter**, `Project.dormancyDays` with a per-mission
override (urgent missions want a tighter clock). When it runs out the system
does not cancel the assignment directly — it opens the standard release
proposal, so silence still completes it while the assignee keeps a restime to
respond.

## Subsistence stipend (`kind: 'stipendPledge' | 'stipendProgram'`)

See `docs/done/PLAN_STIPEND.md`. One partner funds another's living costs at a rate
**below** the mission's market rate; the market rate still buys the equity. The
whole model is `(k − α)·P`, and `src/lib/stipend/computeStipendEquity.ts` is its
single source of truth — never recompute it at a call site.

**Three shapes, and the third is a mode.** `equity` with α=0 (the whole rikma
carries it, everyone diluted together), `equity` with α=1 (only the recipient
carries it — they accrue the difference `M×H − P`), and `gift` (the funder is a
supporter, not a partner; nothing moves). A fourth mode, `advance` — a repayable
loan — was removed deliberately; `src/lib/stipend/ADVANCE_MODE.md` records what
it was and what re-enabling would take. Legacy `advance` rows read as `gift`,
which is exactly how they always behaved.

**Who signs is derived, not chosen.** While the rikma's total value does not
move (`(k−α)=0`: α=1 & k=1, or `gift`) nobody outside the two parties
is affected, so `stipendPledge` is **bilateral**. The moment it grows, every
member is diluted, so it needs an approved `stipendProgram` — rikma-wide, with a
closed `totalCap` that bounds the dilution, shown to each voter as their own
before/after percentage.

**Only a confirmed payment moves a share.** `stipend-payment.equityCredit /
equityDebit` are the only place a stipend touches percentages, and they count
only at `status:'confirmed'` — the same rule a `Sale` follows while its holder
claim is open. The amount is derived from **approved** hours (`computeStipendCycle`),
never typed: paying for hours a `finiapruval` later refuses has no way back.
"I received nothing" is a counter of amount 0, not a veto.

`Project.stipendPolicy` is `off | bilateral | collective`, and **null = legacy =
`bilateral`** — the mode that cannot dilute a third party — so every filter needs
`or: [{stipendPolicy:{null:true}}, …]`.

Stopping a stipend is `proposeObjectArchive` on the pledge's recurring
`mashabetahalich` with `endOfCycle`; no bespoke stop flow. A rikma with no funder
among its members publishes the need through `publishStipendFundingRequest` as an
ordinary `open-mashaabim` (`source: 'stipend'`), and whoever takes it joins as a
partner.

## Match suggestions (lev recommendations)

See `docs/done/PLAN_MATCH_SUGGESTIONS.md`. Lev mission/resource suggestions are
**precomputed server-side** into the Strapi `match-suggestion` collection by
`src/lib/server/matching/` (triggered from the actions that create open
missions / open mashaabims and from profile updates), including "new
suggestion" emails. The lev page reads them via qid `209levMatchSuggestions` —
do **not** reintroduce client-side matching over per-skill `open_missions`
pulls in query 83.

**Opportunities are not suggestions.** An `opportunity` (what a member pasted or
their own agent found, `docs/inprogress/PLAN_DISCOVERY_NETWORK.md`) already has
one owner, so its fit lives on the row (`fitScore`, `fitReasons`, `feedback`),
scored text-to-text by `src/lib/opportunities/fit.ts` — never a
`match-suggestion` row, which the heart reads as missions and resources only.

**A held skill always qualifies.** Missing roles/skills and work-way mismatch
only *rank* a suggestion (`computeMissionMatchScore` → `qualifies`), and both
engine directions score through the same function with the same `unheld` rule —
a penalty that can hide a need from the professional it is for is the bug.
