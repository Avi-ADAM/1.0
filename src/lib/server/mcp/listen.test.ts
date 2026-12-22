import { describe, expect, it } from 'vitest';
import { refuseListen, rpcLabel } from './listen';

describe('refuseListen', () => {
  it('answers a listen request at once, with its own id', async () => {
    const res = refuseListen({ jsonrpc: '2.0', id: 7, method: 'subscriptions/listen', params: { notifications: {} } });
    expect(res?.status).toBe(404);
    expect(await res?.json()).toEqual({
      jsonrpc: '2.0',
      id: 7,
      error: { code: -32601, message: 'Method not found: subscriptions/listen' }
    });
  });

  it('leaves every other body to the MCP server', () => {
    for (const body of [null, 'x', [], [{ method: 'subscriptions/listen' }], {}, { id: 1, method: 'tools/list' }]) {
      expect(refuseListen(body)).toBeNull();
    }
  });
});

describe('rpcLabel', () => {
  it('names the method and the tool, never an argument', () => {
    expect(rpcLabel({ method: 'tools/list' })).toBe('tools/list');
    expect(rpcLabel({ method: 'tools/call', params: { name: 'searchCatalogTool', arguments: { q: 'secret' } } })).toBe(
      'tools/call searchCatalogTool'
    );
    expect(rpcLabel([{}, {}])).toBe('batch of 2');
    expect(rpcLabel(null)).toBe('unreadable body');
  });

  it('cannot forge a log line', () => {
    expect(rpcLabel({ method: 'a\n[MCP] fake' })).toBe('a??MCP? fake');
  });
});
