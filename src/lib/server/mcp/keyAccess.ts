/**
 * What a verified API key may reach over MCP.
 *
 * Three kinds of key share one `api-key` collection:
 *  - personal  — `npx 1lev1-mcp`, Settings → API keys, an OAuth token. No rikma
 *                relation; `scopes` is absent or `{ projects?, ops? }`. Reaches
 *                every rikma its owner belongs to, optionally narrowed.
 *  - MCP rikma — the rikma's context tab (`purpose:'mcp'`, mcpRikmaKey): a rikma
 *                relation and `{ projects:[pid] }`. Reaches that rikma only.
 *  - integration — the rikma's API page / the sales panel: a rikma relation and
 *                a FLAT array of capability strings (`['orders:read']`). Made for
 *                one system talking to one rikma's REST API.
 *
 * `normalizeApiKeyScopes` reads a flat array as legacy project ids, so before
 * this an integration key reached MCP as a key "limited to rikma `orders:read`"
 * - a rikma that does not exist - while its real rikma relation was never read.
 * Every rikma tool then refused it, and every tool with no rikma input
 * (getMyUpdates, listMyMatches, wishes, conversations, …) answered for the whole
 * account. Here the relation is authoritative and an integration key gets only
 * the tools its capabilities name (`keyScope` in toolManifest).
 */

import { normalizeApiKeyScopes } from '$lib/server/apiKeys';

export interface McpKeyAccess {
  /** Rikmot the key is limited to. Absent ⇒ every rikma its owner belongs to. */
  projects?: string[];
  /** `mcp:*` op scopes of a personal key (tierAllowed). */
  ops: string[];
  /**
   * Present only for an integration key: its capability strings. The key may
   * call nothing over MCP but rikma tools whose `keyScope` is one of these.
   */
  integrationGrants?: string[];
}

/** A flat array of capability strings (`sales:report`, `orders:read`) — not legacy project ids. */
function isCapabilityList(raw: unknown): raw is unknown[] {
  return Array.isArray(raw) && raw.some((s) => String(s).includes(':'));
}

/**
 * Capabilities a key may carry WITHOUT a rikma: the member's own agent working
 * for the member alone (PLAN_DISCOVERY_NETWORK §6.2). A key holding only these
 * reaches the `personal` tools whose `keyScope` it names — and nothing else:
 * not the member's rikmas, not their wishes, not their conversations.
 */
export const PERSONAL_CAPABILITIES = ['opportunities:read', 'opportunities:write'] as const;

function isPersonalCapabilityList(grants: string[]): boolean {
  return grants.length > 0 && grants.every((g) => (PERSONAL_CAPABILITIES as readonly string[]).includes(g));
}

export function mcpKeyAccess(key: { project?: { id: string } | null; scopes: unknown }): McpKeyAccess {
  const pid = key.project?.id != null && String(key.project.id) !== '' ? String(key.project.id) : null;

  if (isCapabilityList(key.scopes)) {
    const grants = (key.scopes as unknown[]).map(String).filter(Boolean);
    // A personal capability key: no rikma, and none needed — its tools are the
    // member's own box. `projects` stays absent, which `personalAllows` needs.
    if (!pid && isPersonalCapabilityList(grants)) return { ops: [], integrationGrants: grants };
    return {
      // An integration key with no rikma reaches nothing: `projects` must never
      // be empty here, because an empty list reads as "unrestricted".
      projects: [pid ?? '__no_rikma__'],
      ops: [],
      integrationGrants: (key.scopes as unknown[]).map(String).filter(Boolean)
    };
  }

  const normalized = normalizeApiKeyScopes(key.scopes);
  return {
    // The rikma the key was minted for wins over anything in its JSON.
    ...(pid ? { projects: [pid] } : normalized?.projects?.length ? { projects: normalized.projects } : {}),
    ops: normalized?.ops ?? []
  };
}

/** Whether an integration key may list/call a tool with this policy. Personal and MCP rikma keys: always. */
export function integrationAllows(
  policy: { keyScope?: string; project?: string; personal?: true },
  access: Pick<McpKeyAccess, 'integrationGrants'>
): boolean {
  if (!access.integrationGrants) return true;
  if (!policy.keyScope || !access.integrationGrants.includes(policy.keyScope)) return false;
  // A rikma tool on the key's own rikma, or a personal tool for a personal capability.
  return !!policy.project || !!policy.personal;
}

/** Whether a key may see a `personal` tool: only a key that is not limited to some rikmas. */
export function personalAllows(policy: { personal?: true }, access: Pick<McpKeyAccess, 'projects'>): boolean {
  return !policy.personal || !access.projects?.length;
}
