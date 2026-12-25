import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanContext, describeEvent, headline, requestIds } from './context';
import { errorCode, framesOf, pathPattern, scrub } from './scrub';
import { explain, readable } from './actionError';
import { lineOf } from './clientError';
import { forget, keepError, keepPage, kindOf, snapshot, watchPage } from './trail';

describe('scrub', () => {
  it('hides what belongs to a person', () => {
    const text = scrub('dana@example.com called 052-123 4567 with eyJhbGciOiJIUzI1NiJ9.abc.def and key a8f7b6c5d4e3f2a1b0c9');
    expect(text).toBe('[email] called [number] with [key] and key [key]');
  });

  it("hides words in a person's language, and an address's query and key", () => {
    expect(scrub('Unexpected token, "שלום לך" is not JSON')).not.toMatch(/[א-ת]/);
    expect(scrub('GET https://www.1lev1.com/plan/9f3ab27c11de?email=a@b.co failed')).toBe('GET https://www.1lev1.com/plan/:key failed');
  });

  it('leaves what explains an error', () => {
    for (const text of ["Cannot read properties of undefined (reading 'attributes')", 'https://svelte.dev/e/each_key_duplicate', 'Missing required parameter: name'])
      expect(scrub(text)).toBe(text);
  });

  it('cleans what is already clean to itself', () => {
    const once = scrub('x dana@example.com /plan/9f3ab27c11de?a=1 שלום 0521234567');
    expect(scrub(once)).toBe(once);
  });

  it('names a path by its pattern and an error by its code', () => {
    expect(pathPattern('/(reg)/moach/[projectId]/sales')).toBe('/(reg)/moach/[projectId]/sales');
    expect(pathPattern('/api/project/52?x=1')).toBe('/api/project/52');
    expect(errorCode('https://svelte.dev/e/each_key_duplicate')).toBe('each_key_duplicate');
    expect(framesOf('Error: x\n at f (https://www.1lev1.com/_app/immutable/chunks/Bx.js:3:44)')).toEqual(['Bx.js:3:44']);
  });
});

describe('cleanContext', () => {
  it('returns what it knows and nothing else', () => {
    expect(cleanContext(null)).toBeNull();
    expect(cleanContext({ events: [{ kind: 'secret' }, 5, null], extra: 1 })).toEqual({ v: 1, page: { route: '/' }, env: {}, events: [] });
    const c = cleanContext({ events: [{ kind: 'call', path: '/api/send', status: 200, ms: 1, op: '65checkProjectMembership', reqId: 'req-12345678', fields: { name: 'Dana' } }] })!;
    expect(c.events[0]).toEqual({ ago: 0, kind: 'call', method: 'GET', path: '/api/send', status: 200, ms: 1, op: '65checkProjectMembership', reqId: 'req-12345678' });
    expect(requestIds(c)).toEqual(['req-12345678']);
  });
});

describe('the trail', () => {
  const listeners: Record<string, (e: any) => void> = {};
  const answer = vi.fn();
  const fake: any = {
    location: { origin: 'https://www.1lev1.com' },
    fetch: (...a: unknown[]) => answer(...a),
    addEventListener: (k: string, f: (e: any) => void) => (listeners[k] = f),
    console: { error: () => {}, warn: () => {} }
  };

  beforeEach(() => forget());
  afterEach(() => answer.mockReset());

  it('keeps names and kinds, never values', async () => {
    watchPage(fake);
    keepPage('/(reg)/me', { projectId: '52', username: 'dana' });
    answer.mockResolvedValue(
      new Response(JSON.stringify({ success: false, error: { code: 'VALIDATION_FAILED', details: ['Missing required parameter: name'] } }), {
        status: 400,
        headers: { 'x-request-id': 'req-abcdef12' }
      })
    );
    const res = await fake.fetch('/api/action', {
      method: 'POST',
      body: JSON.stringify({ actionKey: 'createMashaabim', params: { name: '', descrip: 'something private', price: 120 } })
    });
    // Whoever called still reads the answer.
    expect((await res.json()).error.code).toBe('VALIDATION_FAILED');
    listeners.error({ error: new TypeError('Cannot read properties of null') });
    fake.console.error('failed for dana@example.com', { token: 'abc' });

    await vi.waitFor(() => expect(snapshot()!.events).toHaveLength(4));
    const c = snapshot({ lang: 'he' })!;
    const call = c.events.find((e) => e.kind === 'call')!;
    expect(call).toMatchObject({
      op: 'createMashaabim',
      status: 400,
      fields: { name: 'missing', descrip: 'text', price: 'number' },
      why: ['Missing required parameter: name'],
      reqId: 'req-abcdef12'
    });
    const all = JSON.stringify(c);
    for (const value of ['private', '120', 'dana', 'abc"']) expect(all).not.toContain(value);
    // What is shown is what is sent: cleaning it again changes nothing.
    expect(cleanContext(c)).toEqual(c);
    expect(describeEvent(call)).toContain('name: missing');
  });

  it('a call that never got an answer still fails for whoever made it', async () => {
    watchPage(fake);
    answer.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(fake.fetch('/api/send')).rejects.toThrow('Failed to fetch');
    expect(snapshot()!.events[0]).toMatchObject({ kind: 'call', status: 0 });
    expect(headline(snapshot())).toBe('/api/send');
  });

  it('one error that arrives twice is one', () => {
    const e = new Error('boom');
    keepError(e);
    keepError(e);
    expect(snapshot()!.events).toHaveLength(1);
  });

  it('knows a missing value from a zero', () => {
    expect([undefined, null, '', 0, false, [1, 2], {}].map(kindOf)).toEqual(['missing', 'missing', 'missing', 'number', 'yes/no', 'list(2)', 'object']);
  });
});

describe('explain', () => {
  const refused = (details: unknown, message = 'Parameter validation failed') => ({ code: 'VALIDATION_FAILED', message, details });

  it('names the field that is missing', () => {
    expect(explain(refused(['Missing required parameter: missionName', 'Missing required parameter: name']), 'he')).toEqual({
      key: 'missing', fields: ['name'], stay: true, report: true
    });
  });

  it('is general about one it has no word for', () => {
    expect(explain(refused(['Missing required parameter: tosplitId']), 'he').key).toBe('form');
  });

  it("shows the server's sentence only to whoever reads its language", () => {
    expect(readable('The rate is higher', 'en')).toBe('The rate is higher');
    expect(readable('The rate is higher', 'he')).toBeUndefined();
    expect(readable('השם כבר תפוס', 'he')).toBe('השם כבר תפוס');
    expect(readable('TOO_LONG', 'en')).toBeUndefined();
  });

  it('offers a report where one can help and can be sent', () => {
    expect(explain({ code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' }, 'en')).toEqual({ key: 'server', text: undefined, stay: true, report: true });
    expect(explain({ code: 'NETWORK_ERROR' }, 'he').report).toBe(false);
    expect(explain({ code: 'SIGNED_OUT' }, 'he').report).toBe(false);
    expect(explain({ code: 'TAKEN', message: 'x' }, 'he')).toMatchObject({ key: 'changed', stay: false, report: true });
  });
});

it('the automatic line has no words in it', () => {
  const e = new Error('https://svelte.dev/e/each_key_duplicate dana@example.com');
  e.stack = 'Error\n at x (https://www.1lev1.com/_app/immutable/nodes/5.js:1:2)';
  expect(lineOf(e, '/(reg)/me', 'b1')).toEqual({ name: 'Error', code: 'each_key_duplicate', route: '/(reg)/me', at: '5.js:1:2', build: 'b1' });
});
