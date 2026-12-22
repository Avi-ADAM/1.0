/**
 * `subscriptions/listen` on /api/mcp — answered at once with "no such method".
 *
 * A 2026-era client opens it to hear about list changes (`listChanged`). This
 * endpoint builds a fresh server per request, so there is no one on the other
 * end to ever send a change: the stream stayed open and silent. `startHTTP`
 * resolves only when that stream ends, so the handler never returned, nginx cut
 * the request at 60 seconds with a 504, the client retried, and the server
 * built for each attempt was kept alive by its own keep-alive timer.
 *
 * The refusal is the one the MCP SDK gives a 2026 request for a method it does
 * not have (HTTP 404, JSON-RPC -32601), so a client reads it as "this server
 * does not do that" and goes on without it.
 */

const LISTEN_METHOD = 'subscriptions/listen';

type RpcMessage = { id?: string | number | null; method?: unknown; params?: { name?: unknown } };

/** The refusal for a `subscriptions/listen` body, or `null` for anything else. */
export function refuseListen(body: unknown): Response | null {
    const message = body as RpcMessage | null;
    if (message === null || typeof message !== 'object' || Array.isArray(message)) return null;
    if (message.method !== LISTEN_METHOD) return null;
    return new Response(
        JSON.stringify({
            jsonrpc: '2.0',
            id: message.id ?? null,
            error: { code: -32601, message: `Method not found: ${LISTEN_METHOD}` }
        }),
        { status: 404, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }
    );
}

/** What a body asks for, for the log: the method, and the tool of a `tools/call`. Never an argument. */
export function rpcLabel(body: unknown): string {
    if (Array.isArray(body)) return `batch of ${body.length}`;
    const message = body as RpcMessage | null;
    if (message === null || typeof message !== 'object' || typeof message.method !== 'string') return 'unreadable body';
    const method = message.method.slice(0, 60);
    const tool = method === 'tools/call' && typeof message.params?.name === 'string' ? message.params.name.slice(0, 80) : '';
    return (tool ? `${method} ${tool}` : method).replace(/[^\w./\- ]/g, '?');
}
