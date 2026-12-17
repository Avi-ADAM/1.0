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
const DEFAULT_HOSTS =
  'claude.ai,*.claude.ai,claude.com,*.claude.com,chatgpt.com,*.chatgpt.com,openai.com,*.openai.com,stav-group.com,www.stav-group.com,*.app.n8n.cloud,oauth-redirect.googleusercontent.com,oauth-redirect-sandbox.googleusercontent.com,oauth-redirect-test.googleusercontent.com';

function allowedHosts(): string[] {
  return (env.MCP_OAUTH_REDIRECT_HOSTS ?? DEFAULT_HOSTS)
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
}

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
 * A redirect_uri is acceptable when it is an http(s) URL, carries no fragment
 * (RFC 6749 §3.1.2), and is either a loopback address (the CLI's callback) or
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
  if (u.protocol !== 'https:') return false;
  return allowedHosts().some((p) => hostMatches(u.hostname.toLowerCase(), p));
}
