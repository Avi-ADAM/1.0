import type { RequestHandler } from './$types';
import { ardManifest, discoveryResponse } from '$lib/server/mcp/discoveryFiles';

export const GET: RequestHandler = () => discoveryResponse(ardManifest());
