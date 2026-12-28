import { beforeEach, describe, expect, it, vi } from 'vitest';
import coinDataUrl from '$lib/server/og/coin-128.png?inline';

/**
 * The rikma and fixed-page cards of the share-card endpoint, without Strapi:
 * `sendToSer` answers by qid with the shapes qid 49 and the identity query
 * return, and the logo comes from a stub fetch.
 */

const sendToSer = vi.fn();
// The catalog's translations are off here, whatever the machine's own .env says.
vi.mock('$lib/server/translation/config.js', async (original) => ({
  ...(await original<typeof import('$lib/server/translation/config.js')>()),
  readsCache: () => false
}));
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: (...args: unknown[]) => sendToSer(...args) }));

const { GET } = await import('./+server.js');

const coin = Buffer.from(coinDataUrl.slice(coinDataUrl.indexOf(',') + 1), 'base64');
const logoFetch = vi.fn(async () => new Response(coin, { headers: { 'content-type': 'image/png' } }));

function call(kind: string, file: string, search = '') {
  const url = new URL(`https://1lev1.com/api/og/${kind}/${file}${search}`);
  return (GET as any)({ params: { kind, file }, url, fetch: logoFetch });
}

function pngSize(bytes: Uint8Array) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: dv.getUint32(16), height: dv.getUint32(20) };
}

const past = new Date(Date.now() - 3 * 86_400_000).toISOString();
const projectNode = {
  data: {
    project: {
      data: {
        attributes: {
          projectName: 'גינה קהילתית',
          publicDescription: '<p>מגדלים יחד</p>',
          user_1s: { data: [{ id: 1 }, { id: 2 }] },
          vallues: {
            data: [
              { attributes: { valueName: 'Community', localizations: { data: [{ attributes: { valueName: 'קהילה' } }] } } }
            ]
          },
          profilePic: { data: { attributes: { url: 'https://res.cloudinary.com/x/logo.png', formats: {} } } },
          open_missions: { data: [{ id: 1, attributes: { name: 'א' } }, { id: 2, attributes: { name: 'ב', dates: past } }] }
        }
      }
    }
  }
};

describe('GET /api/og/project|site|plugin', () => {
  beforeEach(() => {
    sendToSer.mockReset();
    logoFetch.mockClear();
  });

  it('renders a rikma card from qid 49 with the service token, and fetches the logo itself', async () => {
    sendToSer.mockImplementation(async (_vars: unknown, qid: string) =>
      qid === '49GetProjectById'
        ? projectNode
        : { data: { project: { data: { id: 7, attributes: { slug: 'ganim', formerSlugs: null, look: null } } } } }
    );
    const res: Response = await call('project', '7.png', '?lang=en&v=1-2');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('s-maxage=86400');
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(pngSize(bytes)).toEqual({ width: 1200, height: 630 });
    const qids = sendToSer.mock.calls.map((c) => c[1]).sort();
    expect(qids).toEqual(['49GetProjectById', 'rikmaIdentityByProject']);
    for (const c of sendToSer.mock.calls) expect(c[4]).toBe(true);
    expect(logoFetch).toHaveBeenCalledWith('https://res.cloudinary.com/x/logo.png', expect.anything());
  });

  it('a rikma that cannot be read gets the brand card, cached briefly', async () => {
    sendToSer.mockResolvedValue({ data: { project: { data: null } } });
    const res: Response = await call('project', '99.png');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('public, max-age=300');
  });

  it('serves the fixed pages and nothing else under site/', async () => {
    const res: Response = await call('site', 'consensus.png', '?lang=en');
    expect(res.status).toBe(200);
    expect(pngSize(new Uint8Array(await res.arrayBuffer()))).toEqual({ width: 1200, height: 630 });
    await expect(call('site', 'admin.png')).rejects.toMatchObject({ status: 404 });
    await expect(call('site', '12.png')).rejects.toMatchObject({ status: 404 });
    await expect(call('project', 'abc.png')).rejects.toMatchObject({ status: 404 });
    expect(sendToSer).not.toHaveBeenCalled();
  });

  it('draws a card for a store plugin, from its own words, and for no other tool', async () => {
    const res: Response = await call('plugin', 'promo.png', '?lang=en');
    expect(res.status).toBe(200);
    expect(pngSize(new Uint8Array(await res.arrayBuffer()))).toEqual({ width: 1200, height: 630 });
    await expect(call('plugin', 'kanban.png')).rejects.toMatchObject({ status: 404 });
    await expect(call('plugin', 'nope.png')).rejects.toMatchObject({ status: 404 });
    expect(sendToSer).not.toHaveBeenCalled();
  });
});
