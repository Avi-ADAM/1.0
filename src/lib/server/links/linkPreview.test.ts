import { describe, expect, it, vi } from 'vitest';

vi.mock('$lib/server/strapiUrl.js', () => ({ STRAPI_URL: 'http://strapi.test' }));
vi.mock('$lib/server/adminToken.js', () => ({ adminToken: () => 'svc' }));

const { parseLinkHead, pngFromIco, readLinkPreview, suggestName } = await import('./linkPreview');

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const resolve = async () => ['93.184.216.34'];

/** An `.ico` holding one image of the given width. */
function ico(body: Uint8Array, width = 48): Uint8Array {
  const out = new Uint8Array(22 + body.length);
  out.set([0, 0, 1, 0, 1, 0, width, width]);
  const view = new DataView(out.buffer);
  view.setUint32(14, body.length, true);
  view.setUint32(18, 22, true);
  out.set(body, 22);
  return out;
}

/** A small web: address → what it answers. Everything else is a 404. */
const web = (pages: Record<string, string | Uint8Array>) =>
  vi.fn(async (url: string) => {
    const body = pages[url];
    if (body === undefined) return new Response('no', { status: 404 });
    return new Response(body as BodyInit, { status: 200, headers: { 'content-type': typeof body === 'string' ? 'text/html' : 'image/png' } });
  });

describe('parseLinkHead', () => {
  const head = parseLinkHead(
    `<head><title>Reports &amp; more</title>
     <meta content="Acme" property="og:site_name">
     <meta property="og:image" content="/share.jpg">
     <link rel="shortcut icon" href="/favicon.ico">
     <link rel='icon' data-href="/wrong.png" href='/i-32.png' sizes="32x32">
     <link rel="icon" type="image/svg+xml" href="/logo.svg">
     <link rel="apple-touch-icon" href="//cdn.acme.test/touch.png">
     <link rel="stylesheet" href="/icon.css"></head>`,
    'https://acme.test/app/'
  );
  it('reads the names and the share picture, as full addresses', () => {
    expect(head).toMatchObject({ title: 'Reports & more', siteName: 'Acme', share: 'https://acme.test/share.jpg' });
  });
  it('lists the icons largest first, the .ico last, and no SVG', () => {
    expect(head.icons).toEqual(['https://cdn.acme.test/touch.png', 'https://acme.test/i-32.png', 'https://acme.test/favicon.ico']);
  });
});

describe('suggestName', () => {
  it('names a home page by its site and an inner page by its title', () => {
    const head = { title: 'Weekly report', siteName: 'Acme' };
    expect(suggestName(head, 'https://acme.test/')).toBe('Acme');
    expect(suggestName(head, 'https://acme.test/r/1')).toBe('Weekly report');
  });
  it('falls back to the host when the page is a redirect or a login wall', () => {
    for (const title of ['Redirecting...', 'Sign in - Google Accounts', 'Just a moment...', '']) {
      expect(suggestName({ title, siteName: '' }, 'https://www.acme.test/x')).toBe('acme.test');
    }
    expect(suggestName(null, 'https://acme.test')).toBe('acme.test');
  });
  it('does not name a site by its slogan, nor keep hidden direction marks', () => {
    expect(suggestName({ title: 'Capture, organize, and tackle your to-dos from anywhere', siteName: '' }, 'https://acme.test/')).toBe('acme.test');
    expect(suggestName({ title: '\u202b Acme for Business \u202c', siteName: '' }, 'https://acme.test/events')).toBe('Acme for Business');
  });
});

describe('pngFromIco', () => {
  it('takes the PNG out, and refuses an old-style icon or a broken file', () => {
    expect([...(pngFromIco(ico(PNG)) ?? [])]).toEqual([...PNG]);
    expect(pngFromIco(ico(new Uint8Array([40, 0, 0, 0, 1])))).toBeNull();
    expect(pngFromIco(ico(PNG).subarray(0, 24))).toBeNull();
    expect(pngFromIco(PNG)).toBeNull();
  });
});

describe('readLinkPreview', () => {
  it('offers the icon and the share picture that really load', async () => {
    const fetch = web({
      'https://acme.test/': '<title>Acme</title><link rel="apple-touch-icon" href="/gone.png"><link rel="icon" href="/i.png"><meta property="og:image" content="/s.jpg">',
      'https://acme.test/i.png': PNG,
      'https://acme.test/s.jpg': JPG
    });
    expect(await readLinkPreview('acme.test', { fetch, resolve })).toEqual({
      url: 'https://acme.test/',
      name: 'Acme',
      pictures: [
        { kind: 'icon', url: 'https://acme.test/i.png' },
        { kind: 'share', url: 'https://acme.test/s.jpg' }
      ]
    });
  });
  it('looks at the usual icon address when the page names none, and refuses what is not a picture', async () => {
    const fetch = web({
      'https://acme.test/': '<title>Acme</title><meta property="og:image" content="/s.jpg">',
      'https://acme.test/s.jpg': '<html>not a picture</html>',
      'https://acme.test/favicon.ico': ico(PNG)
    });
    expect((await readLinkPreview('https://acme.test', { fetch, resolve }))?.pictures).toEqual([
      { kind: 'icon', url: 'https://acme.test/favicon.ico' }
    ]);
  });
  it('gives a name even when the site does not answer', async () => {
    expect(await readLinkPreview('https://acme.test/x', { fetch: web({}), resolve })).toEqual({
      url: 'https://acme.test/x',
      name: 'acme.test',
      pictures: []
    });
  });
  it('never fetches a name that resolves inside our own network', async () => {
    const fetch = web({});
    await readLinkPreview('https://inside.acme.test/', { fetch, resolve: async () => ['10.0.0.5'] });
    expect(fetch).not.toHaveBeenCalled();
  });
  it('refuses what is not a web address', async () => {
    for (const bad of ['javascript:alert(1)', 'file:///etc/passwd', 'hello', '']) expect(await readLinkPreview(bad)).toBeNull();
  });
});
