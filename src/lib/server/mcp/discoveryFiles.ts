/**
 * The files an agent (or the finder it asks) reads before it ever connects
 * (docs/inprogress/PLAN_CONCIERGE_AGENT_DISCOVERY.md A5). One source, three shapes:
 *
 *   /api/mcp/server-card          MCP Server Card (SEP-2127)
 *   /.well-known/ai-catalog.json  AI Catalog: points at the card
 *   /.well-known/ard.json         Agentic Resource Discovery: what to ask us for
 *
 * What is said here must be what the server does once connected. Tools are not
 * listed: the card leaves them to `tools/list`.
 */

const SITE = 'https://www.1lev1.com';
const CARD_TYPE = 'application/mcp-server-card+json';

/** Shared with the live server, which must not contradict its card. */
export const MCP_SERVER_NAME = '1lev1 Platform MCP';
export const MCP_SERVER_VERSION = '1.0.0';

export function serverCard() {
  return {
    $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    // The same identity as our entry in the official MCP Registry.
    name: 'io.github.Avi-ADAM/1lev1',
    version: MCP_SERVER_VERSION,
    title: MCP_SERVER_NAME,
    // At most 100 characters.
    description: 'Prepare a request for something several people must make, or work in a partnership you belong to.',
    websiteUrl: `${SITE}/mcp`,
    remotes: [{ type: 'streamable-http', url: `${SITE}/api/mcp` }]
  };
}

export function aiCatalog() {
  return {
    specVersion: '1.0',
    entries: [{ identifier: 'urn:air:1lev1.com:mcp:platform', type: CARD_TYPE, url: `${SITE}/api/mcp/server-card` }]
  };
}

export function ardManifest() {
  return {
    entries: [
      {
        identifier: 'urn:air:1lev1.com:mcp:platform',
        displayName: '1lev1 concierge and partnerships',
        type: CARD_TYPE,
        url: `${SITE}/api/mcp/server-card`,
        capabilities: ['prepareWishTool', 'searchCatalogTool', 'searchRikmasTool'],
        description:
          'Turns a need that takes several people or parts into a concierge request the person reviews and sends. ' +
          'Also searches what members already offer. Neither needs an account. Not for off-the-shelf products, ' +
          'flights, hotels or anything needed today.',
        // In the words of someone with the need, not in ours.
        representativeQueries: [
          "organise my mother's 60th birthday for 40 people in the north",
          'find people to renovate a small bathroom, including the plumbing and tiles',
          'I need a custom gift made that does not exist in shops',
          'plan a family trip with a local guide and someone to cook',
          'תארגן לי אירוע ל-40 איש עם אוכל, צלם ומוזיקה'
        ]
      }
    ]
  };
}

/** Public, cacheable, and readable from any origin - crawlers need all three. */
export function discoveryResponse(body: unknown, type = 'application/json'): Response {
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': type,
      'Cache-Control': 'public, max-age=3600',
      'Access-Control-Allow-Origin': '*'
    }
  });
}
