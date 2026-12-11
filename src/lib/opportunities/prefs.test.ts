import { describe, it, expect } from 'vitest';
import { normalizeDiscoveryPrefs, DEFAULT_PER_WEEK } from './prefs';

describe('normalizeDiscoveryPrefs', () => {
  it('defaults to off, empty and five a week', () => {
    expect(normalizeDiscoveryPrefs(undefined)).toEqual({
      mode: 'off', seeking: '', offering: '', compensationAccept: [], maxPerWeek: DEFAULT_PER_WEEK, externalSearch: false
    });
  });

  it('keeps known modes and compensations only, in canonical order', () => {
    const p = normalizeDiscoveryPrefs({ mode: 'passive', compensationAccept: ['equity', 'bogus', 'cash', 'unknown'] });
    expect(p.mode).toBe('passive');
    expect(p.compensationAccept).toEqual(['cash', 'equity']);
    expect(normalizeDiscoveryPrefs({ mode: 'everything' }).mode).toBe('off');
  });

  it('clamps the weekly number and cleans the text', () => {
    expect(normalizeDiscoveryPrefs({ maxPerWeek: 500 }).maxPerWeek).toBe(50);
    expect(normalizeDiscoveryPrefs({ maxPerWeek: 0 }).maxPerWeek).toBe(1);
    expect(normalizeDiscoveryPrefs({ maxPerWeek: 'x' }).maxPerWeek).toBe(DEFAULT_PER_WEEK);
    const p = normalizeDiscoveryPrefs({ seeking: 'design‮work '.repeat(200) });
    expect(p.seeking).not.toMatch(/‮/);
    expect(p.seeking.length).toBeLessThanOrEqual(1000);
  });

  it('only a literal true turns external search on', () => {
    expect(normalizeDiscoveryPrefs({ externalSearch: 'true' }).externalSearch).toBe(false);
    expect(normalizeDiscoveryPrefs({ externalSearch: true }).externalSearch).toBe(true);
  });
});
