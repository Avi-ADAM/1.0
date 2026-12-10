/**
 * Which API keys may file opportunities over REST (`/api/v1/opportunities`).
 *
 * An opportunity is the key owner's private record, so the key must speak for
 * the member, not for a rikma:
 *  - a key minted for this alone — flat `['opportunities:read', 'opportunities:write']`,
 *    no rikma (Settings → "a key for my agent"); the narrowest, and the one to
 *    hand an outside agent;
 *  - a personal key (no rikma, scopes absent or `{ ops }`) — it already speaks
 *    for the whole account, so it may do this too.
 * Refused: a rikma key (it belongs to a rikma, not a person), a key limited to
 * some rikmas, and a capability key that does not name the scope.
 */

/** The rikma limit, read as `normalizeApiKeyScopes` reads it (a legacy array is project ids). */
function limitedToRikmas(raw: unknown): boolean {
  if (Array.isArray(raw)) return raw.some((s) => String(s) !== '');
  if (raw && typeof raw === 'object') {
    const projects = (raw as Record<string, unknown>).projects;
    return Array.isArray(projects) && projects.some((s) => String(s) !== '');
  }
  return false;
}

export type OpportunityScope = 'opportunities:read' | 'opportunities:write';

export interface KeyRefusal {
  status: 401 | 403;
  code: string;
  message: string;
}

export function opportunityKeyRefusal(
  key: { revoked?: boolean; project?: { id: string } | null; scopes: unknown },
  scope: OpportunityScope
): KeyRefusal | null {
  if (key.revoked) return { status: 401, code: 'KEY_REVOKED', message: 'API key has been revoked' };
  if (key.project?.id != null && String(key.project.id) !== '') {
    return {
      status: 403,
      code: 'KEY_IS_RIKMA',
      message:
        'This key belongs to a rikma. Opportunities go into a person\'s own box: mint "a key for my agent" in Settings -> Agents & MCP.'
    };
  }
  const raw = key.scopes;
  if (Array.isArray(raw) && raw.some((s) => String(s).includes(':'))) {
    const grants = raw.map(String);
    return grants.includes(scope)
      ? null
      : { status: 403, code: 'SCOPE_MISSING', message: `API key is missing the "${scope}" scope` };
  }
  if (limitedToRikmas(raw)) {
    return {
      status: 403,
      code: 'KEY_LIMITED_TO_RIKMAS',
      message: 'This key is limited to some rikmas and cannot reach the owner\'s personal records.'
    };
  }
  return null;
}
