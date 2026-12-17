// src/lib/server/oauth/scope.ts
//
// The OAuth scopes the MCP connector offers. `mcp` is full access (what every
// connection had until now); `mcp:read` is a connection that can only read -
// the consent page mints a key limited to read-only tools (MCP_READ_ONLY_SCOPES),
// and the MCP guard enforces it on every call.

export const MCP_SCOPES = ['mcp', 'mcp:read'] as const;
export type McpScope = (typeof MCP_SCOPES)[number];

/**
 * The scope an /oauth/authorize request gets. Read-only only when the client
 * asked for `mcp:read` and not for `mcp`; anything else - no scope, unknown
 * tokens, both - keeps today's full access. Unknown tokens are ignored rather
 * than refused, as RFC 6749 §3.3 allows, so a client that sends extra scopes
 * still connects.
 */
export function grantedScope(requested: string | null | undefined): McpScope {
  const tokens = new Set(String(requested ?? '').split(/\s+/).filter(Boolean));
  return tokens.has('mcp:read') && !tokens.has('mcp') ? 'mcp:read' : 'mcp';
}
