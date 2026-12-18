/**
 * Serve a 2025-era message that names its own protocol version in `_meta`.
 *
 * The MCP SDK under @mastra/mcp 2.x routes a request by its body: any message
 * whose `params._meta` carries `io.modelcontextprotocol/protocolVersion` is
 * taken for a 2026-07-28 ("modern") request, whatever version that key names.
 * When it names a 2025 version, the modern leg then refuses it with
 * `Unsupported protocol version: 2025-06-18` (HTTP 400) — a version this
 * endpoint does serve, on its `legacy: 'stateless'` leg.
 *
 * Some clients send exactly that: a 2025 handshake (`initialize`, answered
 * fine), then later requests that repeat the negotiated version in `_meta`.
 * In the 2025 protocol `_meta` keys are free-form and a server ignores one it
 * does not know, so the claim carries nothing those requests need. Taking it
 * out lets them reach the legacy leg, where the `MCP-Protocol-Version` header
 * is still checked against the versions that leg supports.
 *
 * Only a claim naming one of the known 2025-era versions is taken out. A claim
 * naming a 2026 version is a real modern request and is left alone; so is an
 * unknown version (`1999-01-01`), which is still answered with the
 * unsupported-version error and the list of supported versions, as the
 * protocol asks.
 */

/** The `_meta` key a 2026-07-28 request uses to name its protocol version. */
export const PROTOCOL_VERSION_META_KEY = 'io.modelcontextprotocol/protocolVersion';

/**
 * The 2025-era versions the legacy leg serves — the SDK's
 * SUPPORTED_PROTOCOL_VERSIONS (@modelcontextprotocol/core 2.4.0) minus the
 * modern ones. Copied rather than imported: that package is a dependency of
 * @mastra/mcp, not of this app.
 */
export const LEGACY_PROTOCOL_VERSIONS: readonly string[] = [
    '2025-11-25',
    '2025-06-18',
    '2025-03-26',
    '2024-11-05',
    '2024-10-07'
];

/** The SDK reads at most this much of a body; anything larger is its 413, not ours. */
const MAX_BODY_BYTES = 4 * 1024 * 1024;

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Takes a 2025-era version claim out of one JSON-RPC message, in place.
 * Returns whether anything changed.
 */
function dropLegacyClaim(message: unknown): boolean {
    if (!isPlainObject(message)) return false;
    const params = message.params;
    if (!isPlainObject(params)) return false;
    const meta = params._meta;
    if (!isPlainObject(meta) || !(PROTOCOL_VERSION_META_KEY in meta)) return false;
    const claimed = meta[PROTOCOL_VERSION_META_KEY];
    if (typeof claimed !== 'string' || !LEGACY_PROTOCOL_VERSIONS.includes(claimed)) return false;
    delete meta[PROTOCOL_VERSION_META_KEY];
    if (Object.keys(meta).length === 0) delete params._meta;
    return true;
}

/**
 * Rewrites a parsed body (one message or a batch). Returns the new body, or
 * `null` when there was nothing to take out.
 */
export function withoutLegacyClaims(body: unknown): unknown | null {
    if (Array.isArray(body)) {
        let changed = false;
        for (const element of body) changed = dropLegacyClaim(element) || changed;
        return changed ? body : null;
    }
    return dropLegacyClaim(body) ? body : null;
}

/**
 * The request to hand to the MCP server: the same request, or — when a body
 * message names a 2025-era version in `_meta` — a copy without that claim.
 * Never throws; anything it cannot read is passed on untouched for the SDK to
 * answer.
 */
export async function routeLegacyEnvelope(request: Request): Promise<Request> {
    if (request.method !== 'POST' || request.body === null) return request;
    if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('json')) return request;
    if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) return request;

    let text: string;
    try {
        text = await request.clone().text();
    } catch {
        return request;
    }
    // Cheap check before parsing: most traffic never carries the key.
    if (!text.includes(PROTOCOL_VERSION_META_KEY)) return request;

    let parsed: unknown;
    try {
        parsed = JSON.parse(text);
    } catch {
        return request;
    }
    const rewritten = withoutLegacyClaims(parsed);
    if (rewritten === null) return request;

    const headers = new Headers(request.headers);
    headers.delete('content-length');
    return new Request(request.url, {
        method: request.method,
        headers,
        body: JSON.stringify(rewritten),
        signal: request.signal
    });
}
