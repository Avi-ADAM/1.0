import { describe, expect, it } from 'vitest';
import { opportunityKeyRefusal } from './keyPolicy';

const W = 'opportunities:write' as const;

describe('opportunityKeyRefusal', () => {
  it('accepts the key minted for the member\'s agent, and a personal key', () => {
    expect(opportunityKeyRefusal({ project: null, scopes: ['opportunities:read', W] }, W)).toBeNull();
    expect(opportunityKeyRefusal({ project: null, scopes: null }, W)).toBeNull();
    expect(opportunityKeyRefusal({ project: null, scopes: { ops: ['mcp:post'] } }, W)).toBeNull();
  });

  it('a read-only agent key cannot file', () => {
    expect(opportunityKeyRefusal({ project: null, scopes: ['opportunities:read'] }, W)?.code).toBe('SCOPE_MISSING');
  });

  it('refuses a rikma key, a rikma-limited key and a revoked one', () => {
    expect(opportunityKeyRefusal({ project: { id: '89' }, scopes: [W] }, W)?.code).toBe('KEY_IS_RIKMA');
    expect(opportunityKeyRefusal({ project: null, scopes: { projects: ['89'] } }, W)?.code).toBe('KEY_LIMITED_TO_RIKMAS');
    expect(opportunityKeyRefusal({ project: null, scopes: ['89'] }, W)?.code).toBe('KEY_LIMITED_TO_RIKMAS');
    expect(opportunityKeyRefusal({ revoked: true, project: null, scopes: null }, W)?.status).toBe(401);
  });

  it('a sales key is not an opportunities key', () => {
    expect(opportunityKeyRefusal({ project: null, scopes: ['sales:report'] }, W)?.code).toBe('SCOPE_MISSING');
  });
});
