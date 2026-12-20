import { describe, it, expect, vi } from 'vitest';

// No MCP_OAUTH_REDIRECT_HOSTS here on purpose: this file covers the built-in
// list a deployment gets when it configures nothing, which is what decides
// whether ChatGPT can register at all. oauth.test.ts overrides the list, so it
// cannot see this.
vi.mock('$env/dynamic/private', () => ({ env: {} }));

const { isAllowedRedirectUri } = await import('./redirects.js');

describe('default redirect allowlist', () => {
  it('accepts the Claude surfaces', () => {
    expect(isAllowedRedirectUri('https://claude.ai/api/mcp/auth_callback')).toBe(true);
    expect(isAllowedRedirectUri('https://claude.com/api/mcp/auth_callback')).toBe(true);
  });

  it("accepts ChatGPT's connector callback", () => {
    expect(isAllowedRedirectUri('https://chatgpt.com/connector_platform_oauth_redirect')).toBe(true);
    expect(isAllowedRedirectUri('https://platform.openai.com/cb')).toBe(true);
  });

  it("accepts stav-group's MCP callback (bare and www), but no other subdomain", () => {
    expect(isAllowedRedirectUri('https://stav-group.com/api/mcp-servers/oauth/callback')).toBe(true);
    expect(isAllowedRedirectUri('https://www.stav-group.com/api/mcp-servers/oauth/callback')).toBe(true);
    expect(isAllowedRedirectUri('https://www.stav-group.com.evil.com/api/mcp-servers/oauth/callback')).toBe(false);
    expect(isAllowedRedirectUri('https://x.stav-group.com/api/mcp-servers/oauth/callback')).toBe(false);
    expect(isAllowedRedirectUri('http://stav-group.com/api/mcp-servers/oauth/callback')).toBe(false);
  });

  it("accepts an n8n Cloud workspace's credential callback, one label deep only", () => {
    expect(isAllowedRedirectUri('https://acme.app.n8n.cloud/rest/oauth2-credential/callback')).toBe(true);
    expect(isAllowedRedirectUri('https://app.n8n.cloud/rest/oauth2-credential/callback')).toBe(false);
    expect(isAllowedRedirectUri('https://a.b.app.n8n.cloud/rest/oauth2-credential/callback')).toBe(false);
    expect(isAllowedRedirectUri('https://acme.app.n8n.cloud.evil.com/rest/oauth2-credential/callback')).toBe(false);
    expect(isAllowedRedirectUri('http://acme.app.n8n.cloud/rest/oauth2-credential/callback')).toBe(false);
    // n8n Cloud's shared callback, as one exact URI.
    expect(isAllowedRedirectUri('https://oauth.n8n.cloud/oauth2/callback')).toBe(true);
    expect(isAllowedRedirectUri('https://oauth.n8n.cloud/other')).toBe(false);
    expect(isAllowedRedirectUri('http://oauth.n8n.cloud/oauth2/callback')).toBe(false);
    // n8n.cloud itself and self-hosted n8n are not covered by the default list.
    expect(isAllowedRedirectUri('https://n8n.example.com/rest/oauth2-credential/callback')).toBe(false);
  });

  it("accepts Google Connected Apps' six callbacks, and nothing else on googleusercontent.com", () => {
    for (const host of [
      'oauth-redirect.googleusercontent.com',
      'oauth-redirect-sandbox.googleusercontent.com',
      'oauth-redirect-test.googleusercontent.com'
    ]) {
      expect(isAllowedRedirectUri(`https://${host}/r/1lev1`)).toBe(true);
      expect(isAllowedRedirectUri(`https://${host}/a/1lev1`)).toBe(true);
      expect(isAllowedRedirectUri(`http://${host}/r/1lev1`)).toBe(false);
    }
    // Anyone can put a page on googleusercontent.com, so no wildcard.
    expect(isAllowedRedirectUri('https://evil.googleusercontent.com/r/x')).toBe(false);
    expect(isAllowedRedirectUri('https://lh3.googleusercontent.com/r/x')).toBe(false);
    expect(isAllowedRedirectUri('https://oauth-redirect.googleusercontent.com.evil.com/r/x')).toBe(false);
  });

  it('accepts every redirect_uri VS Code registers in one request', () => {
    for (const uri of [
      'https://insiders.vscode.dev/redirect',
      'https://vscode.dev/redirect',
      'http://127.0.0.1/',
      'http://127.0.0.1:33418/'
    ]) {
      expect(isAllowedRedirectUri(uri)).toBe(true);
    }
  });

  it("accepts Cursor's, Le Chat's and Microsoft 365 Copilot's fixed callbacks", () => {
    for (const uri of [
      'https://www.cursor.com/agents/mcp/oauth/callback',
      'http://localhost:8787/callback',
      'cursor://anysphere.cursor-mcp/oauth/callback',
      'https://callback.mistral.ai/v1/integrations_auth/oauth2_callback',
      'https://teams.microsoft.com/api/platform/v1.0/oAuthRedirect'
    ]) {
      expect(isAllowedRedirectUri(uri)).toBe(true);
    }
  });

  it('accepts a fixed callback as one exact URI, not as its host or scheme', () => {
    for (const uri of [
      'https://www.cursor.com/elsewhere',
      'https://www.cursor.com/agents/mcp/oauth/callback/../../x',
      'http://www.cursor.com/agents/mcp/oauth/callback',
      'cursor://evil.extension/oauth/callback',
      'cursor://anysphere.cursor-mcp/oauth/callback#x',
      'vscode://anysphere.cursor-mcp/oauth/callback',
      'https://callback.mistral.ai/other',
      'https://vscode.dev/redirect?url=https://evil.com',
      'https://teams.microsoft.com/l/app/x',
      'javascript://www.cursor.com/agents/mcp/oauth/callback'
    ]) {
      expect(isAllowedRedirectUri(uri)).toBe(false);
    }
  });

  it("accepts any Copilot Studio connector's callback, on its one host only", () => {
    expect(isAllowedRedirectUri('https://global.consent.azure-apim.net/redirect/new-5f1lev1')).toBe(true);
    expect(isAllowedRedirectUri('http://global.consent.azure-apim.net/redirect/x')).toBe(false);
    expect(isAllowedRedirectUri('https://evil.azure-apim.net/redirect/x')).toBe(false);
    expect(isAllowedRedirectUri('https://evil.consent.azure-apim.net/redirect/x')).toBe(false);
  });

  it("accepts Meta Muse's three callbacks, and nothing else on Meta's hosts", () => {
    expect(isAllowedRedirectUri('https://muse.ai/api/hatch/oauth/callback')).toBe(true);
    expect(isAllowedRedirectUri('https://platform.muse.ai/oauth/credential-test/callback')).toBe(true);
    expect(isAllowedRedirectUri('https://agent.meta.ai/api/hatch/oauth/callback')).toBe(true);
    for (const uri of [
      'http://agent.meta.ai/api/hatch/oauth/callback',
      'https://agent.meta.ai/api/hatch/oauth/callback/x',
      'https://agent.meta.ai/api/hatch/oauth/callback?x=1',
      'https://agent.meta.ai/other',
      'http://muse.ai/api/hatch/oauth/callback',
      'https://muse.ai/other',
      'https://platform.muse.ai/other',
      'http://platform.muse.ai/oauth/credential-test/callback',
      'https://evil.muse.ai/api/hatch/oauth/callback',
      'https://muse.ai.evil.com/api/hatch/oauth/callback',
      'https://agent.meta.ai.evil.com/api/hatch/oauth/callback',
      'https://meta.ai/api/hatch/oauth/callback'
    ]) {
      expect(isAllowedRedirectUri(uri)).toBe(false);
    }
  });

  it('still refuses lookalikes and deeper subdomains', () => {
    expect(isAllowedRedirectUri('https://chatgpt.com.evil.com/cb')).toBe(false);
    expect(isAllowedRedirectUri('https://a.b.chatgpt.com/cb')).toBe(false);
    expect(isAllowedRedirectUri('http://chatgpt.com/cb')).toBe(false);
  });

  it('does not silently allow a host nobody configured', () => {
    // Gemini Enterprise and friends must be added through the env var; the
    // default list is not a blanket "any big AI vendor" rule.
    expect(isAllowedRedirectUri('https://vertexaisearch.cloud.google.com/cb')).toBe(false);
  });
});
