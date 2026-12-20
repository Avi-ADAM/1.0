export const MCP_ENDPOINT_URL = 'https://api.1lev1.com/api/mcp';

/**
 * How Muse registers the key in its secure credential store. The slug must not
 * start with a digit ("1lev1" makes Muse's secure entry page fail with
 * "something went wrong"), and api_hosts takes the host only: the /api/mcp path
 * belongs to the MCP client's endpoint, not to the credential registration.
 */
export const MUSE_PROVIDER_SLUG = 'lev1';

/** The host Muse may send the key to, derived from the endpoint. */
export function museApiHost(endpoint = MCP_ENDPOINT_URL): string {
  return new URL(endpoint).host;
}

/**
 * What a member pastes into a Muse chat (step 1). English in every locale: it
 * is an instruction to the agent, not text for the person. The last line hands
 * the conversation back to the person's own language.
 *
 * It carries no key. Muse opens a secure credential box, and the member pastes
 * the key there (step 2), so the key never enters the chat.
 */
export function museMessage(endpoint = MCP_ENDPOINT_URL): string {
  const host = museApiHost(endpoint);
  const path = new URL(endpoint).pathname;
  return [
    'Connect me to my 1lev1 account: build a custom connector to this MCP server and save it as a reusable skill titled "1lev1".',
    '',
    `Server URL: ${endpoint}`,
    'Transport: Streamable HTTP',
    'Header: Authorization: Bearer <my personal 1lev1 API key>',
    '',
    'Do not ask me to paste my key in the chat. Create a secure credential entry link for me with exactly these registration details, and I will paste my own key there:',
    `- provider slug: ${MUSE_PROVIDER_SLUG}   (NOT "1lev1" — a slug starting with a digit makes the secure page fail with "something went wrong")`,
    '- auth_scheme: api_key',
    '- placement: bearer_header',
    `- api_hosts: ["${host}"]   (host only, no path — the ${path} path belongs in the MCP client endpoint, not in the credential registration)`,
    '',
    `Keep my key in your secure credentials store, send it only to that server, and never repeat it in the chat. The skill title is "1lev1"; its internal name can be "${MUSE_PROVIDER_SLUG}".`,
    '',
    // A missing header and a rejected key look different on this server: with
    // no key it answers 401 or lists only the sign-up tools; fixRejectedApiKey
    // appears only when a key arrived and was refused (src/routes/api/mcp).
    `After I save the key, build the MCP client with endpoint ${endpoint}, list the tools, and call getMyUpdatesTool to check the connection.`,
    'If the server answers 401, or lists only sign-up tools such as howToConnect and createNewApiKey, the key did not arrive in the header: fix that and try again.',
    'If you see a tool named fixRejectedApiKey, the key arrived but was rejected: call it and tell me what it says, because I need to create a new key.',
    'Ask me before any action that other people will see. When it works, tell me in my language what is waiting for me.'
  ].join('\n');
}
