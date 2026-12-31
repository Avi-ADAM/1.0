# How to write a plugin for the 1lev1 store

A **plugin** is a tool a rikma (a partnership on 1lev1) chooses to add. You write
the code and send it as a pull request. Once 1lev1 approves it, it runs on our
server and appears in the store at `/plugins`.

**You need no server, no domain and no API key of your own.** Your plugin's
screens are pages of the site, its data is kept in the rikma, and its MCP tools
answer at the MCP address members already use.

The promo tracker (`promo`) is the first store plugin and the example throughout.

> Is your tool already running on a site of your own, and does it have to stay
> there? That is the other kind: see `HOWTO_CONNECT_SITE.md`, and "An outside tool"
> at the end.
>
> Working with an AI agent? `/plugins/develop` has a button that copies this as a
> prompt (`src/lib/plugins/agentPrompts.ts`).

## What the platform already does for you

| You get | Because of |
|---|---|
| Adding and removing by the rikma's consent (at once when a rikma has one member) | `proposeRikmaTools` |
| Your screens and MCP tools closed in a rikma that did not add you | the moach layout, `mcp/guard.ts` |
| Storage: no new collection, query or write action | `plugin-record`, `saveHostedRecords`, `deleteHostedRecord` |
| Decisions: the vote, other versions, chat, silence as consent, notifications | `proposeQuestion` and your `onDecision` |
| Screens that update when another member, or an agent, saves something | the `plugin:<rikma>-<key>` realtime scope |
| A public store page at `/plugins/<key>`, its search description, its place in the sitemap and the picture shown when its link is shared | the `store` part of your manifest, and your words in `store.json` |
| Your plugin shown inside the vote that adds it: the gem, what it does, what the rikma gets, a link to its page | the same words (`ProposedChanges.svelte`) |

## The files

For a plugin called `<key>` (short, lowercase, never changed after release):

| File | What goes in it |
|---|---|
| `src/lib/plugins/builtin.ts` | the manifest: one entry |
| `src/lib/plugins/hosted/<key>/plugin.ts` | what each kind of record may hold |
| `src/lib/plugins/hosted/index.ts` | one line that registers it |
| `src/lib/plugins/hosted/<key>/*.ts` | your own logic, pure and tested |
| `src/routes/(reg)/moach/[projectId]/<tool>/` | the screens |
| `src/mastra/tools/<key>Tools.ts` and `src/lib/server/mcp/toolManifest.ts` | MCP tools (optional) |
| `src/lib/translations/<locale>/<key>.json`, `store.json`, `moach.json` | the words, in all 9 languages |

## 1. The manifest

```ts
// src/lib/plugins/builtin.ts
{
  kind: 'builtin',
  key: 'promo',
  tools: ['promo'],                       // moach screens: /moach/<id>/promo
  mcpTools: ['getPromoOverviewTool', …],  // answer only where the plugin is on
  startActions: ['refreshPromoYoutube'],  // actions of your own that start something new
  byDefault: 'off',                       // always, for a store plugin
  store: { shelf: 'reach', author: '1lev1', glyph: 'broadcast', door: 'people', adds: ['board', 'publications', 'growth', 'agents'] }
}
```

`door` is the door of the rikma your screen stands behind: `pulse`, `agree`, `doing`,
`value` or `people`. Choose the one where a member would look for it: once a rikma
adds the plugin, it is part of that door like any other tool. Leave it out when none
fits, and the plugin stands behind a "Plugins" door of its own.

`startActions` lists only what **starts** something. An action that answers,
closes or pays an existing commitment is never listed: putting a tool away must
not strand anybody. Most plugins need no action of their own.

## 2. The records

A record is an `id` you choose, a `kind`, and up to 16 KB of JSON. A plugin may
keep up to 20,000 records in a rikma. Say what each kind may hold:

```ts
// src/lib/plugins/hosted/<key>/plugin.ts
// (shortened)
export const promoPlugin: HostedPlugin = {
  key: 'promo',
  kinds: { item: normalizeItem, pub: normalizePublication, snap: normalizeSnapshot },
  dependents: (ref, all) => …   // what is deleted together with a record
};
```

Each function takes whatever was sent and returns a clean record, or `null` when
it is not one. **It is the only gate**, and it runs on every write and every read:

- build the result field by field; never spread the input into it;
- cut long text, and check dates, numbers and enums;
- accept only `http(s)` addresses (`webUrl` in `promo/plugin.ts`): a member will
  click them;
- it must accept its own output.

Prefer many small records to one big one. Two members who save different records
at the same moment never overwrite each other; two who save the same record do.

Reading, on the server:

```ts
await parent();                                   // the moach layout refuses non-members
depends(hostedKey(params.projectId, KEY));        // reload when somebody saves
const all = await readHosted(run, params.projectId, myPlugin);
```

Saving, from a screen: `saveRecords(projectId, key, records)` and
`deleteRecord(…)` from `$lib/plugins/hosted/client`.

Go through these functions only, never straight to Strapi. Where records live may
change (`docs/inprogress/PLAN_PLUGINS.md`), and then your plugin will not have to.

## 3. Decisions

What makes this a tool of a *rikma*, and not only a shared table: the members can
decide together about what is in it. You bring the question, 1lev1 runs the vote,
and your plugin gets what was agreed.

A vote has no "no". Members approve, or put another version on the table, so bring
**parameters** and not only a question: a date, a text, a sum. The kinds of field and
their limits are in `HOWTO_CONNECT_SITE.md`, "Asking".

**Bringing it**, from a screen, on a member's click:

```ts
executeAction('proposeQuestion', {
  projectId, pluginKey: KEY,
  externalId: item.id,                 // your id of the thing
  question: { title, link, fields: [{ key: 'plannedOn', label, type: 'date', value: item.plannedOn }] },
  again: true                          // may be asked anew once decided
});
```

The member's yes is on it, and in a rikma of one it is decided at once. Titles and
labels are stored as you send them, in the language of whoever asked. An agent brings
it through an MCP tool of yours with `tier: 'consentWrite'`.

**Getting it back**, in your `HostedPlugin`:

```ts
onDecision: ({ externalId, go, values }, all) => {
  // go: false = "leave it as it is". values = what was agreed, maybe not what was asked.
  return [{ kind: 'item', data: … }];   // the records to save
}
```

It is pure, and runs once: at the last approval, or when silence completes the vote.
Your record may have changed or gone by then.

**Showing where it stands**: `listQuestions` and `questionView`
(`$lib/server/decision/question`) in your loader, with
`depends(rtKey('decision:decision:*'))` so a vote elsewhere updates the screen.

The promo tracker does all of it in `hosted/promo/question.ts`,
`components/promo/Approval.svelte` and `proposePromoItemTool`.

## 4. The screens

Copy the shape of `src/routes/(reg)/moach/[projectId]/promo/`.

- Its place in the menus is made for you from the manifest's `tools` and `door`: the
  door's row, its circle on the rikma's home, and "all tools". Until a rikma adds the
  plugin, a search in "all tools" leads to its store page.
- A rikma may put your plugin away while somebody is reading. Take
  `isPluginOn(data.toolset, KEY)` and hide what writes when it is off.
- Use the theme's colors (`bg-surface`, `text-surfaceInk`, `text-goldink`, …), so
  both themes and dark mode work.
- Layout is logical (`ms-`, `text-start`), never left or right: Hebrew and Arabic
  read from the right. `dir="auto"` goes only on text a member wrote.

## 5. Tools for agents (optional)

An MCP tool lets a member's own agent use the plugin. Write it with `createTool`
(see `src/mastra/tools/promoTools.ts`), then add a row to `toolManifest.ts`:

```ts
getPromoOverviewTool: { tool: getPromoOverviewTool, title: 'Promo tracker: overview', tier: 'read', project: 'member' },
```

- `project: 'member'` makes the guard check that the caller belongs to the rikma
  and that the rikma added the plugin. The tool must take a `projectId`.
- Writes go through `saveHostedRecords`, with `tier: 'rikmaWrite'`.
- Say in the description what the tool changes, and return refusals the agent can
  act on ("link not found: …") instead of throwing.
- Never ask for a member's password or token for another service. The agent uses
  the member's own connections and hands in the result, as the promo tracker does.

## 6. The words

Every word goes through `$t()`, in all nine languages
(he, en, ar, ru, es, fr, zh, hi, ja). Not a speaker? Write English, copy it to the
rest, and say so in the pull request.

- `<key>.json`: your screens. Register the namespace in
  `src/lib/translations/routes.js`, for your route only.
- `store.json` → `p.<key>`: `title`, `tagline`, `about`, `ask` (what a member can
  tell their agent), `agentNote`, `adds.<name>.{title,text}` for each name in the
  manifest's `adds`, and `meta.{title,description}` for search engines. The page is
  read by people who have never heard of 1lev1, so `meta` names the thing they would
  search for: title around 60 characters, description up to about 180 with what
  matters in the first 120, since a search page cuts the rest. The first three
  `adds` titles are printed on the share picture, so put the strongest first and
  keep them short.
- `moach.json` → `layout.<tool>` and `nav.desc.<tool>`: the name and the one-line
  description in the rikma's menu.

The partnership is called *rikma* in every language. See "Terminology" in
`CLAUDE.md`.

## 7. Before you send it

```bash
npm run check          # types
npm test
npm run check:i18n && npm run check:locales && npm run check:dir && npm run check:ui-hebrew
```

`src/lib/plugins/plugins.test.ts` fails when a screen belongs to no plugin or a store
plugin is missing one of its words in some language, and
`toolManifest.test.ts` when an MCP tool is not declared.

Send a pull request to `main` that says what the plugin is for, what it keeps and
which outside services it calls, if any.

## What we look at when we approve

Approved code runs on the server next to the platform's own credentials. That is
why it is read line by line, and why nothing is loaded that did not pass a review.

1. **Data.** Only this rikma's records, only through the functions above.
2. **The network.** Every outside call is declared and has a timeout, a fixed host
   and no member data that the rikma did not ask to send.
3. **Secrets and packages.** No environment variable or new dependency without a
   reason in the pull request.
4. **Consent.** Whatever puts work, money or an obligation on another member goes
   through the platform's existing actions and waits for them. A plugin never
   votes, approves or pays: `proposeQuestion` carries the yes of the member who
   pressed, and nobody else's.
5. **Leaving.** The rikma can put it away at any time, and nothing breaks.

An update is another pull request. Rikmas that added the plugin get it with the
next release.

## An outside tool

A tool that must run on your side is registered by its address at
`/plugins/develop`. It is listed after a decision in the 1lev1 rikma, and opens in
a sandboxed frame at `/moach/<id>/x/<key>`.

It has to be on an origin other than 1lev1's, because the frame is allowed to keep
its own cookies and storage; on our domain it would share the members' sign-in.
The frame receives a short token (15 minutes) that says which rikma and member are
looking, to be checked against `/.well-known/1lev1-plugin-keys.json`. With it the
page can keep records at `/api/v1/plugin-records`, under the same limits, and bring
decisions to the rikma at `/api/v1/r/<rikma>/decisions` (`HOWTO_CONNECT_SITE.md`).
