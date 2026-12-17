import { describe, expect, it } from 'vitest';
import { grantedScope, MCP_SCOPES } from './scope';

describe('grantedScope', () => {
  it('keeps full access when nothing or only mcp is asked for', () => {
    expect(grantedScope(null)).toBe('mcp');
    expect(grantedScope('')).toBe('mcp');
    expect(grantedScope('mcp')).toBe('mcp');
  });

  it('is read-only only for mcp:read without mcp', () => {
    expect(grantedScope('mcp:read')).toBe('mcp:read');
    expect(grantedScope('  mcp:read  ')).toBe('mcp:read');
    expect(grantedScope('mcp mcp:read')).toBe('mcp');
  });

  it('ignores scopes it does not know', () => {
    expect(grantedScope('openid profile')).toBe('mcp');
    expect(grantedScope('openid mcp:read')).toBe('mcp:read');
  });

  it('offers both scopes', () => {
    expect([...MCP_SCOPES]).toEqual(['mcp', 'mcp:read']);
  });
});
