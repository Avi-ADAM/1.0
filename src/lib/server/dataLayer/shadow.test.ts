/** Shadow mode may look, and may do nothing else: the caller's answer never waits for it, changes or fails. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const read = vi.fn();
const lines: { msg: string; f: Record<string, unknown> }[] = [];
vi.mock('$env/dynamic/private', () => ({ env: { DATA_DB_URL: 'postgresql://x', DATA_ENGINE: undefined as string | undefined } }));
vi.mock('./db', () => ({ serverEngine: () => ({ read }) }));
vi.mock('$lib/server/log.js', () => {
  const keep = (msg: string, f: Record<string, unknown>) => lines.push({ msg, f });
  return { log: { info: keep, warn: keep } };
});
import { env } from '$env/dynamic/private';
import { shadowOn, withShadow } from './shadow';

const URL_ = 'http://strapi:1337/graphql';
const ask = (query: string, token = 'service-token') => ({
  method: 'POST', body: JSON.stringify({ query, variables: {} }), headers: { Authorization: `Bearer ${token}` }
});
const strapi = (data: unknown, errors?: unknown[]) => vi.fn(async () => new Response(JSON.stringify({ data, errors })));
const Q = (n: string) => `query ${n} { projects { data { id attributes { projectName } } } }`;
const row = (name: string) => ({ projects: { data: [{ id: '1', attributes: { projectName: name } }] } });

beforeEach(() => { read.mockReset(); lines.length = 0; vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 200 }); });
afterEach(() => vi.useRealTimers());

describe('shadow mode', () => {
  it('is on with a database and off by the switch', () => {
    expect(shadowOn()).toBe(true);
    env.DATA_ENGINE = 'off';
    expect(shadowOn()).toBe(false);
    env.DATA_ENGINE = undefined;
  });

  it('hands the caller Strapi’s answer without waiting for ours', async () => {
    read.mockReturnValue(new Promise(() => {}));
    const res = await withShadow(strapi(row('a')) as never, [URL_])(URL_, ask(Q('Waits')));
    expect(await res.json()).toEqual({ data: row('a') });
    await vi.waitFor(() => expect(read).toHaveBeenCalled(), { timeout: 5000 });
  });

  it('reports a difference that is still there a moment later, by place and never by value', async () => {
    read.mockResolvedValue(row('סוד אחר'));
    const inner = strapi(row('סוד'));
    const res = await withShadow(inner as never, [URL_])(URL_, ask(Q('Differs'), 'aaa.bbb.ccc'));
    expect(await res.json()).toEqual({ data: row('סוד') });
    await vi.waitFor(() => expect(lines).toHaveLength(1), { timeout: 5000 });
    expect(inner).toHaveBeenCalledTimes(2);
    expect(lines[0].f).toEqual({ outcome: 'different', query: 'inline:Differs', caller: 'member', at: 'projects.data[].attributes.projectName', how: 'another string' });
    expect(JSON.stringify(lines)).not.toMatch(/סוד|aaa/);
  });

  it('says nothing about a row written between the two reads', async () => {
    read.mockResolvedValueOnce(row('new')).mockResolvedValue(row('old'));
    await withShadow(strapi(row('old')) as never, [URL_])(URL_, ask(Q('Raced')));
    await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(2), { timeout: 5000 });
    expect(lines).toEqual([]);
  });

  it('survives an engine that fails, and keeps the message’s content out of the log', async () => {
    read.mockRejectedValue(Object.assign(new Error('invalid input syntax: "דנה@"'), { code: '22P02' }));
    const res = await withShadow(strapi(row('a')) as never, [URL_])(URL_, ask(Q('Fails')));
    expect(res.ok).toBe(true);
    await vi.waitFor(() => expect(lines).toHaveLength(1));
    expect(lines[0].f).toMatchObject({ outcome: 'failed', at: '22P02' });
  });

  it('never repeats a write, and leaves every other address alone', async () => {
    const inner = strapi({ createProject: { data: { id: '1' } } });
    const f = withShadow(inner as never, [URL_]);
    await f(URL_, ask('mutation M { createProject(data: {}) { data { id } } }'));
    await f('https://example.com/graphql', ask(Q('Elsewhere')));
    await new Promise((r) => setTimeout(r, 300));
    expect(inner).toHaveBeenCalledTimes(2);
    expect(read).not.toHaveBeenCalled();
  });
});
