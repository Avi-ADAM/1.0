// src/lib/server/oauth/redirects.ts
//
// Which redirect_uris a client may register. This is the boundary that stops an
// attacker from registering a client that points our authorization code at
// their own server, so it is an allowlist and never a pattern match against
// user input.

import { env } from '$env/dynamic/private';

// claude.* covers Claude web, the mobile app and Claude Code cloud sessions.
// chatgpt.com / openai.com cover ChatGPT's custom connectors, whose callback is
// https://chatgpt.com/connector_platform_oauth_redirect. Anything else — a
// Gemini Enterprise tenant, a self-hosted n8n, a self-hosted agent — is added by
// the deployment through MCP_OAUTH_REDIRECT_HOSTS, which replaces this list.
// *.app.n8n.cloud is n8n Cloud: every workspace lives on its own single label
// (`acme.app.n8n.cloud`) and its MCP credential calls back to
// https://<workspace>.app.n8n.cloud/rest/oauth2-credential/callback. Any n8n
// Cloud workspace can register, exactly as any Claude or ChatGPT account can —
// the person still signs in and approves on our consent screen
// (PLAN_N8N_INTEGRATION N0.1).
// stav-group.com is a partner agent platform (callback
// https://stav-group.com/api/mcp-servers/oauth/callback, and the same path on
// www.stav-group.com) — the two exact hosts only, no wildcard, so no other
// subdomain of it can register.
// The three oauth-redirect*.googleusercontent.com hosts are Google's Connected
// Apps (Gemini app and Search AI Mode): its console registers by DCR and calls
// back to https://oauth-redirect{,-sandbox,-test}.googleusercontent.com/{r,a}/…
// (developers.google.com/connected-apps/mcp/oauth). Exact hosts only - never
// *.googleusercontent.com, which serves anyone's uploaded content.
//
// An entry with "://" in it is one exact redirect_uri, compared as a string,
// not a host. It is for clients with a single fixed callback, where the rest of
// the host is no business of ours, and the only way to name a custom scheme:
//  - Cursor (cursor.com/docs/mcp): the web callback; its desktop app now uses
//    localhost, and versions before that the cursor:// link.
//  - Mistral Le Chat. Mistral does not document it; other MCP vendors
//    allowlist it (kb.pigment.com/docs/connect-to-ai-platforms).
//  - VS Code registers both *.vscode.dev URIs together with its loopback ones
//    (vscode/src/vs/base/common/oauth.ts). One refused URI refuses the whole
//    registration, so the Insiders one has to be here too.
//  - Microsoft 365 Copilot plugins sign in through Teams.
//  - n8n Cloud's shared OAuth callback, which its newer credentials use
//    instead of the workspace's own /rest/oauth2-credential/callback (Pigment
//    and Zuora both allowlist it). Only this path: oauth.n8n.cloud is not a
//    workspace host, so it gets no wildcard.
//  - Meta Muse. The muse.ai callback is the one its developer platform
//    registers with (20.12.2026); its sign-in test adds the platform.muse.ai one
//    to the same registration, so both have to be here. The agent.meta.ai
//    one is what other MCP servers report for custom connectors
//    (github.com/koala73/worldmonitor/issues/9527). The hand-registered
//    `meta-muse` client (staticClients.ts) is separate and keeps its secret.
// global.consent.azure-apim.net is Copilot Studio / Power Platform. Each
// connector gets its own path under /redirect/, so it can only be a host.
const DEFAULT_ALLOWED = [
  'claude.ai',
  '*.claude.ai',
  'claude.com',
  '*.claude.com',
  'chatgpt.com',
  '*.chatgpt.com',
  'openai.com',
  '*.openai.com',
  'stav-group.com',
  'www.stav-group.com',
  '*.app.n8n.cloud',
  'oauth-redirect.googleusercontent.com',
  'oauth-redirect-sandbox.googleusercontent.com',
  'oauth-redirect-test.googleusercontent.com',
  'global.consent.azure-apim.net',
  'https://teams.microsoft.com/api/platform/v1.0/oAuthRedirect',
  'https://vscode.dev/redirect',
  'https://insiders.vscode.dev/redirect',
  'https://www.cursor.com/agents/mcp/oauth/callback',
  'cursor://anysphere.cursor-mcp/oauth/callback',
  'https://callback.mistral.ai/v1/integrations_auth/oauth2_callback',
  'https://oauth.n8n.cloud/oauth2/callback',
  'https://muse.ai/api/hatch/oauth/callback',
  'https://platform.muse.ai/oauth/credential-test/callback',
  'https://agent.meta.ai/api/hatch/oauth/callback'
].join(',');

function allowedEntries(): string[] {
  return (env.MCP_OAUTH_REDIRECT_HOSTS ?? DEFAULT_ALLOWED)
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);
}

const isExactUri = (entry: string) => entry.includes('://');

function hostMatches(hostname: string, pattern: string): boolean {
  if (pattern === hostname) return true;
  // `*.example.com` matches exactly one leading label: `a.example.com` yes,
  // `a.b.example.com` no. A bare `*` is not a pattern we accept.
  if (pattern.startsWith('*.')) {
    const suffix = pattern.slice(2);
    if (!hostname.endsWith('.' + suffix)) return false;
    const label = hostname.slice(0, -(suffix.length + 1));
    return label.length > 0 && !label.includes('.');
  }
  return false;
}

export function isLocalhost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

/**
 * A redirect_uri is acceptable when it carries no fragment (RFC 6749 §3.1.2)
 * and is a loopback address (the CLI's callback), an allowlisted exact URI, or
 * an https URL on an allowlisted host.
 */
export function isAllowedRedirectUri(raw: string): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.hash) return false;
  if (isLocalhost(u.hostname)) return u.protocol === 'http:' || u.protocol === 'https:';

  const entries = allowedEntries();
  if (entries.some((e) => isExactUri(e) && e === raw)) return true;
  if (u.protocol !== 'https:') return false;
  return entries.some((e) => !isExactUri(e) && hostMatches(u.hostname.toLowerCase(), e.toLowerCase()));
}
