import { describe, it, expect } from 'vitest';
import { museMessage, MCP_ENDPOINT_URL } from './museMessage';
import { MCP_ENDPOINT } from '$lib/server/mcp/keyDiagnosis';
import { MCP_TOOL_MANIFEST } from '$lib/server/mcp/toolManifest';
import { MCP_SCOPES } from '$lib/server/oauth/scope';

const [SCOPE_FULL, SCOPE_READ] = MCP_SCOPES;

describe('museMessage', () => {
  it('points at the real endpoint', () => {
    expect(MCP_ENDPOINT_URL).toBe(MCP_ENDPOINT);
    expect(museMessage()).toContain(`Server URL: ${MCP_ENDPOINT}`);
  });

  it('connects through OAuth and never asks for a key or a password', () => {
    const text = museMessage();
    expect(text).toContain('dynamic client registration');
    expect(text).toContain('PKCE (S256)');
    expect(text).toContain('Do not ask me for a password or an API key in the chat');
    expect(text).not.toMatch(/Bearer|1lev1_\d+_/);
  });

  it('asks for the scope the server knows, read-only on request', () => {
    expect(museMessage()).toContain(`request the scope "${SCOPE_FULL}"`);
    expect(museMessage({ readOnly: true })).toContain(`request the scope "${SCOPE_READ}"`);
  });

  it('tests with a tool that exists and that a read-only connection may call', () => {
    expect(museMessage()).toContain('getMyUpdatesTool');
    expect(MCP_TOOL_MANIFEST.getMyUpdatesTool.tier).toBe('read');
  });
});
