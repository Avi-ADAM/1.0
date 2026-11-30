import { describe, expect, it } from 'vitest';
import { fetchSiteWithKeyPages, pickKeyLinks } from './siteContext';

// Rikma 107: the home page only *links* to pricing and to the partner offer —
// exactly the two things the import needed and never read.
const home = `<html><head><title>Heyy</title></head><body>
  <nav>
    <a href="/pricing">Pricing</a>
    <a href="https://www.heyy.io/partner">Partner</a>
    <a href="/blog/how-we-price-ai-employees-in-2026">blog</a>
    <a href="/about-us">About</a>
    <a href="https://evil.example/partner">Partner elsewhere</a>
    <a href="http://127.0.0.1/pricing">internal</a>
    <a href="/brochure.pdf">Pricing PDF</a>
    <a href="#features">Features</a>
  </nav>
  <h1>AI Employees for your business</h1>
  <p>Answer customers on WhatsApp, Instagram and the website chatbot.</p>
</body></html>`;

describe('pickKeyLinks', () => {
  it('picks the section pages on the same host, best first, one per kind', () => {
    expect(pickKeyLinks(home, 'https://www.heyy.io/')).toEqual([
      'https://www.heyy.io/pricing',
      'https://www.heyy.io/partner',
      'https://www.heyy.io/about-us'
    ]);
  });

  it('never leaves the site, never reads a private address or a file', () => {
    const links = pickKeyLinks(home, 'https://www.heyy.io/', 10);
    expect(links.some((l) => l.includes('evil.example'))).toBe(false);
    expect(links.some((l) => l.includes('127.0.0.1'))).toBe(false);
    expect(links.some((l) => l.endsWith('.pdf'))).toBe(false);
  });

  it('matches Hebrew links too', () => {
    const he = '<a href="/%D7%9E%D7%97%D7%99%D7%A8%D7%95%D7%9F">המחירון שלנו</a><a href="/x">תכנית שותפים</a>';
    expect(pickKeyLinks(he, 'https://cafe.co.il/')).toEqual(['https://cafe.co.il/%D7%9E%D7%97%D7%99%D7%A8%D7%95%D7%9F', 'https://cafe.co.il/x']);
  });
});

function fakeFetch(pages: Record<string, string>): typeof fetch {
  return (async (input: string | URL | Request) => {
    const href = String(input);
    const body = pages[href];
    if (body === undefined) return new Response('nope', { status: 404, headers: { 'content-type': 'text/html' } });
    return new Response(body, { status: 200, headers: { 'content-type': 'text/html' } });
  }) as typeof fetch;
}

describe('fetchSiteWithKeyPages', () => {
  it('reads the home page and the pages it links to, each labelled by path', async () => {
    const site = await fetchSiteWithKeyPages('https://www.heyy.io/', {
      fetchImpl: fakeFetch({
        'https://www.heyy.io/': home,
        'https://www.heyy.io/pricing': '<h2>Growth plan $99 per month</h2>',
        'https://www.heyy.io/partner': '<p>Partners earn 50% of every client, every month.</p>'
      })
    });
    expect(site.ok).toBe(true);
    expect(site.pages).toEqual(['/pricing', '/partner']);
    expect(site.text).toContain('AI Employees for your business');
    expect(site.text).toContain('## Page /pricing\nGrowth plan $99 per month');
    expect(site.text).toContain('## Page /partner\nPartners earn 50%');
  });

  it('a failed sub-page costs nothing; a failed home page is a failure', async () => {
    const ok = await fetchSiteWithKeyPages('https://www.heyy.io/', { fetchImpl: fakeFetch({ 'https://www.heyy.io/': home }) });
    expect(ok.ok).toBe(true);
    expect(ok.pages).toEqual([]);
    const bad = await fetchSiteWithKeyPages('https://www.heyy.io/', { fetchImpl: fakeFetch({}) });
    expect(bad).toMatchObject({ ok: false, error: 'http-404' });
  });
});
