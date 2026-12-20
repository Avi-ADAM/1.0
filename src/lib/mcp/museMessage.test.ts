import { describe, it, expect } from 'vitest';
import { museMessage, museApiHost, MCP_ENDPOINT_URL, MUSE_PROVIDER_SLUG } from './museMessage';
import { MCP_ENDPOINT } from '$lib/server/mcp/keyDiagnosis';
import { MCP_TOOL_MANIFEST } from '$lib/server/mcp/toolManifest';

describe('museMessage', () => {
  it('points at the real endpoint and carries no key', () => {
    const text = museMessage();
    expect(MCP_ENDPOINT_URL).toBe(MCP_ENDPOINT);
    expect(text).toContain(`Server URL: ${MCP_ENDPOINT}`);
    expect(text).toContain('Authorization: Bearer <my personal 1lev1 API key>');
    expect(text).not.toMatch(/1lev1_\d+_/);
    expect(text).toContain('Do not ask me to paste my key in the chat');
  });

  it('registers the credential the way Muse accepts it', () => {
    const text = museMessage();
    // A slug starting with a digit breaks Muse's secure entry page.
    expect(MUSE_PROVIDER_SLUG).toMatch(/^[a-z]/);
    expect(text).toContain(`- provider slug: ${MUSE_PROVIDER_SLUG} `);
    expect(text).toContain('- auth_scheme: api_key');
    expect(text).toContain('- placement: bearer_header');
    // Host only: the path belongs to the client endpoint, not the credential.
    expect(museApiHost()).toBe('api.1lev1.com');
    expect(text).toContain('- api_hosts: ["api.1lev1.com"]');
  });

  it('names the repair tool the server really exposes for a rejected key', () => {
    expect(museMessage()).toContain('fixRejectedApiKey');
  });

  it('tests with a tool that exists and that a read-only key may call', () => {
    expect(museMessage()).toContain('getMyUpdatesTool');
    expect(MCP_TOOL_MANIFEST.getMyUpdatesTool.tier).toBe('read');
  });
});
