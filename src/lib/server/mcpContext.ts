/**
 * MCP Request Context
 *
 * Replaces the unsafe `global.botContext` pattern with a per-request
 * context that carries the authenticated user's identity.
 *
 * Two authentication modes are supported:
 *  - Internal bot  (JWT via SvelteKit session) → isInternalBot: true
 *  - External MCP  (API key)                   → isInternalBot: false / undefined
 *
 * Tools read from `getMcpContext()` instead of `global.botContext` so
 * that every action is scoped to the verified user.
 */

export interface McpContext {
  /** Strapi user ID (string) of the authenticated caller */
  userId: string;
  /** SvelteKit fetch instance bound to the current request */
  fetchInstance: typeof fetch;
  /**
   * When true, the request comes from the internal JWT-authenticated bot.
   * The userId has already been verified by the SvelteKit session/JWT
   * middleware, so per-resource ownership checks are relaxed — we trust
   * that the workflow only acts on behalf of the logged-in user.
   */
  isInternalBot?: boolean;
  /**
   * Rikmot the API key is limited to (`scopes.projects`). Absent ⇒ the key may
   * reach every rikma its owner belongs to. Enforced by `src/lib/server/mcp/guard.ts`.
   */
  keyProjects?: string[];
  /**
   * Set only for a rikma integration key (flat capability scopes such as
   * `orders:read`, see mcp/keyAccess.ts): the guard lets it call nothing but
   * rikma tools whose manifest `keyScope` is one of these.
   */
  keyGrants?: string[];
  /**
   * The key's op scopes (`scopes.ops`), e.g. `mcp:read`, `mcp:write`. With
   * `mcp:read` the guard refuses every tool that is not read-only.
   */
  keyOps?: string[];
  /** Strapi api-key record id of an external MCP caller (rate limits, audit). */
  keyId?: string;
  /**
   * Where the call came from when it is not an API key — `webmcp` = a browser
   * agent calling the tools the open page registered (PLAN_WEBMCP). Logged in
   * the audit line; the guard treats it exactly like an external key.
   */
  channel?: 'webmcp' | 'bot';
  /**
   * Rate-limit identity when there is no key: a browser agent gets its own
   * bucket (`webmcp:user:<id>` / `webmcp:ip:<addr>`), so it cannot drain the
   * quota of the same person's MCP key.
   */
  rateKey?: string;
  /** Optional: last mission search result for disambiguation */
  lastMissionSearch?: {
    filter?: string;
    projectId?: string;
    projectName?: string;
    missionName?: string;
    totalCount: number;
    missions: Array<{ id: string; name?: string; [key: string]: any }>;
  };
  /** Optional: last message text (used for disambiguation heuristics) */
  currentMessage?: string;
  /** Optional: full conversation history */
  fullHistory?: any[];
  /** Optional: detected intent from the intent agent */
  intent?: any;
  /** Optional: current page path the user is on */
  currentPath?: string;
  /** Optional: user language (he/en/ar/ru) */
  lang?: string;
  /**
   * Prompt-injection screen for this request (`PROMPT_GUARD`), set by the chat
   * route only. Read by the tool-result guard on the chat agents
   * (src/mastra/lib/toolResultGuard.ts); absent ⇒ off, so MCP/API-key traffic
   * is never screened here.
   */
  promptGuard?: 'off' | 'log' | 'block';
  /**
   * Whose key this chat turn runs on (PLAN_OWN_AI_KEY). A tool that builds
   * another agent resolves its key with `modelAccessFor(modelSource)`.
   */
  modelSource?: 'own' | 'platform';
}

import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * Per-request context store.
 *
 * Previously the context lived on `global.botContext`, a single mutable
 * object shared by every concurrent request — so two users hitting the bot
 * at the same time could clobber each other's identity/fetch instance. We now
 * keep it in an AsyncLocalStorage, which gives each request its own isolated
 * store that automatically propagates through the async call chain (agents,
 * workflows, tools) without leaking across requests.
 */
const contextStore = new AsyncLocalStorage<McpContext>();

/**
 * Set the MCP context for the current request.
 * Called once per request in the MCP server handler, chat route or workflow.
 *
 * Uses `enterWith` so it stays a drop-in replacement for the old
 * "assign at the top of the handler" pattern: the store is bound to the
 * current async context and every asynchronous operation that follows it.
 */
export function setMcpContext(ctx: McpContext): void {
  contextStore.enterWith(ctx);
}

/**
 * Run `fn` under `ctx` and restore whatever context was there before when it
 * settles — for a call that needs a different identity than the surrounding
 * request (the in-app bot reading the rikma context as a guarded member,
 * docs/inprogress/PLAN_AGENT_WORK.md AW2) without clobbering the bot's own context.
 */
export function runWithMcpContext<T>(ctx: McpContext, fn: () => Promise<T>): Promise<T> {
  return contextStore.run(ctx, fn);
}

/**
 * Read the current MCP context.
 * Returns null when called outside an authenticated request.
 */
export function getMcpContext(): McpContext | null {
  return contextStore.getStore() ?? null;
}

/**
 * Clear the context for the current async execution.
 * With per-request isolation this is optional (the next request gets a fresh
 * store), but the previous code cleared the global explicitly, so we keep an
 * equivalent to preserve behaviour.
 */
export function clearMcpContext(): void {
  contextStore.enterWith(undefined as unknown as McpContext);
}

/**
 * Verify that the requesting user owns the given resource userId.
 *
 * @param resourceUserId - The userId that owns the resource being mutated
 * @returns true if the caller is the owner, false otherwise
 */
export function assertOwnership(resourceUserId: string | number): boolean {
  const ctx = getMcpContext();
  if (!ctx) return false;
  return String(ctx.userId) === String(resourceUserId);
}

/**
 * Check whether the current caller is authorised to act on a mission.
 *
 * Rules:
 *  1. Internal bot requests are always allowed — the user was already
 *     authenticated via JWT before the workflow ran.
 *  2. External MCP (API key) requests must have the caller listed in
 *     the mission's `users.data` array.
 *
 * @param missionAttributes - The mission's attributes object from Strapi
 */
export function isMissionMember(missionAttributes: any): boolean {
  const ctx = getMcpContext();
  if (!ctx) return false;

  // Internal bot: trust the JWT-verified userId, skip membership check
  if (ctx.isInternalBot) return true;

  // External MCP: verify the API-key owner is the mission owner
  // (`users_permissions_user` is the canonical ownership field in Strapi).
  const ownerId = missionAttributes?.users_permissions_user?.data?.id;
  if (ownerId != null) {
    return String(ownerId) === String(ctx.userId);
  }

  // Backward-compatible fallback for legacy payloads that still expose `users`.
  const assignedUsers: Array<{ id: string | number }> =
    missionAttributes?.users?.data ?? [];
  if (assignedUsers.length > 0) {
    return assignedUsers.some((u) => String(u.id) === String(ctx.userId));
  }

  // Fail closed if no ownership data was returned by GraphQL.
  return false;
}
