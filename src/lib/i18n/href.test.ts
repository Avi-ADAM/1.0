import { describe, expect, it } from 'vitest';
import { localHref, localizeLinks } from './href.js';

describe('localHref', () => {
  it('adds the language to an internal page', () => {
    expect(localHref('/why', 'fr')).toBe('/why?lang=fr');
    expect(localHref('/project?q=x', 'fr')).toBe('/project?q=x&lang=fr');
    expect(localHref('/faq#pay', 'en')).toBe('/faq?lang=en#pay');
  });

  it('leaves Hebrew, foreign, api, files and already-marked links alone', () => {
    expect(localHref('/why', 'he')).toBe('/why');
    expect(localHref('/why', null)).toBe('/why');
    expect(localHref('https://x.com/a', 'fr')).toBe('https://x.com/a');
    expect(localHref('//cdn.x/a', 'fr')).toBe('//cdn.x/a');
    expect(localHref('/api/send', 'fr')).toBe('/api/send');
    expect(localHref('/cover.png', 'fr')).toBe('/cover.png');
    expect(localHref('/?lang=en', 'fr')).toBe('/?lang=en');
  });
});

describe('localizeLinks', () => {
  it('rewrites anchors only, keeping attribute escaping', () => {
    const html =
      '<a class="x" href="/why">w</a><link rel="alternate" href="/why"><a href="/p?a=1&amp;b=2">p</a><a href="https://e.com">e</a>';
    expect(localizeLinks(html, 'fr')).toBe(
      '<a class="x" href="/why?lang=fr">w</a><link rel="alternate" href="/why"><a href="/p?a=1&amp;b=2&amp;lang=fr">p</a><a href="https://e.com">e</a>'
    );
  });

  it('is a no-op for the default language', () => {
    expect(localizeLinks('<a href="/why">', 'he')).toBe('<a href="/why">');
    expect(localizeLinks('<a href="/why">', null)).toBe('<a href="/why">');
  });
});
