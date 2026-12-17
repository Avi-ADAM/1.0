/**
 * The core door's tool list (/api/mcp/core) - what a connector directory
 * reviews. A tool that drifts out of the manifest, or a shop / customers /
 * Growth tool that drifts in, is a CI failure rather than a surprise in review.
 */
import { describe, expect, it } from 'vitest';
import { CORE_PROFILE, CORE_TOOL_NAMES } from './toolProfiles';
import { MCP_TOOL_MANIFEST, mcpAnnotations } from './toolManifest';
import { MCP_CORE_INSTRUCTIONS } from './instructions';

describe('core tool profile', () => {
  it('names only tools the manifest has, each once', () => {
    expect(new Set(CORE_TOOL_NAMES).size).toBe(CORE_TOOL_NAMES.length);
    for (const name of CORE_TOOL_NAMES) expect(MCP_TOOL_MANIFEST, name).toHaveProperty(name);
  });

  it('is about 55 tools', () => {
    expect(CORE_TOOL_NAMES.length).toBeGreaterThanOrEqual(50);
    expect(CORE_TOOL_NAMES.length).toBeLessThanOrEqual(60);
  });

  it('leaves out the shop, finding customers, Growth and the no-account tools', () => {
    for (const name of CORE_TOOL_NAMES) {
      const entry = MCP_TOOL_MANIFEST[name];
      expect(entry.audience, `${name}: operators only`).toBeUndefined();
      expect(name, name).not.toMatch(/Product|Shop|Order|Prospect|Lead|^growth|Upload|Shipping|Categor/);
      expect(entry.tier, `${name}: needs a grant`).not.toBe('sharedWrite');
      expect(entry.tier, `${name}: applies to shared rikma records at once`).not.toBe('rikmaWrite');
    }
    for (const name of ['prepareSignup', 'getPlatformInfo', 'howToConnect', 'createNewApiKey']) {
      expect(CORE_PROFILE.tools.has(name), name).toBe(false);
    }
  });

  it('is mostly read-only', () => {
    const readOnly = CORE_TOOL_NAMES.filter((n) => mcpAnnotations(MCP_TOOL_MANIFEST[n]).readOnlyHint);
    expect(readOnly.length).toBeGreaterThan(CORE_TOOL_NAMES.length / 2);
  });

  it('its instructions name only tools of the profile', () => {
    const named = new Set(MCP_CORE_INSTRUCTIONS.match(/\b[a-z][A-Za-z]+Tool\b/g) ?? []);
    expect(named.size).toBeGreaterThan(30);
    for (const name of named) expect(CORE_PROFILE.tools.has(name), `core instructions name ${name}`).toBe(true);
  });

  it('its instructions say what happens at once and what no tool does', () => {
    expect(MCP_CORE_INSTRUCTIONS).toContain('No tool votes');
    expect(MCP_CORE_INSTRUCTIONS).toContain('At once, as the user');
  });
});
