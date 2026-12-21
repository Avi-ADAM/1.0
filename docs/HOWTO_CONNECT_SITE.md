# How to connect a site you already have to a rikma

Your site has its own server and its own database, and it stays that way. Two
things can be connected, together or apart:

- **Decisions.** Your site hands a decision to the rikma. The members settle it on
  1lev1, and your site gets what they agreed, or where the vote stands right now.
- **Members only.** A part of your site opens to the rikma's members and to nobody
  else. They sign in with 1lev1, and you keep no password of theirs.

> In a hurry? `/plugins/develop`, and the rikma's own API screen, have a button that
> copies all of this as a prompt for your AI agent (`src/lib/plugins/agentPrompts.ts`).
>
> Writing something new? Consider a plugin instead: `HOWTO_ADD_PLUGIN.md`. It needs
> no server, and it can bring decisions in the same way.

## What a decision is here

A vote in a rikma has no "no". A member can:

- **approve** the version on the table;
- **talk** about it;
- **propose another version**: other values, or "leave it as it is".

A new version restarts the rikma's response time. Once at least one member has
approved the standing version, silence until that time ends completes it.

So bring **parameters**, not only a question. "Raise the price?" can be approved or
left. "Raise the price: 480, from 1 February" can end as 450 from 1 March, which is
something you can act on.

## Decisions

### The key

At `/moach/<rikma>/api` a member creates a key with `decisions:create` and
`decisions:read`, and writes your webhook address on it. The key and the webhook
secret are shown once. Keep both on your server: a call that comes from a browser
is refused.

### Asking

```http
POST https://api.1lev1.com/api/v1/r/<rikma id or address>/decisions
Authorization: Bearer <key>
Content-Type: application/json
```

```json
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
```

| Part | What it is |
|---|---|
| `externalId` | Your own id of the thing: 1 to 120 of `A-Z a-z 0-9 _ . : @ ~ -`. Shared by all the keys of the rikma, so when you connect two sites give each a prefix. |
| `title` | One line, up to 200 characters. |
| `text`, `link` | Optional background, and where it can be seen on your site. |
| `fields` | Up to 12. `value` is what you propose, `today` what holds now. |
| `again` | `true` asks anew about something that was already decided. |

| `type` | `value` | Also |
|---|---|---|
| `text` | one line, up to 300 characters | |
| `longText` | up to 5,000 characters | |
| `number` | a number | `min`, `max`, `unit` |
| `choice` | one option's `value` | `options`: 2 to 30 of `{ value, label }` |
| `choices` | a list of them | `options` |
| `yesNo` | `true` or `false` | |
| `date` | `YYYY-MM-DD` | |
| `url` | an http(s) address | |

A value may be left out: the members then see "not set", and may set it.

`201` means it was put to the rikma. `200` with `"created": false` means it already
had been, and answers with that decision, so repeating a request is safe.

**Your site signs for nobody.** The question waits for a first member. Until one
approves, `backed` is `false`, no deadline runs and silence completes nothing. The
members are notified, and `url` opens the vote.

### Reading

```http
GET …/decisions/<externalId>     → { "decision": … }
GET …/decisions?start=0          → { "decisions": […], "total", "next" }
```

```json
{
  "decisionId": "801",
  "externalId": "price-42",
  "title": "Raise the price of the course",
  "status": "open",
  "go": true,
  "values": { "price": 450, "from": "2027-03-01" },
  "round": 2,
  "votes": { "yes": 1, "members": 3 },
  "backed": true,
  "deadline": "2027-01-04T09:00:00.000Z",
  "decidedBy": null,
  "decidedAt": null,
  "askedAt": "2027-01-01T08:00:00.000Z",
  "url": "https://www.1lev1.com/moach/57/votes/decision/801"
}
```

- While `status` is `open`, `go` and `values` are **the version on the table**, and
  `votes` counts who approved that version.
- When it is `decided`, they are **what the rikma decided**. Act on these values,
  not on the ones you sent. `go: false` is "leave it as it is".
- `decidedBy` is `vote` (everyone approved) or `silence`.

You are told how many approved, never who.

### Being told

Your webhook gets a POST on two events:

- `decision.countered`: another version is on the table;
- `decision.decided`: the rikma decided.

```json
{ "event": "decision.decided", "at": "…", "projectId": "57", "data": { "decisionId": "801", "…": "the same shape as above" } }
```

`X-1lev1-Signature` is `sha256=` and the hex HMAC-SHA256 of the raw body with the
webhook secret. Verify it over the raw text, before parsing:

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

function isFrom1lev1(rawBody, header, secret) {
  const mine = Buffer.from('sha256=' + createHmac('sha256', secret).update(rawBody).digest('hex'));
  const theirs = Buffer.from(header ?? '');
  return mine.length === theirs.length && timingSafeEqual(mine, theirs);
}
```

Every key of the rikma that has a decisions scope and a webhook address hears about
every decision that came through a key, so skip an `externalId` that is not yours.
A delivery is tried three times. It can arrive twice, or not at all if your site is
down, so handle a repeat quietly and read your open decisions once in a while.

### Not possible yet

- Withdrawing an open decision from outside. A member proposes "leave it as it is".
- Attaching files. Put them behind `link`.

### Errors

`{ "error": { "code", "message", "details" } }`

| Status | |
|---|---|
| 400 | Something you sent is not valid. `details.field` says what, e.g. `values.price`. |
| 401 | The key is missing, wrong or revoked. |
| 403 | The key lacks the scope (`FORBIDDEN`), belongs to another rikma (`RIKMA_MISMATCH`), or the call came from a browser (`SERVER_ONLY`). |
| 404 | No such rikma, or nothing was asked under this `externalId`. |
| 429 | More than 60 calls a minute. |
| 502, 503 | Try again later, with the same `externalId`. |

## Members only

### Once

At `/moach/<rikma>/tools` a member adds your site as a tool of the rikma, with the
https address of a page on it. The members agree on it like on anything else. From
then on **pages of that same origin** can receive a sign-in, and only while the tool
is on.

### Each sign-in

1. Your server makes a random `state`, keeps it in a short httpOnly cookie, and sends
   the visitor to

   ```
   https://www.1lev1.com/site-login?rikma=<id>&return=<your https callback page>&state=<state>
   ```

2. The visitor signs in to 1lev1 if they are not signed in, sees which site this is
   and what is passed on, and continues.
3. They arrive at your callback page with `#token=…&state=…`. It is in the fragment
   so that it reaches no server's log. The page posts both to your server and clears
   the address.
4. Your server compares `state` with the cookie and verifies the token:

   ```js
   import { createRemoteJWKSet, jwtVerify } from 'jose';

   const keys = createRemoteJWKSet(new URL('https://www.1lev1.com/.well-known/1lev1-plugin-keys.json'));

   const { payload } = await jwtVerify(token, keys, {
     issuer: 'https://www.1lev1.com',
     audience: 'https://my-site.example', // your own origin
     algorithms: ['EdDSA']
   });
   if (payload.rikma !== '57') throw new Error('another rikma'); // the numeric id
   const memberId = payload.sub;
   ```

5. Open a session of your own for 24 hours at most, then send them through again.
   Somebody may leave the rikma, and nothing tells your site.

The token holds the member's id, the rikma's id, the tool and your origin. No name, no
email. It lasts 15 minutes.

Check your session on the server, on every page and every call behind it.

### Inside the rikma

The page you registered also opens at `/moach/<rikma>/x/<tool>`, in a frame. There it
needs no redirect:

```js
window.addEventListener('message', (e) => {
  if (e.origin !== 'https://www.1lev1.com' || e.data?.type !== '1lev1:token') return;
  // e.data.token: post it to your server and verify it as above
});
window.parent.postMessage({ type: '1lev1:token?' }, 'https://www.1lev1.com');
```

Your site has to allow the frame:
`Content-Security-Policy: frame-ancestors 'self' https://www.1lev1.com`.

A page with no server of its own can use the same token directly, as
`Authorization: Bearer <token>`, from the frame:

- `/api/v1/r/<rikma>/decisions` to ask and read, with no API key. It sees only what
  this tool asked. It gets no webhook, so it reads.
- `/api/v1/plugin-records` to keep records in the rikma.

## Where this lives in the code

| | |
|---|---|
| The question, its fields and versions | `src/lib/decision/question.ts` |
| Opening, reading, settling | `src/lib/server/decision/question.ts` |
| Actions | `src/lib/server/actions/configs/questions.ts` (`askRikma`, `proposeQuestion`) |
| The API | `src/lib/server/apiPublic/decisionsApi.ts` |
| Webhooks | `src/lib/server/webhooks/questionEvents.ts` |
| Member sign-in | `src/routes/site-login/`, `src/lib/server/plugins/siteLogin.ts` |

It is a `Decision` of kind `question`, so the rounds, the chat, the response time and
the vote screens are the ones every other decision has.

The server needs `PLUGIN_FRAME_KEY` (an Ed25519 private key, PKCS#8 PEM) for the
member sign-in and the frame; without it that page says it is not active yet.
