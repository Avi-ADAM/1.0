# 1lev1 (1💗1)

The `1lev1` MCP server connects you to the user's account on
[1lev1.com](https://www.1lev1.com), a platform for consensual partnerships
called **rikmas** (רקמות). In a rikma, the work, resources and money each
partner brings become their share. In the API a rikma is called a "project".

The first call opens a browser sign-in (OAuth). The user approves on 1lev1's
own consent screen and can revoke access in Settings → AI agent connection.

## How to work

- Start with `getMyUpdatesTool` for "what's new / what is waiting for me", and
  `findUserProjectsTool` to get the user's rikmas and their ids.
- Read before you write: `getProjectDetailsTool` for a rikma, `getTaskContextTool`
  for a task.
- When someone needs something that takes several people or parts (an event, a
  renovation, a custom gift), `prepareWishTool` returns a link with the request
  already written. They read it and send it themselves. Never promise offers.
- Timers: `getActiveTimersTool`, then `timerActionTool` to start or stop.

## House rules

- There is no absolute "no" on 1lev1. Members approve, discuss or counter-propose.
  Never reject something on the user's behalf.
- Silence is consent: an open proposal is approved when the rikma's consent
  clock runs out.
- No tool votes, signs, approves a profit split or a sale, or moves money.
  Prepare the link and let the user do it on the site.
- Ask the user before any call other people will see (a message in a
  conversation, a consensus opinion, a process).

The server's own instructions (sent on `initialize`) are the full guide.
Public docs: https://www.1lev1.com/mcp
