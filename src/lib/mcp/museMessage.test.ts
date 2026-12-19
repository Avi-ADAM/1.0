import { describe, it, expect } from 'vitest';
import { museMessage, MCP_ENDPOINT_URL } from './museMessage';
import { MCP_ENDPOINT } from '$lib/server/mcp/keyDiagnosis';
import { MCP_TOOL_MANIFEST } from '$lib/server/mcp/toolManifest';

describe('museMessage', () => {
  it('carries the key as a Bearer header, once, with the real endpoint', () => {
    const text = museMessage('1lev1_7_abc');
    expect(text).toContain('Authorization: Bearer 1lev1_7_abc');
    expect(text.split('1lev1_7_abc')).toHaveLength(2);
    expect(MCP_ENDPOINT_URL).toBe(MCP_ENDPOINT);
    expect(text).toContain(MCP_ENDPOINT);
  });

  it('tests with a tool that exists and that a read-only key may call', () => {
    expect(MCP_TOOL_MANIFEST.getMyUpdatesTool.tier).toBe('read');
  });
});
