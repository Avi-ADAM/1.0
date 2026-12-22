/**
 * Action API Endpoint
 * 
 * Unified endpoint for all action executions.
 * Handles validation, authorization, execution, and notifications.
 * 
 * POST /api/action
 * Body: { actionKey: string, params: Record<string, any> }
 * 
 * Validates: Requirements 1.1, 1.5
 */

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { ActionService } from '$lib/server/actions/ActionService.js';
import { ValidationEngine } from '$lib/server/actions/ValidationEngine.js';
import { AuthorizationEngine } from '$lib/server/actions/AuthorizationEngine.js';
import { StrapiClient } from '$lib/server/actions/StrapiClient.js';
import { NotificationOrchestrator } from '$lib/server/notifications/NotificationOrchestrator.js';
import { realtimeFor } from '$lib/server/realtime/broadcaster.js';
import type { ActionContext } from '$lib/server/actions/types.js';
// Import action configurations to register them
import '$lib/server/actions/configs/index.js';
import { env } from '$env/dynamic/private';
import { STRAPI_URL } from '$lib/server/strapiUrl.js';
import { isInternalRequest } from '$lib/server/internalSecret.js';
import { resolvePrincipal } from '$lib/server/authz/principal.js';
import { applyAuthz } from '$lib/server/authz/authorize.js';
import { getAction } from '$lib/server/actions/registry.js';
import { statusForActionError } from '$lib/server/actions/httpStatus';
import { normalizeVia } from '$lib/consent/cosign';
import { requestDeviceCosign } from '$lib/server/consent/deviceCosign';
import { RateLimiter } from '$lib/server/translation/rateLimit';
import { translatorFor } from '$lib/translations';

/**
 * How many actions one member may run in a minute. The busiest real minute is
 * around thirty; this stops a script or a loop, not a person. Per process, like
 * the other limits. The server's own calls (bots, jobs) are not counted — each
 * channel has its own limit.
 */
const ACTIONS_PER_MINUTE = 120;
const actionLimiter = new RateLimiter();

// Environment variables
const STRAPI_ENDPOINT = STRAPI_URL + '/graphql';
if (!env.ADMINMONTHER) throw new Error('ADMINMONTHER env var is not set');
const ADMIN_TOKEN = env.ADMINMONTHER.replace(/\s+/g, '').replace(/^ADMINMONTHER=/, '');

// Initialize services (singleton pattern)
let actionService: ActionService | null = null;

function getActionService(): ActionService {
  if (!actionService) {
    const strapiClient = new StrapiClient(STRAPI_ENDPOINT, ADMIN_TOKEN);
    const validator = new ValidationEngine();
    const authorizer = new AuthorizationEngine(strapiClient);
    const notifier = new NotificationOrchestrator(strapiClient);

    actionService = new ActionService(
      validator,
      authorizer,
      strapiClient,
      notifier,
      undefined,
      // Without it no browser-run action published realtime (docs/done/PLAN_REALTIME_MIGRATION.md).
      realtimeFor(notifier, strapiClient)
    );
  }

  return actionService;
}

/**
 * POST handler for action execution
 */
export const POST: RequestHandler = async ({ request, cookies, fetch, locals }) => {
  // Set up timeout for the entire request
  const controller = new AbortController();
  const timeout = 30000; // 30-second timeout
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    // Parse request body
    const body = await request.json();
    const { actionKey, params, isSer } = body;

    // Validate request structure
    if (!actionKey || typeof actionKey !== 'string') {
      throw error(400, 'Missing or invalid actionKey');
    }

    if (!params || typeof params !== 'object') {
      throw error(400, 'Missing or invalid params');
    }

    // Caller identity comes from the signed session token, resolved once per
    // request in hooks.server.js (src/lib/server/identity.js). It used to be
    // `cookies.get('id')` — a cookie /api/auth writes httpOnly:false for the
    // UI, so any caller could assert any id. That value becomes
    // `context.userId`, which is what every `self` / `projectMember` authRule
    // compares against; nothing below this line was ever stronger than it.
    let userId = locals.uid || undefined;
    let jwt = cookies.get('jwt');
    const lang = cookies.get('lang') || 'he';

    // Server-Side Bypass Logic (e.g. from Telegram Bot).
    // `isSer` grants the admin token and lets the caller act as any userId, so
    // it is honoured only when the request carries the internal secret
    // (injected by handleFetch for genuine server-side calls). A client that
    // sets isSer:true in the body without the secret is treated as a normal
    // authenticated user and falls through to the cookie JWT below.
    if (isSer === true && isInternalRequest(request)) {
      jwt = ADMIN_TOKEN;
      // If request is from server, act as the userId in params; otherwise keep
      // whatever the (usually absent) session resolved to.
      if (params?.userId) {
        userId = params.userId.toString();
      }
    }

    // Validate user authentication
    if (!userId || !jwt) {
      throw error(401, 'Authentication required. Please log in.');
    }

    if (!isInternalRequest(request)) {
      const allowance = actionLimiter.take(String(userId), ACTIONS_PER_MINUTE, 60_000);
      if (!allowance.ok) {
        clearTimeout(timeoutId);
        console.warn(`[action] user ${userId} passed ${ACTIONS_PER_MINUTE} actions a minute (${String(actionKey).slice(0, 60)})`);
        const tr = await translatorFor(lang);
        return json(
          { success: false, error: { code: 'RATE_LIMITED', message: tr('common.tooManyActions') } },
          { status: 429, headers: { 'Retry-After': String(Math.max(1, Math.ceil(allowance.retryAfterMs / 1000))) } }
        );
      }
    }

    // Static authorization: principal kind × action (see src/lib/server/authz).
    // Unknown actions fall through so ActionService keeps returning
    // UNKNOWN_ACTION/404. Entity-level authRules still run inside
    // executeAction — this is the coarse first layer. AUTHZ_MODE=enforce
    // (default) returns 403 on denial; set AUTHZ_MODE=log for shadow logging.
    if (getAction(actionKey)) {
      const principal = resolvePrincipal({
        request,
        cookies,
        isSerFlag: isSer === true,
        identity: { id: locals.uid || null, username: locals.un || null }
      });
      const { blocked, decision } = applyAuthz({ principal, op: `action:${actionKey}`, params });
      if (blocked) throw error(403, `Forbidden: ${decision.reason}`);
    }

    // Build action context
    // The tab that sent this (actionClient's x-client-id) — only a plain token,
    // since it is echoed to every member's socket.
    const rawClientId = request.headers.get('x-client-id') ?? '';
    const clientId = /^[A-Za-z0-9_-]{1,64}$/.test(rawClientId) ? rawClientId : undefined;

    const context: ActionContext = {
      userId,
      jwt,
      lang,
      fetch,
      ...(clientId ? { clientId } : {})
    };

    // Execute action
    const service = getActionService();
    const result = await service.executeAction(actionKey, params, context);

    // A timer moved from Telegram / MCP / the assistant has no member key on
    // this side: ask the member's devices to co-sign it ($lib/consent/cosign).
    // Only a genuine server-side caller can name a channel.
    const via = normalizeVia(body.via);
    if (result.success && via && isInternalRequest(request)) {
      await requestDeviceCosign({ actionKey, params, result: result.data, userId, via, fetch });
    }

    // Clear timeout
    clearTimeout(timeoutId);

    // Return result
    if (result.success) {
      return json({
        success: true,
        data: result.data,
        updateStrategy: result.updateStrategy
      });
    } else {
      // Map error codes to HTTP status codes
      const statusCode = statusForActionError(result.error?.code);

      return json(
        {
          success: false,
          error: result.error
        },
        { status: statusCode }
      );
    }

  } catch (e) {
    // Clear timeout
    clearTimeout(timeoutId);

    // Handle timeout errors
    if (e instanceof Error && e.name === 'AbortError') {
      console.error('Action request timed out');
      throw error(504, 'Gateway Timeout: The request took too long to process.');
    }

    // Re-throw SvelteKit errors
    if (e && typeof e === 'object' && 'status' in e && 'body' in e) {
      throw e;
    }

    // Handle unexpected errors
    console.error('Unexpected error in action endpoint:', e);
    throw error(500, e instanceof Error ? e.message : 'An internal server error occurred.');
  }
};
