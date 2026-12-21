import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { loadFrameKey, readFrameToken } from './frameToken';
import { readSiteLogin, siteLoginTarget, toolOfOrigin } from './siteLogin';

const key = loadFrameKey(generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' }) as string)!;
const link = (q: Record<string, string>) => readSiteLogin(new URLSearchParams(q));

describe('signing in to a connected site', () => {
  it('reads a link, and only an https page', () => {
    expect(link({ rikma: '5', return: 'https://shop.example.com/in?x=1#old', state: 's1' })).toEqual({
      rikma: '5',
      returnTo: 'https://shop.example.com/in?x=1',
      origin: 'https://shop.example.com',
      state: 's1'
    });
    for (const bad of ['', 'http://shop.example.com', 'javascript:alert(1)', '//shop.example.com', 'https://a:b@shop.example.com/']) {
      expect(link({ rikma: '5', return: bad })).toBeNull();
    }
    expect(link({ return: 'https://shop.example.com' })).toBeNull();
    expect(link({ rikma: '5', return: 'https://shop.example.com', state: 'x'.repeat(501) })).toBeNull();
  });

  it('answers only a site whose page is a tool that is on', () => {
    const tool = (over: object) => ({ kind: 'custom', key: 'c-shop', name: 'Shop', description: '', page: 'https://shop.example.com/rikma', door: '', on: true, ...over }) as any;
    const set = (...custom: any[]) => ({ off: [], custom, catalog: [] }) as any;
    expect(toolOfOrigin(set(tool({})), 'https://shop.example.com')?.key).toBe('c-shop');
    expect(toolOfOrigin(set(tool({ on: false })), 'https://shop.example.com')).toBeNull();
    expect(toolOfOrigin(set(tool({})), 'https://evil.shop.example.com')).toBeNull();
    expect(toolOfOrigin(set(), 'https://shop.example.com')).toBeNull();
  });

  it('hands over a token made for that site alone, in the fragment', () => {
    const target = new URL(siteLoginTarget(link({ rikma: 'bees', return: 'https://shop.example.com/in?x=1', state: 'a&b' })!, '5', '9', 'c-shop', key));
    expect(target.origin + target.pathname + target.search).toBe('https://shop.example.com/in?x=1');
    const passed = new URLSearchParams(target.hash.slice(1));
    expect(passed.get('state')).toBe('a&b');
    expect(readFrameToken(passed.get('token'), key.publicKey, 'https://shop.example.com')).toMatchObject({ rikma: '5', sub: '9', tool: 'c-shop' });
    expect(readFrameToken(passed.get('token'), key.publicKey, 'https://other.example.com')).toBeNull();
  });
});
