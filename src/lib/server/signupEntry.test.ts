/** Every link that ever pointed at the agreement keeps meaning what it meant. */
import { describe, expect, it } from 'vitest';
import { keepSignupParams } from './signupEntry.js';
import { load as hascama } from '../../routes/hascama/+page.server.js';

function run(query: string, jar: Record<string, string> = {}, agent = false) {
  const cookies = { get: (k: string) => jar[k], set: (k: string, v: string) => void (jar[k] = v) };
  const out = keepSignupParams({ url: new URL(`https://www.1lev1.com/signup${query}`), cookies: cookies as never, agent });
  return { out, jar };
}

describe('keepSignupParams', () => {
  it('keeps an invitation and an event registration until the account exists', () => {
    const token = 'T'.repeat(30);
    const { jar } = run(`?invite=inv&event=${token}`);
    expect(Object.values(jar)).toEqual(['inv', token]);
    expect(run('?event=short').jar).toEqual({});
  });

  it('keeps where to return, only on our own hosts', () => {
    expect(run('?next=/mcp-connect').jar.reg_next).toBe('/mcp-connect');
    expect(run('?next=https://meetings.1lev1.com/a').jar.reg_next).toBe('https://meetings.1lev1.com/a');
    expect(run('?next=https://evil.example').jar).toEqual({});
  });

  it('marks a customer, whose order outranks the page they came from', () => {
    const { out, jar } = run('?intent=concierge&from=/join');
    expect(out).toEqual({ concierge: true, track: null });
    expect(jar).toEqual({ reg_intent: 'concierge' });
  });

  it('reads the page they came from', () => {
    const { out, jar } = run('?from=/join');
    expect(out).toEqual({ concierge: false, track: 'provider' });
    expect(jar.reg_next).toBe('/onboard/provider');
    expect(run('?from=/join', {}, true).jar).toEqual({});
  });
});

it('/hascama passes its whole query on to /signup', () => {
  const at = (q: string) => {
    try {
      hascama({ url: new URL(`https://www.1lev1.com/hascama${q}`) } as never);
    } catch (e) {
      return e;
    }
  };
  expect(at('')).toMatchObject({ status: 302, location: '/signup' });
  expect(at('?invite=a.b&next=%2Fx&agent=t.k')).toMatchObject({ location: '/signup?invite=a.b&next=%2Fx&agent=t.k' });
});
