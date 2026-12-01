# PLAN_MASTRA_NEXT — the next steps on the agent library (Mastra)

> **Status:** tbd. Written 2026-12-01 after the upgrade to `@mastra/core` 1.86 / `@mastra/mcp` 2.11,
> the prompt-injection guard (`PROMPT_GUARD`) and tracing to Axiom (`MASTRA_TRACING`).
> These three are built; this plan covers what is left from the same review.

## What is already in place (the base for the steps below)

- **Tracing** — `src/mastra/lib/observability.ts`. `MASTRA_TRACING=off|meta|full`, dataset
  `mastra-traces` in Axiom. `meta` strips the content of every span (`stripContent`), so what
  members wrote never leaves the server. An agent built per request goes through `traced()`.
- **Guard** — `src/lib/server/ai/promptGuard.ts` (the user's message) +
  `src/mastra/lib/toolResultGuard.ts` (tool results). The mode passes through `McpContext.promptGuard`.
- **Identity in tools** — still `AsyncLocalStorage` (`src/lib/server/mcpContext.ts`), not Mastra's
  `RequestContext`. Steps 1 and 2 depend on this.

---

## Step 1 — the agent prepares, the person approves (`requireApproval`)

**Goal:** a chat tool that writes (creating a mission/task/rikma, reporting a sale, starting/stopping
a timer for someone else) stops before running and shows the member a card with what is about to
happen; it runs only after their click. This is the platform's principle — "the agent prepares,
the person approves" — inside the bot too.

**Mastra mechanism:** `requireApproval: true` on `createTool`, or `requireToolApproval` as a function
on `generate`/`stream`. The run pauses (chunk `tool-call-approval`), the snapshot is saved to the
storage (Postgres, already exists), and resumes with `agent.approveToolCall({ runId, toolCallId })`
or `declineToolCall`.

**The real problem — identity on resume:** the approval arrives in a *different* HTTP request.
The `AsyncLocalStorage` of the original request no longer exists, so the tools would run with no
identity or `fetchInstance`. The resume must not trust anything coming from the client except
`runId` + `toolCallId`.

**Steps:**
1. **S1a — move identity to `RequestContext`.** On every `generate` in the chat, pass
   `requestContext` with `userId`, `lang`, `promptGuard`, `isInternalBot`. A helper `toolIdentity(context)`
   in the tools: reads `context.requestContext` first, then `getMcpContext()` (backward compatible).
   No behaviour change; tests for every tool that moves.
2. **S1b — tie the run to a person.** On pause, save `runId → userId` (in the snapshot itself via
   `MASTRA_RESOURCE_ID_KEY`, or in a small table). A resume is allowed only when the cookie's
   `locals.uid` equals the run's owner. `fetchInstance` is rebuilt from the new request.
3. **S1c — a route and a card.** `POST /api/chat/approve { runId, toolCallId, decision }`;
   in the chat UI an approval card with "approve / change / talk" — no hard "no" (per the
   project principle: a decline is a counter-proposal or "leave as it is", with a reason
   the model receives).
4. **S1d — which tools.** Start with the writing tools of `reg-bot` (`createProjectTool`, `createTaskTool`,
   `saleActionTool`, `timerActionTool` when it is not "my own timer now"). Reading — no approval.

**Cost:** medium-high. **Risk:** low once S1a is in (it is pure plumbing).
**Needs 1.0b?** No.

---

## Step 2 — streaming in the chat

**Goal:** the answer appears word by word instead of waiting 3–10 seconds for the full answer.

**Mechanism:** `agent.stream()` + `handleChatStream()` / `toAISdkStream()` from `@mastra/ai-sdk`, and on
the client `useChat` (or our own reader). `chatRoute({ resumable: true })` also allows reconnecting
after a drop.

**Problems to solve:**
- **Gemini thought signatures** — the history is now stripped of `parts` precisely to avoid errors
  (see the `/api/chat` route). With streaming, the parts must either be returned in full or stripped
  consistently on both sides.
- **UI effects from tool results** — today the route pulls `navigation` / `timerAction` / `dataUpdate`
  out of `result.response.messages` after the answer ends. With streaming these must be emitted as
  custom chunks (`data-*`) or collected at the end.
- **The guard in `block` mode** — the check on the user's message happens before the stream (as
  today); the tool-result guard already works per step, it fits.
- **Registered users go through a workflow** (`chat-workflow`) — the stream has to come out of
  the step (`workflowRoute` or run the agent directly after routing).

**Steps:** S2a stream only for guests (`nonreg-bot`, one agent, no workflow) → S2b effects as
chunks → S2c registered users (after the routing, a direct agent stream) → S2d remove the
non-streaming path.

**Cost:** medium. **Risk:** medium (UI + the Gemini signatures).

---

## Step 3 — scorers and evals: regression tests for the agents

**Goal:** know when a change to a prompt, a model or a tool breaks the bot — before deploy.
Especially in Hebrew and Arabic, where nobody notices immediately.

**Mechanism:** `createScorer` / built-in scorers (Tool Call Accuracy, Faithfulness, Hallucination),
`runEvals` with Vitest. Datasets (`DatasetsManager`) for keeping a fixed set of examples.

**Steps:**
1. **S3a — a set of examples.** 30–50 real phrasings in he/en/ar (from the `[promptGuard]` logs and the
   chat) → the expected intent + the expected tool. For example "תפעיל טיימר על הלוגו" → `timerActionTool(start)`.
2. **S3b — a routing test (cheap):** the intent agent + the tool choice only, without running the tools
   (mock tools). Runs in Vitest under its own flag (`EVALS=1`), not in every `npm test` — it costs
   tokens and depends on the network.
3. **S3c — a guard test:** a set of injection attempts and ordinary messages → false-positive and
   false-negative rate. Here we decide when to move `PROMPT_GUARD` from `log` to `block`.
4. **S3d — live sampling (later):** a scorer on a sample of real conversations, with the score going to
   Axiom (alongside the traces). Only in `meta` mode — the scorer runs on the server, and only the
   score goes out.

**Cost:** low-medium. **Risk:** low. S3a+S3c can start right away.

---

## Order

S3a+S3c (cheap, and they set `block`) → S1a (plumbing that also helps streaming) → S2a → S1b–S1d → S2b–S2d → S3b/S3d.
