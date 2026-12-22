# A member's own AI key for the chat

> **Checked against the code and production, 2026-12-22:** built and deployed. It stays off until `AI_KEY_SECRET` is set; the first real key is listed in [SMOKE_CHECKS](../inprogress/SMOKE_CHECKS.md).

**State: built, not deployed (2026-12-18).** Without `AI_KEY_SECRET` the site behaves exactly as before:
no settings row, no "who answers" line, every chat turn on the platform's models.

## Why

The site's assistant runs mainly on Gemini's free tier. Under Google's terms, what is sent there can be
used to improve Google's products and read by human reviewers. A member who does not want that can connect
their own key with a provider they choose, and their chats with the assistant run on that key only.

## What the member gets

- `/me/settings/ai` (a row under "Connections" in `/me/settings`, shown only when the feature is on):
  provider (OpenAI, Anthropic, Google Gemini), the key in a password field, a link to where each provider
  issues keys, **test and save** (one tiny call first; a key that does not work is never saved), **test**,
  **replace**, **delete**. After saving, only the provider, the last four characters and the time of the
  last test are ever shown.
- Beside Gemini, a warning: a key from a free Google project falls under the same terms; only a project
  with billing on avoids it.
- The page says plainly what still runs on the site's models (below).
- In both chat screens (the floating window and `/chat`), one line says who answers:
  "the site's models (Google Gemini / Groq)" or "Anthropic (Claude), on your key", with a link to change it.

## The rule: no silent fallback

A turn meant for the member's key is answered by that provider **or not at all**. Any failure (refused key,
no credit, rate limit, model not available, provider down, the stored key cannot be read) stops the turn
with a card that says why in our own words, links to the settings, and offers **one** button: send this one
message through the site's model. Only that click sends, it sends that message alone (no history, no
memory), and the next message is back on the member's key.

Enforced in code, not by convention:

- `modelAccessFor('own')` with no key at hand **throws** (`src/lib/server/ai/ownKey/access.ts`).
- `createModelChain(ownKey)` is a chain of that provider only; there is no platform model after it.
- The prompt guard, delegated agents and the tool-result guard all take the same access.
- Messages that were said on the member's key are tagged `own: true` in the browser and dropped by the
  server on any platform turn, even after the key is deleted. A member's own-key conversation has its own
  memory thread and profile (`u<id>.own-<key>`, `user-<id>.own`), so the platform's model never reads it
  back.
- A store that does not answer is "unreadable", never "no key".

## Keys are secrets

- **Sealed at rest:** AES-256-GCM, key derived (HKDF) from `AI_KEY_SECRET`, which only the site server has;
  the member id and provider are bound in as authenticated data, so an envelope moved to another row does
  not open. Strapi holds the envelope and cannot open it (`crypto.ts`).
- **Never back to the browser:** loaders and actions return provider, last four, testedAt.
- **Never in workflow input:** the key travels in an `AsyncLocalStorage` for the one request
  (`runWithModelAccess`); the workflow only sees `modelSource: 'own' | 'platform'`. Mastra stores a run's
  input in Postgres, returns it in a failed run's result and can put it in a trace.
- **Never in logs or errors:** `OwnKeyAccess` keeps the key in a private field and prints/serialises as
  `[own key: anthropic]`. Provider error bodies are replaced in `ownKeyFetch` by our own codes (some
  providers quote the key back). `StrapiClient` hides a `cipher` variable from its logs and errors
  (`withoutSealed`); the browser's action log hides `key` (`printableParams`).
- **Not through `sendToSer`** (it prints whole answers): the store uses `StrapiClient` with the service token.
- Only the owner: the three actions (`saveOwnAiKey`, `testOwnAiKey`, `deleteOwnAiKey`) are `access: ['user']`
  with `jwt` + `self`; the row is always the session's user, whatever the parameters say. Tests are paced
  (10 per 10 minutes per member). Delete works even while the feature is off.
- Guests are never looked up; the public chat is unchanged.

## Map: every place a member's text goes to Gemini / Groq

| Where | What | Status |
|---|---|---|
| `/api/chat` (intent agent, help/timer/navigation/sale/task/updates agents, delegation, prompt guard) | the assistant chat | **on the member's key** |
| `/api/bot`, `/api/mastra`, `/api/mastra-v2` | older chat endpoints, no screen calls them | refuse a member who has a key (409 `bot.ownKey.legacyDoor`) |
| concierge extract/rephrase, mission describe/suggest, planning (quickScan, expand), analyze-business import, CV analysis, playbook draft, vision preview, assistants (`assistant/kinds.ts`), growth agent, opportunity reasons and invite drafts | member-triggered writing help | site models; **easy to follow**: each takes a model from `createModelChain`, so passing the member's access is the change |
| Telegram bot (`/api/newTelegram`) | its own Gemini client | site models; separate work |
| transcription (Groq Whisper / Gemini), reading documents (Gemini only), negotiation analysis (Groq) | | site models; separate work (no matching provider path yet) |
| translation, matching, embeddings / vocabulary, concierge external search | background | stays on the platform key by design |

## Pieces

- Shared: `src/lib/ai/ownKey.ts` (providers, failure codes, `providerOfKey`).
- Server: `src/lib/server/ai/ownKey/{crypto,access,store,service}.ts`; actions
  `src/lib/server/actions/configs/ownAiKey.ts`; qids `src/routes/api/send/qidsOwnAiKey.js` (service only).
- Models: `src/mastra/lib/ownKeyModel.ts` (chain per provider, `checkOwnKey`, `ownKeyFetch`).
  Models: OpenAI `gpt-5.4-mini`, Anthropic `claude-haiku-5-5`, Google `gemini-3-flash-preview` →
  `gemini-3.1-flash-lite`; override with `OWN_KEY_MODEL_OPENAI` / `_ANTHROPIC` / `_GOOGLE`.
- Chat: `src/routes/api/chat/+server.ts`, `src/routes/api/ai-key/+server.ts`, `chatStore` (`chatAi`, `own`),
  `ChatAiLine.svelte`, `components/OwnKeyStopped.svelte`.
- Page: `src/routes/(reg)/me/settings/ai/`, namespace `aiKey` (route-gated to `/me`), strings in
  `bot.ownKey.*`.
- Strapi (1.0b): collection `ai-key` (`userId` unique, `provider`, `cipher`, `last4`, `testedAt`).
- Tests: `src/lib/server/ai/ownKey/ownKey.test.ts`, `src/mastra/lib/ownKeyChat.integration.test.ts`,
  `src/lib/server/actions/configs/ownAiKey.test.ts`, `src/routes/api/chat/server.test.ts`.

## Try it locally (no real key)

```
node scripts/own-key-stub.mjs
```

Then run the dev server with `AI_KEY_SECRET` (any 32+ characters) and `OWN_KEY_STUB_URL=http://127.0.0.1:4899`
(honoured only outside production and only for a localhost address). A key ending `-bad` is refused,
`-broke` has no credit, `-down` gets a 503; any other key works. Storing needs the `ai-key` collection in
the Strapi the dev server talks to.

## Deploy, in this order

1. **1.0b:** deploy Strapi with the `ai-key` collection.
2. **Strapi admin:** give **only** the service token (`ADMINMONTHER`) find / findOne / create / update /
   delete on `ai-key`. No role (Public, Authenticated) gets anything on it.
3. **The site** (`deploy-api.ps1`): carries the qids. `npm run validate:qids` fails on the four `ownAiKey*`
   qids until step 1 is live; then `npm run types:update`.
4. **`AI_KEY_SECRET`** in the site's server env: at least 32 random characters, the **same** value on the API
   instance and both web replicas, then recreate the containers. Keep a backup of it. Once members have
   saved keys it must never be removed or changed: removed, the feature turns off and those members are
   silently back on Gemini; changed, their keys stop opening (their chat stops, saying so, until they
   connect again).

## Found on the way

- **The platform's Gemini key was workflow input.** Mastra stores a run's input in its Postgres snapshots and
  returns it in a failed run's result, and `/api/chat` spread a failed result into its JSON. So the
  `GEMINI_API_KEY` sat in the stored snapshots, and most likely reached a signed-in member's browser on each
  failed run (inferred from the code; the path was not exercised against production). Fixed here: no key is
  workflow input, and a failed run's result no longer goes to the browser. **Recommended:** rotate the Gemini
  key, and clear old workflow snapshots after deploying.
- When Gemini and Groq both failed, the old chain handed the Gemini key to NVIDIA as its key; NVIDIA now
  joins only when `NVIDIA_API_KEY` is set.
- Not fixed (follow-up): `getChatHistoryTool` reads an undefined `context`.
- Chat text itself is still written to server logs and to Mastra storage (existing behaviour, either key).

## Next

- Let the member-triggered writing help follow the key (the "easy" row above), one feature at a time.
- Telegram bot on the member's key.
