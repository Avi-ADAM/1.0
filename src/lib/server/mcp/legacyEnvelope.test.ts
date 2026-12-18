/**
 * A 2025-era request that repeats its protocol version in `_meta` reaches the
 * legacy leg instead of being refused as an unsupported 2026 request — checked
 * against the real MCP server, through `startHTTP`, the way /api/mcp calls it.
 */
import { describe, expect, it } from 'vitest';
import { MCPServer } from '@mastra/mcp';
import { createTool } from '@mastra/core/tools';
import { toReqRes, toFetchResponse } from 'fetch-to-node';
import { z } from 'zod';

import { PROTOCOL_VERSION_META_KEY, routeLegacyEnvelope, withoutLegacyClaims } from './legacyEnvelope';

const ENDPOINT = 'http://localhost/api/mcp';

function makeServer() {
  return new MCPServer({
    id: 'legacy-envelope-test',
    name: 'legacy-envelope-test',
    version: '0.0.0',
    legacy: 'stateless',
    tools: {
      ping: createTool({
        id: 'ping',
        description: 'ping',
        inputSchema: z.object({}),
        execute: async () => ({ ok: true })
      })
    }
  });
}

/** One POST, answered the way /api/mcp answers it. */
async function post(body: unknown, { version = '2025-06-18', route = true } = {}) {
  let request = new Request(ENDPOINT, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'mcp-protocol-version': version
    },
    body: JSON.stringify(body)
  });
  if (route) request = await routeLegacyEnvelope(request);
  const { req, res } = toReqRes(request);
  await makeServer().startHTTP({ url: new URL(ENDPOINT), httpPath: '/api/mcp', req: req as any, res: res as any });
  const out = await toFetchResponse(res);
  return { status: out.status, text: await out.text() };
}

/** tools/list carrying a whole per-request envelope, version and all. */
const listWithClaim = (version: string) => ({
  jsonrpc: '2.0',
  id: 2,
  method: 'tools/list',
  params: {
    _meta: {
      [PROTOCOL_VERSION_META_KEY]: version,
      'io.modelcontextprotocol/clientInfo': { name: 'probe', version: '0.1' },
      'io.modelcontextprotocol/clientCapabilities': {}
    }
  }
});

describe('a 2025 request that names its version in _meta', () => {
  it('is refused without the rewrite (the bug in the logs)', async () => {
    const { status, text } = await post(listWithClaim('2025-06-18'), { route: false });
    expect(status).toBe(400);
    expect(text).toContain('Unsupported protocol version: 2025-06-18');
  });

  it('is served with it', async () => {
    const { status, text } = await post(listWithClaim('2025-06-18'));
    expect(status).toBe(200);
    expect(text).toContain('"ping"');
  });

  it('works for a notification too', async () => {
    const { status } = await post({
      jsonrpc: '2.0',
      method: 'notifications/initialized',
      params: { _meta: { [PROTOCOL_VERSION_META_KEY]: '2025-06-18' } }
    });
    expect(status).toBe(202);
  });

  it('still refuses a version nobody supports', async () => {
    const { status, text } = await post(listWithClaim('1999-01-01'), { version: '1999-01-01' });
    expect(status).toBe(400);
    expect(text).toContain('1999-01-01');
  });
});

describe('plain traffic is untouched', () => {
  it('an ordinary 2025 initialize still works', async () => {
    const { status, text } = await post({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '0' } }
    });
    expect(status).toBe(200);
    expect(text).toContain('2025-06-18');
  });

  it('passes the very same request on when there is no claim', async () => {
    const request = new Request(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' })
    });
    expect(await routeLegacyEnvelope(request)).toBe(request);
  });

  it('leaves a 2026 claim and an unknown one alone, keeps other _meta keys', () => {
    expect(withoutLegacyClaims(listWithClaim('2026-07-28'))).toBeNull();
    expect(withoutLegacyClaims(listWithClaim('1999-01-01'))).toBeNull();
    const kept = withoutLegacyClaims({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/list',
      params: { _meta: { [PROTOCOL_VERSION_META_KEY]: '2025-03-26', progressToken: 7 } }
    }) as any;
    expect(kept.params._meta).toEqual({ progressToken: 7 });
  });

  it('rewrites every message of a batch', () => {
    const out = withoutLegacyClaims([listWithClaim('2025-06-18'), listWithClaim('2024-11-05')]) as any[];
    expect(out.every((m) => !(PROTOCOL_VERSION_META_KEY in m.params._meta))).toBe(true);
  });
});
