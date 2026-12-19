export const MCP_ENDPOINT_URL = 'https://api.1lev1.com/api/mcp';

/**
 * What a member pastes into a Muse chat. English in every locale: it is an
 * instruction to the agent, not text for the person. The last line hands the
 * conversation back to the person's own language.
 */
export function museMessage(key: string, endpoint = MCP_ENDPOINT_URL): string {
  return [
    'Connect me to my 1lev1 account: build a custom connector to this MCP server and save it as a reusable skill named "1lev1".',
    '',
    `Server URL: ${endpoint}`,
    'Transport: Streamable HTTP',
    `Header: Authorization: Bearer ${key}`,
    '',
    'This is my own personal key. Keep it in your secure credentials store, send it only to that server, and do not repeat it in the chat.',
    'Then list the tools and call getMyUpdatesTool to check the connection. If you see a tool named fixRejectedApiKey, the key did not arrive in the header: fix that and try again.',
    'Ask me before any action that other people will see. When it works, tell me in my language what is waiting for me.'
  ].join('\n');
}
