import { describe, expect, it, vi } from 'vitest';
import { qids } from '../../routes/api/send/qids.js';
import { readRikmaLinks } from '$lib/server/links/rikmaLinks';
import { normalizeRikmaLinks } from './rikmaLinks';

const resolve = (u: string | null | undefined) => (u ? `https://cdn.test${u}` : '');
const row = (id: string, attributes: Record<string, unknown>) => ({ id, attributes });
const picture = { data: { attributes: { url: '/big.png', formats: { thumbnail: { url: '/small.png' } } } } };

describe('normalizeRikmaLinks', () => {
  it('reads a link with its thumbnail', () => {
    expect(normalizeRikmaLinks([row('1', { name: ' Slack ', url: 'https://app.slack.com/', showTo: 'public', file: picture })], resolve)).toEqual([
      { id: '1', name: 'Slack', url: 'https://app.slack.com/', picture: 'https://cdn.test/small.png', showTo: 'public' }
    ]);
  });
  it('keeps a link from before the field in the library only', () => {
    for (const showTo of [null, undefined, 'everyone']) {
      expect(normalizeRikmaLinks([row('1', { name: 'x', url: 'https://a.test', showTo })], resolve)[0].showTo).toBe('library');
    }
  });
  it('drops an address nobody should click', () => {
    expect(normalizeRikmaLinks([row('1', { name: 'x', url: 'javascript:alert(1)' }), row('2', { name: 'y' })], resolve)).toEqual([]);
  });
});

describe('readRikmaLinks', () => {
  it('asks for the public ones only, for a guest', async () => {
    const run = vi.fn(async () => ({ data: { spaceDocs: { data: [] } } }));
    await readRikmaLinks(run, '7', 'public');
    expect(run).toHaveBeenCalledWith('rikmaPublicLinks', { pid: '7' });
    expect((qids as Record<string, string>).rikmaPublicLinks).toContain('showTo: { eq: "public" }');
  });
  it('is null, not empty, when the backend refused', async () => {
    expect(await readRikmaLinks(async () => ({ errors: [{ message: 'no field' }], data: null }), '7', 'members')).toBeNull();
    expect(await readRikmaLinks(async () => Promise.reject(new Error('down')), '7', 'members')).toBeNull();
  });
});
