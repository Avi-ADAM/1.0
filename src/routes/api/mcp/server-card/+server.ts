import type { RequestHandler } from './$types';
import { discoveryResponse, serverCard } from '$lib/server/mcp/discoveryFiles';

export const GET: RequestHandler = () => discoveryResponse(serverCard(), 'application/mcp-server-card+json');
