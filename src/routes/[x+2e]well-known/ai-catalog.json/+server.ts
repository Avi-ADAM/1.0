import type { RequestHandler } from './$types';
import { aiCatalog, discoveryResponse } from '$lib/server/mcp/discoveryFiles';

export const GET: RequestHandler = () => discoveryResponse(aiCatalog(), 'application/ai-catalog+json');
