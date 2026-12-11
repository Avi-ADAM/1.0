import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  canonicalUrl,
  cleanLine,
  inferCompensation,
  normalizeOpportunity,
  LIMITS,
  DEFAULT_TTL_DAYS,
  MAX_TTL_DAYS
} from './normalize';

const NOW = Date.parse('2026-12-10T10:00:00Z');
const DAY = 24 * 60 * 60 * 1000;

function ok(input: Parameters<typeof normalizeOpportunity>[0], uid = '7') {
  const r = normalizeOpportunity(input, uid, NOW);
  if (r.ok === false) throw new Error(r.errors.join('; '));
  return r.value;
}

describe('canonicalUrl', () => {
  it('drops tracking, fragments and trailing slashes, and sorts the rest', () => {
    expect(canonicalUrl('https://Example.com/jobs/12/?utm_source=x&b=2&a=1&fbclid=z#top')).toBe(
      'https://example.com/jobs/12?a=1&b=2'
    );
    expect(canonicalUrl('https://example.com/')).toBe('https://example.com');
  });

  it('gives the same key for the same page shared two ways', () => {
    expect(canonicalUrl('https://site.io/p?id=4&utm_medium=social')).toBe(canonicalUrl('https://SITE.io/p/?id=4'));
  });

  it('refuses what is not a link a person should open', () => {
    expect(canonicalUrl('javascript:alert(1)')).toBeNull();
    expect(canonicalUrl('ftp://x.org/a')).toBeNull();
    expect(canonicalUrl('https://user:pw@x.org/')).toBeNull();
    expect(canonicalUrl('not a url')).toBeNull();
    expect(canonicalUrl(42)).toBeNull();
  });
});

describe('cleanLine', () => {
  it('removes hidden and direction-override characters', () => {
    expect(cleanLine('Dev‮eloper​ needed\u0007', 100)).toBe('Developer needed');
  });
  it('caps the length', () => {
    expect(cleanLine('x'.repeat(500), 10)).toHaveLength(10);
  });
});

describe('inferCompensation', () => {
  it('reads equity, cash and both, in several languages', () => {
    expect(inferCompensation('Looking for a co-founder, equity only')).toBe('equity');
    expect(inferCompensation('מחפשים מפתח, מוכנים לתת אחוזים')).toBe('equity');
    expect(inferCompensation('Freelance, budget $3k')).toBe('cash');
    expect(inferCompensation('תקציב מוגבל, אפשר שותפות')).toBe('mixed');
    expect(inferCompensation('מחפשים מתנדבים לפרויקט')).toBe('volunteer');
    expect(inferCompensation('A nice idea')).toBe('unknown');
  });
});

describe('normalizeOpportunity', () => {
  it('keeps what the agent sent, cleaned, with provenance and dedupe keys', () => {
    const v = ok({
      url: 'https://www.facebook.com/groups/1/posts/2?utm_source=share',
      title: '  Looking for an MVP developer ',
      excerpt: 'Limited budget, partnership possible.',
      sourceName: 'facebook-group:startups-il',
      kindHint: 'need',
      skills: ['Svelte', 'node', 'svelte', ''],
      seenAt: '2026-12-10T08:00:00Z'
    });
    expect(v.title).toBe('Looking for an MVP developer');
    expect(v.kind).toBe('need');
    expect(v.compensation).toBe('mixed');
    expect(v.skillWords).toEqual(['Svelte', 'node']);
    expect(v.sourceName).toBe('facebook-group:startups-il');
    expect(v.canonicalUrl).toBe('https://www.facebook.com/groups/1/posts/2');
    expect(v.contentKey.startsWith('7:')).toBe(true);
    expect(v.urlKey?.startsWith('7:')).toBe(true);
    expect(v.seenAt).toBe('2026-12-10T08:00:00.000Z');
  });

  it('derives a title from the excerpt and the source from the host', () => {
    const v = ok({ url: 'https://jobs.example.org/a', excerpt: 'Need a video editor for a 10-part series' });
    expect(v.title).toBe('Need a video editor for a 10-part series');
    expect(v.sourceName).toBe('jobs.example.org');
  });

  it('refuses an empty submission and a bad link, saying why', () => {
    const empty = normalizeOpportunity({}, '7', NOW);
    expect(empty.ok).toBe(false);
    const bad = normalizeOpportunity({ title: 'x', url: 'javascript:alert(1)' }, '7', NOW);
    expect(bad.ok).toBe(false);
    if (bad.ok === false) expect(bad.errors[0]).toMatch(/url/);
  });

  it('an explicit compensation wins over the guess, an unknown kind falls back to need', () => {
    const v = ok({ title: 'Paid gig, $500', compensation: 'barter', kindHint: 'spaceship' });
    expect(v.compensation).toBe('barter');
    expect(v.kind).toBe('need');
  });

  it('expires in 30 days by default and never beyond 90 or before tomorrow', () => {
    expect(Date.parse(ok({ title: 'a' }).expiresAt)).toBe(NOW + DEFAULT_TTL_DAYS * DAY);
    expect(Date.parse(ok({ title: 'a', expiresAt: '2030-01-01' }).expiresAt)).toBe(NOW + MAX_TTL_DAYS * DAY);
    expect(Date.parse(ok({ title: 'a', expiresAt: '2020-01-01' }).expiresAt)).toBe(NOW + DAY);
  });

  it('a "seen" time in the future reads as now', () => {
    expect(ok({ title: 'a', seenAt: '2027-06-01' }).seenAt).toBe(new Date(NOW).toISOString());
  });

  it('the same text from two users makes two rows, from one user one', () => {
    const a = ok({ title: 'Same text', excerpt: 'body' }, '1');
    const b = ok({ title: 'Same  text ', excerpt: 'body' }, '1');
    const c = ok({ title: 'Same text', excerpt: 'body' }, '2');
    expect(a.contentKey).toBe(b.contentKey);
    expect(a.contentKey).not.toBe(c.contentKey);
  });

  it('never exceeds the field limits, whatever arrives', () => {
    fc.assert(
      fc.property(fc.string(), fc.string(), fc.array(fc.string(), { maxLength: 40 }), (title, excerpt, skills) => {
        const r = normalizeOpportunity({ title, excerpt, skills }, '9', NOW);
        if (!r.ok) return true;
        return (
          r.value.title.length <= LIMITS.title + 1 &&
          r.value.summary.length <= LIMITS.excerpt &&
          r.value.skillWords.length <= LIMITS.skills
        );
      })
    );
  });
});
