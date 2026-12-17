/**
 * The core MCP door: https://api.1lev1.com/api/mcp/core (toolProfiles.ts).
 * The everyday tools only, for connector directories that review a connector
 * tool by tool. Sign-in is required: there is no public listing here.
 *
 * A static route, so it wins over /api/mcp/[apiKey] - "core" is never read as a key.
 */
import { mcpDoorHandlers, OPTIONS } from '$lib/server/mcp/endpoint';
import { CORE_PROFILE } from '$lib/server/mcp/toolProfiles';

export const { GET, POST } = mcpDoorHandlers({ path: CORE_PROFILE.path, profile: CORE_PROFILE });
export { OPTIONS };
