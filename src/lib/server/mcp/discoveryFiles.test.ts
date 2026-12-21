import { describe, expect, it } from 'vitest';
import { aiCatalog, ardManifest, serverCard } from './discoveryFiles';
import { noAccountToolNames } from './publicTools';

describe('discovery files', () => {
  it('the card keeps to the limits of the server card schema', () => {
    const c = serverCard();
    expect(c.name).toMatch(/^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);
    expect(c.description.length).toBeLessThanOrEqual(100);
    expect(c.remotes[0].url).toMatch(/^https:\/\//);
  });

  it('both catalogs name the same resource and point at the card', () => {
    const [a, b] = [aiCatalog().entries[0], ardManifest().entries[0]];
    expect([a.identifier, a.url, a.type]).toEqual([b.identifier, b.url, b.type]);
  });

  it('promises without an account only what works without one', () => {
    const e = ardManifest().entries[0];
    for (const t of e.capabilities) expect(noAccountToolNames().has(t), t).toBe(true);
    expect(e.representativeQueries.length).toBeLessThanOrEqual(5);
  });
});
