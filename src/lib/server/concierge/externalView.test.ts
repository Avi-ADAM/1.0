import { describe, expect, it } from 'vitest';
import { externalPanel, needsOf } from './externalView';
import { acceptFoundOffers } from './externalOffers';
import { detectGaps } from './coverage';

const needs = needsOf([{ id: 1, name: 'photographer', importance: 'must' }], []);
const now = new Date('2026-12-21T10:00:00Z');
const { offers } = acceptFoundOffers([{ need: 'photographer', title: 'Studio', url: 'https://studio.example/' }], {
  rows: detectGaps(needs, {}),
  prev: null,
  ttlHours: 168,
  now
});
const cacheOf = (list: any[]) => ({ version: 1, fetchedAt: now.toISOString(), provider: null, offers: list, dismissed: [] });
const panel = (enabled: boolean, list: any[], at = now) =>
  externalPanel({ enabled, ttlHours: 168, needs, enrichment: {}, proposals: [], place: null, aiMetaExternal: cacheOf(list), now: at });

describe('externalPanel with the paid search off', () => {
  it("shows what her agent found, and never a button that buys a search", () => {
    expect(panel(false, offers)).toMatchObject({ enabled: true, canSearch: false, gaps: { 'm:0': 'uncovered' } });
    expect(panel(false, offers).offers).toHaveLength(1);
  });

  it('keeps bought results hidden, but still says which parts are open', () => {
    const p = panel(false, [{ ...offers[0], provider: 'gemini' }]);
    expect(p).toMatchObject({ enabled: false, offers: [], gaps: { 'm:0': 'uncovered' } });
  });

  it('ages each offer on its own clock', () => {
    const old = { ...offers[0], fetchedAt: '2026-12-01T10:00:00Z' };
    expect(panel(true, [old]).offers).toHaveLength(0);
  });
});
