/**
 * The full MCP door: https://api.1lev1.com/api/mcp. Every tool the key may use.
 * The handler lives in $lib/server/mcp/endpoint, shared with the core door.
 */
import { mcpDoorHandlers, OPTIONS } from '$lib/server/mcp/endpoint';

export const { GET, POST } = mcpDoorHandlers({ path: '/api/mcp' });
export { OPTIONS };
