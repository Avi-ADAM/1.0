export const MCP_ENDPOINT_URL = 'https://api.1lev1.com/api/mcp';

/**
 * What a member pastes into a Muse chat. English in every locale: it is an
 * instruction to the agent, not text for the person. The last line hands the
 * conversation back to the person's own language.
 *
 * It carries no key and asks for none. Muse registers itself (DCR, with its
 * agent.meta.ai callback, oauth/redirects.ts), the member signs in to 1lev1 and
 * approves on our own consent screen, and the token never enters the chat.
 * Confirmed from a real Muse chat on 20.12.2026.
 *
 * `readOnly` asks for the `mcp:read` scope: the token then lists and calls only
 * read tools, and the server re-checks it on every call (oauth/scope.ts).
 */
export function museMessage({
  endpoint = MCP_ENDPOINT_URL,
  readOnly = false
}: { endpoint?: string; readOnly?: boolean } = {}): string {
  return [
    'Connect me to 1lev1 with a custom MCP connector, and save it as a skill titled "1lev1" (internal name "lev1").',
    `Server URL: ${endpoint}`,
    'Transport: Streamable HTTP',
    `Auth: OAuth 2.1 with PKCE (S256). Discover the endpoints from the server's metadata, register yourself with dynamic client registration using your own callback URL, and request the scope "${readOnly ? 'mcp:read' : 'mcp'}".`,
    'Give me the sign-in link. Do not ask me for a password or an API key in the chat.',
    'After I approve, list the tools and call getMyUpdatesTool to check the connection.',
    'Ask me before any action that other people will see. When it works, tell me in my language what is waiting for me.'
  ].join('\n');
}
