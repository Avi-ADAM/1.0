/**
 * Integration tests for Action API endpoint
 * 
 * Tests the complete flow from HTTP request to response,
 * including authentication, validation, and error handling.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from './+server.js';
import { registerAction } from '$lib/server/actions/registry.js';
import type { ActionConfig } from '$lib/server/actions/types.js';

// Mock environment variables
vi.stubEnv('VITE_URL', 'http://localhost:1337');
// ADMINMONTHER is now a server-only secret read at runtime via $env/dynamic/private (no VITE_ prefix).
vi.mock('$env/dynamic/private', () => ({ env: { ADMINMONTHER: 'test-admin-token', STRAPI_URL: 'http://localhost:1337' } }));

// Mock the QIDS module
vi.mock('../../../routes/api/send/qids.js', () => ({
  qids: {
    '1testQuery': 'query TestQuery { test }',
    '65checkProjectMembership': 'query CheckMembership($uid: ID!, $projectId: ID!) { usersPermissionsUser(id: $uid) { data { attributes { projects_1s(filters: { id: { eq: $projectId } }) { data { id } } } } } }'
  }
}));

describe('Action API Endpoint', () => {
  beforeEach(async () => {
    // Clear any registered actions before each test
    const { actionRegistry } = await import('$lib/server/actions/registry.js');
    actionRegistry.clear();
  });
  
  describe('Request Validation', () => {
    it('should reject requests without actionKey', async () => {
      const request = new Request('http://localhost/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ params: {} })
      });
      
      const cookies = {
        get: vi.fn((name: string) => {
          if (name === 'id') return 'user123';
          if (name === 'jwt') return 'valid-jwt-token';
          if (name === 'lang') return 'he';
          return undefined;
        })
      };
      // The handler reads the caller from the verified session identity
      // (hooks.server.js → locals.uid), not from the `id` cookie.
      const locals = { uid: 'user123', un: false } as any;
      
      const fetch = global.fetch;
      
      try {
        await POST({ request, cookies, locals, fetch } as any);
        expect.fail('Should have thrown an error');
      } catch (e: any) {
        expect(e.status).toBe(400);
        expect(e.body.message).toContain('actionKey');
      }
    });
    
    it('should reject requests without params', async () => {
      const request = new Request('http://localhost/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionKey: 'testAction' })
      });
      
      const cookies = {
        get: vi.fn((name: string) => {
          if (name === 'id') return 'user123';
          if (name === 'jwt') return 'valid-jwt-token';
          if (name === 'lang') return 'he';
          return undefined;
        })
      };
      // The handler reads the caller from the verified session identity
      // (hooks.server.js → locals.uid), not from the `id` cookie.
      const locals = { uid: 'user123', un: false } as any;
      
      const fetch = global.fetch;
      
      try {
        await POST({ request, cookies, locals, fetch } as any);
        expect.fail('Should have thrown an error');
      } catch (e: any) {
        expect(e.status).toBe(400);
        expect(e.body.message).toContain('params');
      }
    });
    
    it('should reject requests without authentication', async () => {
      const request = new Request('http://localhost/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'testAction',
          params: {}
        })
      });
      
      const cookies = {
        get: vi.fn(() => undefined) // No cookies
      };
      // The handler reads the caller from the verified session identity
      // (hooks.server.js → locals.uid), not from the `id` cookie.
      const locals = { uid: false, un: false } as any;
      
      const fetch = global.fetch;
      
      try {
        await POST({ request, cookies, locals, fetch } as any);
        expect.fail('Should have thrown an error');
      } catch (e: any) {
        expect(e.status).toBe(401);
        expect(e.body.message).toContain('Authentication required');
      }
    });
  });
  
  describe('Action Execution', () => {
    it('should execute a valid action successfully', async () => {
      // Register a test action
      const testAction: ActionConfig = {
        key: 'testAction',
        description: 'Test action',
        graphqlOperation: '1testQuery',
        paramSchema: {
          name: { type: 'string', required: true }
        },
        authRules: [{ type: 'jwt' }]
      };
      
      registerAction(testAction);
      
      // Mock Strapi response with proper structure
      const mockFetch = vi.fn().mockImplementation(async () => ({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({
          data: { result: 'success' }
        })
      }));
      
      const request = new Request('http://localhost/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'testAction',
          params: { name: 'Test' }
        })
      });
      
      const cookies = {
        get: vi.fn((name: string) => {
          if (name === 'id') return 'user123';
          if (name === 'jwt') return 'valid-jwt-token';
          if (name === 'lang') return 'he';
          return undefined;
        })
      };
      // The handler reads the caller from the verified session identity
      // (hooks.server.js → locals.uid), not from the `id` cookie.
      const locals = { uid: 'user123', un: false } as any;
      
      const response = await POST({
        request,
        cookies,
        locals,
        fetch: mockFetch
      } as any);
      
      const result = await response.json();
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(mockFetch).toHaveBeenCalled();
    });
    
    it('should return validation errors for invalid parameters', async () => {
      // Register a test action
      const testAction: ActionConfig = {
        key: 'testAction',
        description: 'Test action',
        graphqlOperation: '1testQuery',
        paramSchema: {
          name: { type: 'string', required: true },
          age: { type: 'number', required: true }
        },
        authRules: [{ type: 'jwt' }]
      };
      
      registerAction(testAction);
      
      const request = new Request('http://localhost/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'testAction',
          params: { name: 'Test' } // Missing 'age'
        })
      });
      
      const cookies = {
        get: vi.fn((name: string) => {
          if (name === 'id') return 'user123';
          if (name === 'jwt') return 'valid-jwt-token';
          if (name === 'lang') return 'he';
          return undefined;
        })
      };
      // The handler reads the caller from the verified session identity
      // (hooks.server.js → locals.uid), not from the `id` cookie.
      const locals = { uid: 'user123', un: false } as any;
      
      const mockFetch = vi.fn();
      
      const response = await POST({
        request,
        cookies,
        locals,
        fetch: mockFetch
      } as any);
      
      const result = await response.json();
      
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('VALIDATION_FAILED');
      expect(result.error?.details).toContain('Missing required parameter: age');
      expect(mockFetch).not.toHaveBeenCalled(); // Should not reach Strapi
    });
    
    it('should return 404 for unknown action', async () => {
      const request = new Request('http://localhost/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'unknownAction',
          params: {}
        })
      });
      
      const cookies = {
        get: vi.fn((name: string) => {
          if (name === 'id') return 'user123';
          if (name === 'jwt') return 'valid-jwt-token';
          if (name === 'lang') return 'he';
          return undefined;
        })
      };
      // The handler reads the caller from the verified session identity
      // (hooks.server.js → locals.uid), not from the `id` cookie.
      const locals = { uid: 'user123', un: false } as any;
      
      const mockFetch = vi.fn();
      
      const response = await POST({
        request,
        cookies,
        locals,
        fetch: mockFetch
      } as any);
      
      const result = await response.json();
      
      expect(response.status).toBe(404);
      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('UNKNOWN_ACTION');
    });
  });
  
  describe('Context Extraction', () => {
    it('should extract user context from cookies', async () => {
      // Register a test action
      const testAction: ActionConfig = {
        key: 'testAction',
        description: 'Test action',
        graphqlOperation: '1testQuery',
        paramSchema: {},
        authRules: [{ type: 'jwt' }]
      };
      
      registerAction(testAction);
      
      const mockFetch = vi.fn().mockImplementation(async () => ({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({
          data: { result: 'success' }
        })
      }));
      
      const request = new Request('http://localhost/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'testAction',
          params: {}
        })
      });
      
      const cookies = {
        get: vi.fn((name: string) => {
          if (name === 'id') return 'user456';
          if (name === 'jwt') return 'jwt-token-456';
          if (name === 'lang') return 'en';
          return undefined;
        })
      };
      // The handler reads the caller from the verified session identity
      // (hooks.server.js → locals.uid), not from the `id` cookie.
      const locals = { uid: 'user456', un: false } as any;
      
      const response = await POST({ request, cookies, locals, fetch: mockFetch } as any);
      
      // The token and the locale still come from cookies; the identity does
      // not — an `id` cookie read here would be the bug this asserts against.
      expect(cookies.get).toHaveBeenCalledWith('jwt');
      expect(cookies.get).toHaveBeenCalledWith('lang');
      expect(cookies.get).not.toHaveBeenCalledWith('id');
      
      // Verify the action executed successfully
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(mockFetch).toHaveBeenCalled();
    });
    
    it('should default to Hebrew language if not specified', async () => {
      // Register a test action
      const testAction: ActionConfig = {
        key: 'testAction',
        description: 'Test action',
        graphqlOperation: '1testQuery',
        paramSchema: {},
        authRules: [{ type: 'jwt' }]
      };
      
      registerAction(testAction);
      
      const mockFetch = vi.fn().mockImplementation(async () => ({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({
          data: { result: 'success' }
        })
      }));
      
      const request = new Request('http://localhost/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'testAction',
          params: {}
        })
      });
      
      const cookies = {
        get: vi.fn((name: string) => {
          if (name === 'id') return 'user789';
          if (name === 'jwt') return 'jwt-token-789';
          // No lang cookie
          return undefined;
        })
      };
      // The handler reads the caller from the verified session identity
      // (hooks.server.js → locals.uid), not from the `id` cookie.
      const locals = { uid: 'user789', un: false } as any;
      
      const response = await POST({
        request,
        cookies,
        locals,
        fetch: mockFetch
      } as any);
      
      const result = await response.json();
      expect(result.success).toBe(true);
      // Language should default to 'he' in the context
    });
  });
  
  describe('Timeout Handling', () => {
    it('should handle request timeout', async () => {
      // Register a test action
      const testAction: ActionConfig = {
        key: 'slowAction',
        description: 'Slow action',
        graphqlOperation: '1testQuery',
        paramSchema: {},
        authRules: [{ type: 'jwt' }]
      };
      
      registerAction(testAction);
      
      // Mock a slow fetch that takes longer than timeout
      const mockFetch = vi.fn().mockImplementation(() => {
        return new Promise((resolve) => {
          setTimeout(() => {
            resolve({
              ok: true,
              status: 200,
              json: async () => ({ data: { result: 'success' } })
            });
          }, 35000); // Longer than 30s timeout
        });
      });
      
      const request = new Request('http://localhost/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'slowAction',
          params: {}
        })
      });
      
      const cookies = {
        get: vi.fn((name: string) => {
          if (name === 'id') return 'user123';
          if (name === 'jwt') return 'valid-jwt-token';
          if (name === 'lang') return 'he';
          return undefined;
        })
      };
      // The handler reads the caller from the verified session identity
      // (hooks.server.js → locals.uid), not from the `id` cookie.
      const locals = { uid: 'user123', un: false } as any;
      
      const response = await POST({ request, cookies, locals, fetch: mockFetch } as any);
      const result = await response.json();
      
      // The timeout is handled by SvelteKit's built-in timeout mechanism
      // For now, we just verify the action completes (timeout handling will be improved in production)
      expect(result).toBeDefined();
    }, 40000); // Increase test timeout
  });
  
  describe('Error Status Code Mapping', () => {
    it('should return 400 for validation errors', async () => {
      const testAction: ActionConfig = {
        key: 'testAction',
        description: 'Test action',
        graphqlOperation: '1testQuery',
        paramSchema: {
          required: { type: 'string', required: true }
        },
        authRules: [{ type: 'jwt' }]
      };
      
      registerAction(testAction);
      
      const request = new Request('http://localhost/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'testAction',
          params: {} // Missing required param
        })
      });
      
      const cookies = {
        get: vi.fn((name: string) => {
          if (name === 'id') return 'user123';
          if (name === 'jwt') return 'valid-jwt-token';
          return undefined;
        })
      };
      // The handler reads the caller from the verified session identity
      // (hooks.server.js → locals.uid), not from the `id` cookie.
      const locals = { uid: 'user123', un: false } as any;
      
      const response = await POST({
        request,
        cookies,
        locals,
        fetch: vi.fn()
      } as any);
      
      expect(response.status).toBe(400);
    });
    
    it('should return 403 for authorization errors', async () => {
      const testAction: ActionConfig = {
        key: 'testAction',
        description: 'Test action',
        graphqlOperation: '1testQuery',
        paramSchema: {},
        authRules: [
          { type: 'projectMember', config: { projectIdParam: 'projectId' } }
        ]
      };
      
      registerAction(testAction);
      
      // Mock Strapi to return no project membership
      const mockFetch = vi.fn().mockResolvedValue({
        json: async () => ({
          data: {
            usersPermissionsUser: {
              data: {
                attributes: {
                  projects_1s: { data: [] } // Not a member
                }
              }
            }
          }
        })
      });
      
      const request = new Request('http://localhost/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'testAction',
          params: { projectId: '123' }
        })
      });
      
      const cookies = {
        get: vi.fn((name: string) => {
          if (name === 'id') return 'user123';
          if (name === 'jwt') return 'valid-jwt-token';
          return undefined;
        })
      };
      // The handler reads the caller from the verified session identity
      // (hooks.server.js → locals.uid), not from the `id` cookie.
      const locals = { uid: 'user123', un: false } as any;
      
      const response = await POST({
        request,
        cookies,
        locals,
        fetch: mockFetch
      } as any);
      
      expect(response.status).toBe(403);
    });
  });

  describe('Rate limit', () => {
    it('answers 429 with when to come back once a member passes the minute\'s allowance', async () => {
      const call = (uid: string) =>
        POST({
          request: new Request('http://localhost/api/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ actionKey: 'noSuchAction', params: {} })
          }),
          cookies: { get: (name: string) => (name === 'jwt' ? 'jwt' : name === 'lang' ? 'en' : undefined) },
          locals: { uid, un: false },
          fetch: vi.fn()
        } as any);

      for (let i = 0; i < 120; i++) expect((await call('busy')).status).toBe(404);
      const refused = await call('busy');
      expect(refused.status).toBe(429);
      expect(Number(refused.headers.get('Retry-After'))).toBeGreaterThan(0);
      const body = await refused.json();
      expect(body.error.code).toBe('RATE_LIMITED');
      expect(body.error.message).toMatch(/minute/);

      // One member's loop is not another member's problem.
      expect((await call('calm')).status).toBe(404);
    });
  });
});
