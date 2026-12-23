import { describe, it, expect, vi } from 'vitest';
import { withReadRetry } from './strapiRetry';

const GQL = 'http://strapi:1337/graphql';
const ask = (query: string, more: RequestInit = {}) => ({ method: 'POST', body: JSON.stringify({ query }), ...more });
const bad = () => new Response('<html>502 Bad Gateway</html>', { status: 502 });
const good = () => new Response('{"data":{}}', { status: 200 });
const reset = () => Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNRESET' } });

/** A server that gives these answers in turn. */
function server(...answers: (() => Response | Error)[]) {
  const inner = vi.fn(async () => {
    const a = answers.shift()!();
    if (a instanceof Error) throw a;
    return a;
  });
  return { inner, fetch: withReadRetry(inner as unknown as typeof fetch, ['http://strapi:1337']) };
}

describe('withReadRetry', () => {
  it('asks a dropped read once more', async () => {
    const s = server(bad, good);
    const res = await s.fetch(GQL, ask('query Lev { me { id } }'));
    expect(res.status).toBe(200);
    expect(s.inner).toHaveBeenCalledTimes(2);
  });

  it('does the same for a reset connection and for a REST read', async () => {
    const a = server(reset, good);
    expect((await a.fetch(GQL, ask('{ me { id } }'))).status).toBe(200);
    const b = server(bad, good);
    expect((await b.fetch('http://strapi:1337/api/projects/1')).status).toBe(200);
  });

  it('never sends a write twice', async () => {
    for (const body of ['mutation Vote { a { id } }', '\n  # a note\n mutation($id: ID!) { a(id: $id) { id } }']) {
      const s = server(bad, good);
      expect((await s.fetch(GQL, ask(body))).status).toBe(502);
      expect(s.inner).toHaveBeenCalledTimes(1);
    }
    const thrown = server(reset, good);
    await expect(thrown.fetch(GQL, ask('mutation { a { id } }'))).rejects.toThrow('fetch failed');
    const rest = server(bad, good);
    expect((await rest.fetch('http://strapi:1337/api/user-keys', { method: 'POST', body: '{}' })).status).toBe(502);
    expect(rest.inner).toHaveBeenCalledTimes(1);
  });

  it('asks three times at most', async () => {
    const third = server(bad, bad, good);
    expect((await third.fetch(GQL, ask('{ a }'))).status).toBe(200);
    const down = server(bad, bad, bad, good);
    expect((await down.fetch(GQL, ask('{ a }'))).status).toBe(502);
    expect(down.inner).toHaveBeenCalledTimes(3);
  });

  it('works on a Request, as SvelteKit sends it, with its body each time', async () => {
    const bodies: string[] = [];
    const answers = [bad, bad, good, bad];
    const inner = async (input: unknown) => {
      bodies.push(await (input as Request).text());
      return answers.shift()!();
    };
    const fetch = withReadRetry(inner as unknown as typeof globalThis.fetch, ['http://strapi:1337']);
    expect((await fetch(new Request(GQL, ask('query A { a }')))).status).toBe(200);
    expect(bodies).toEqual(Array(3).fill('{"query":"query A { a }"}'));
    expect((await fetch(new Request(GQL, ask('mutation B { b }')))).status).toBe(502);
    expect(bodies).toHaveLength(4);
  });

  it('leaves other answers, other sites and a caller who gave up alone', async () => {
    const slow = server(() => new Response('', { status: 504 }), good);
    expect((await slow.fetch(GQL, ask('{ a }'))).status).toBe(504);
    const other = server(bad, good);
    expect((await other.fetch('https://example.com/graphql', ask('{ a }'))).status).toBe(502);
    const gone = server(bad, good);
    expect((await gone.fetch(GQL, ask('{ a }', { signal: AbortSignal.abort() }))).status).toBe(502);
    for (const s of [slow, other, gone]) expect(s.inner).toHaveBeenCalledTimes(1);
  });
});
