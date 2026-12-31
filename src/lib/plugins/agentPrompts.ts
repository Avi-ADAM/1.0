/**
 * What a developer copies into their own agent (Claude, Cursor, …) so that it
 * can write a plugin for the store, or connect a site that already exists.
 *
 * English, because an agent reads it; it is told to answer in the developer's
 * language. It carries the whole contract, so it works where the agent cannot
 * read the web. The guides say the same at length: docs/HOWTO_ADD_PLUGIN.md and
 * docs/HOWTO_CONNECT_SITE.md — a change to the contract changes all three.
 */
import { FIELD_TYPES, MAX_FIELDS, MAX_OPTIONS } from '$lib/decision/question';
import { DECISIONS_CREATE_SCOPE, DECISIONS_READ_SCOPE } from '$lib/decision/scopes';

const REPO = 'https://github.com/Avi-ADAM/1.0';
const guide = (name: string) => `${REPO}/blob/main/docs/${name}.md`;

const ABOUT = `1lev1 (https://www.1lev1.com) is where partners run a "rikma": a partnership that decides together. A vote there has no "no". A member approves, talks it over, or puts another version on the table, and the version the members agree on is the decision. Once at least one member has approved a version, silence until the rikma's response time ends counts as consent.`;

const FIELDS = `A decision has a title and, whenever there is something to settle, fields. Fields are what makes it worth bringing: with only a title the members can approve or leave things as they are; with fields they can agree on another date, sum or text.
A field is { key, label, type, value }, up to ${MAX_FIELDS} of them. value is what you propose. type is one of ${FIELD_TYPES.join(', ')}. For choice and choices add options: [{ value, label }], 2 to ${MAX_OPTIONS}. For number you may add min, max and unit. today is what holds now, shown next to the proposal. Dates are YYYY-MM-DD.
Titles and labels are read by people. Write them in the language the members speak.`;

/** For whoever writes a plugin that runs on 1lev1's own server. */
export function pluginPrompt(): string {
  return `Help me write a plugin for 1lev1. Answer me in my language.

${ABOUT}

A plugin is a tool a rikma chooses to add. It is code in the 1lev1 repository (${REPO}, SvelteKit, Svelte 5, TypeScript, Tailwind), sent as a pull request, reviewed by 1lev1 and run on its server. I need no server, domain or key of my own. The data stays with the rikma and only its members reach it.

Before you write code
1. Ask me what the plugin is for, what it has to remember, and which of the things in it the partners should agree on together. Suggest such decisions yourself.
2. Clone or fork the repository. Read CLAUDE.md, then docs/HOWTO_ADD_PLUGIN.md (${guide('HOWTO_ADD_PLUGIN')}). Follow the guide where it differs from this message.
3. Look at the example it is built around, the promo tracker: src/lib/plugins/hosted/promo/, src/lib/components/promo/, src/routes/(reg)/moach/[projectId]/promo/, src/mastra/tools/promoTools.ts.
4. Tell me your plan in a few lines and wait for my yes.

What you write
- The manifest: one entry in src/lib/plugins/builtin.ts, byDefault: 'off'.
- The records: src/lib/plugins/hosted/<key>/plugin.ts says what each kind of record may hold, one function a kind that returns a clean record or null. Register it in src/lib/plugins/hosted/index.ts. Storage is already built: readHosted on the server, saveRecords and deleteRecord on the screen. Never call the database yourself.
- The screens: src/routes/(reg)/moach/[projectId]/<tool>/. Their place in the menus comes from store.door in the manifest. Hide what writes when the plugin is off.
- The words: src/lib/translations/<locale>/<key>.json in all 9 languages, through $t(). Layout is logical (ms-, text-start), never left or right.
- The store page: store.json, p.<key>, in all 9 languages. It is public. The same words fill the page, the search result, the picture of a shared link and the card the members vote on.
- Tools for agents (optional): src/mastra/tools/<key>Tools.ts and a row in src/lib/server/mcp/toolManifest.ts.

Decisions
A member brings something to the rikma with the action proposeQuestion { projectId, pluginKey, externalId, question, again }. externalId is your own id of the thing. The member's yes is already on it.
${FIELDS}
What was decided comes back to your plugin's onDecision({ externalId, go, values }, all) in plugin.ts: return the records to save. go: false means "leave it as it is". Use the values you are given, not the ones you asked with: the members may have agreed on others. On the server, listQuestions and questionView from $lib/server/decision/question say where each vote stands.
src/lib/plugins/hosted/promo/question.ts and src/lib/components/promo/Approval.svelte do all of this.

Rules the review holds to
- The plugin never votes, approves or pays. Whatever puts work, money or an obligation on another member waits for that member.
- No new environment variable or dependency without a reason in the pull request. Every outside call has a fixed host and a timeout.
- Text that members wrote is shown as text, never as HTML.

Before the pull request run: npm run check, npm test, npm run check:i18n, npm run check:locales, npm run check:dir, npm run check:ui-hebrew. Open it against main and say what the plugin is for, what it keeps and what it calls outside. Ask me before you push anything.`;
}

/** For whoever has a site already, with its own server and database. */
export function sitePrompt(p: { api: string; rikma?: string }): string {
  const rikma = p.rikma ?? '<rikma>';
  const rikmaPage = `https://www.1lev1.com/moach/${p.rikma ?? '<rikma id>'}`;
  const base = `${p.api}/api/v1/r/${rikma}/decisions`;
  return `Help me connect my existing site to a rikma on 1lev1. Answer me in my language.

${ABOUT}

My site keeps its own server and database. Two things can be connected, together or apart:
A. Decisions. My site hands a decision to the rikma, its members settle it on 1lev1, and my site gets the result.
B. Members only. A part of my site opens only to whoever is a member of the rikma on 1lev1.

Before you write code
1. Read my project. Find the places where someone approves, publishes, prices, spends or changes something, and suggest which of them the partners should decide together. For each one, propose the fields they could settle.
2. Ask me which of A and B I want${p.rikma ? '' : ', and the id of my rikma (the number in https://www.1lev1.com/moach/<id>)'}. Tell me your plan in a few lines and wait for my yes.
The full guide: ${guide('HOWTO_CONNECT_SITE')}. This message is enough if you cannot open it.

A. DECISIONS

What I do: at ${rikmaPage}/api I create a key with ${DECISIONS_CREATE_SCOPE} and ${DECISIONS_READ_SCOPE}, and give it my webhook address. I get the key and a webhook secret, once. Keep them in environment variables (ONELEV1_API_KEY, ONELEV1_WEBHOOK_SECRET) and never in the page, the repository or the log. The key works from my server only.

Ask:
POST ${base}
Authorization: Bearer $ONELEV1_API_KEY
Content-Type: application/json
{
  "externalId": "price-42",
  "title": "Raise the price of the course",
  "text": "Three schools asked for more sessions.",
  "link": "https://my-site.example/admin/courses/42",
  "fields": [
    { "key": "price", "label": "Price", "type": "number", "value": 480, "today": 400, "min": 0, "unit": "ILS" },
    { "key": "from", "label": "Starting on", "type": "date", "value": "2027-02-01" }
  ]
}
${FIELDS}
externalId is my own id of the thing, 1 to 120 of A-Z a-z 0-9 _ . : @ ~ -. Sending the same one again answers with the decision that is already there (200, "created": false), so a retry is safe. "again": true asks anew, once the last one was decided. If I connect two sites to one rikma, start each site's ids with its own prefix.

The answer (201), and what every read and webhook carries:
{ "created": true, "decision": {
  "decisionId": "801", "externalId": "price-42", "title": "…",
  "status": "open" | "decided",
  "go": true, "values": { "price": 480, "from": "2027-02-01" },
  "round": 1, "votes": { "yes": 0, "members": 3 }, "backed": false,
  "deadline": null, "decidedBy": null | "vote" | "silence", "decidedAt": null, "askedAt": "…",
  "url": "where the members answer" } }

Read:
GET ${base}/{externalId}  → { "decision": { … } }, or 404
GET ${base}?start=0  → { "decisions": [ … ], "total", "next" }, newest first

Webhook, a POST to my address:
X-1lev1-Event: decision.countered | decision.decided
X-1lev1-Signature: sha256=<hex HMAC-SHA256 of the raw body with my webhook secret>
{ "event", "at", "projectId", "data": { …the same decision… } }
Verify the signature over the raw body with a constant-time comparison before you parse it. Answer 2xx quickly. Skip an externalId that is not mine: other sites of the rikma may be connected too. A delivery can come twice or not at all, so make handling idempotent, and also read open decisions with GET once in a while.

Rules
- Act only when status is "decided". Until then go and values are only the version on the table.
- go: true means do it, with the values in the answer. The members may have agreed on other values than the ones I sent. go: false means leave things as they are.
- My site signs for nobody. While "backed" is false no member has approved yet, and silence completes nothing. Show me "url" so I can open the vote and approve.
- Keep the decision's state next to the record it is about, and show it in my interface: waiting, how many approved, what was decided.
- An open decision cannot be withdrawn from outside. If it is no longer needed, a member proposes on 1lev1 to leave things as they are.

Errors are { "error": { "code", "message", "details": { "field" } } }: 400 what you sent is not valid (details.field says where), 401 the key, 403 the scope, another rikma or a call from a browser, 404 no such rikma or externalId, 429 more than 60 calls a minute, 502 and 503 try again later.

B. MEMBERS ONLY

What I do: at ${rikmaPage}/tools I add my site as a tool of the rikma, with the https address of a page on it. The members agree on it like any decision. Only pages on that same origin can receive a sign-in.

1. My server makes a random state, keeps it in a short-lived httpOnly cookie, and sends the visitor to
https://www.1lev1.com/site-login?rikma=${rikma}&return=<my https callback page, URL-encoded>&state=<state>
2. The visitor signs in to 1lev1 if needed, sees what is passed on, and continues. They land on my callback page with #token=…&state=… in the fragment, which a server does not see.
3. The callback page reads location.hash, removes it with history.replaceState, and POSTs token and state to my server.
4. My server checks that state equals the cookie, then verifies the token. With the npm package jose:
const keys = createRemoteJWKSet(new URL('https://www.1lev1.com/.well-known/1lev1-plugin-keys.json'));
const { payload } = await jwtVerify(token, keys, { issuer: 'https://www.1lev1.com', audience: '<my origin, e.g. https://my-site.example>', algorithms: ['EdDSA'] });
5. payload.rikma must be my rikma's numeric id. payload.sub is the member's id on 1lev1. No name or email is sent; if I need one, ask the member.
6. Open a session of my own, for 24 hours at most, because someone may leave the rikma. Then send them through step 1 again. The token itself lasts 15 minutes and is used once.
Check the session on the server for every page and every API call behind it. Hiding a link protects nothing.

The same page also opens inside the rikma, in a frame. There it can ask for a token without a redirect: window.parent.postMessage({ type: '1lev1:token?' }, 'https://www.1lev1.com') is answered by a message from https://www.1lev1.com with { type: '1lev1:token', token, exp }. Check event.origin. To be shown there, my site must allow it: Content-Security-Policy: frame-ancestors 'self' https://www.1lev1.com.

When you finish, try it with one real decision, show me its url, and list what I still have to do by hand.`;
}
