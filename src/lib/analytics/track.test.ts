import { describe, it, expect, vi, afterEach } from 'vitest';

import { sanitize, track, beforeSend, loadPulse, flushPulse, BEFORE_SEND_GLOBAL } from './track.js';

describe('sanitize', () => {
  it('drops an event that is not on the list', () => {
    expect(sanitize('whatever', { cta: 'join' })).toBeNull();
  });

  it('keeps only allowed keys', () => {
    expect(sanitize('home_cta', { cta: 'join', email: 'a@b.c', uid: 7 })).toEqual({ cta: 'join' });
  });

  it('refuses values that could be personal data', () => {
    expect(sanitize('signup_invalid', { field: 'a@b.c' })).toEqual({});
    expect(sanitize('signup_invalid', { field: 'Baruch Cohen' })).toEqual({});
    expect(sanitize('signup_invalid', { field: 'רקמה' })).toEqual({});
    expect(sanitize('signup_invalid', { field: 'x'.repeat(33) })).toEqual({});
    expect(sanitize('signup_invalid', { field: { nested: 1 } })).toEqual({});
  });

  it('passes booleans, finite numbers and short identifiers', () => {
    expect(sanitize('plan_open', { guest: true })).toEqual({ guest: true });
    expect(sanitize('agreement_out', { from: 'infobox' })).toEqual({ from: 'infobox' });
  });

  it('the supplier funnel carries enums and counts, never what the supplier typed', () => {
    expect(sanitize('business_analyze', { entry: 'join', source: 'url', url: 'https://dana.co.il' })).toEqual({
      entry: 'join',
      source: 'url'
    });
    expect(sanitize('business_analyzed', { entry: 'join', ok: false, reason: '429', products: 3, name: 'Dana' })).toEqual({
      entry: 'join',
      ok: false,
      reason: '429',
      products: 3
    });
    expect(sanitize('supplier_prepared', { ok: true, email: 'd@x.co' })).toEqual({ ok: true });
    expect(sanitize('blueprint_review', { mode: 'studio' })).toEqual({ mode: 'studio' });
  });
});

describe('track', () => {
  afterEach(() => {
    delete (window as any).umami;
  });

  it('is a no-op without umami, and never throws', () => {
    expect(() => track('signup_submit', { door: 'main' })).not.toThrow();
  });

  it('sends only the sanitized props', () => {
    const umamiTrack = vi.fn(() => Promise.resolve());
    (window as any).umami = { track: umamiTrack };
    track('home_cta', { cta: 'join', email: 'a@b.c' });
    expect(umamiTrack).toHaveBeenCalledWith('home_cta', { cta: 'join' });
  });

  it('sends nothing for an unknown event', () => {
    const umamiTrack = vi.fn(() => Promise.resolve());
    (window as any).umami = { track: umamiTrack };
    track('nope' as any);
    expect(umamiTrack).not.toHaveBeenCalled();
  });

  it('holds an event fired before the script loaded and sends it on load', () => {
    const tag = document.createElement('script');
    tag.dataset.pulse = '';
    document.head.appendChild(tag);
    try {
      track('email_confirmed');
      const umamiTrack = vi.fn(() => Promise.resolve());
      (window as any).umami = { track: umamiTrack };
      flushPulse();
      expect(umamiTrack).toHaveBeenCalledWith('email_confirmed', {});
      flushPulse();
      expect(umamiTrack).toHaveBeenCalledTimes(1);
    } finally {
      tag.remove();
    }
  });

  it('survives a throwing tracker', () => {
    (window as any).umami = {
      track: () => {
        throw new Error('blocked');
      }
    };
    expect(() => track('signup_ok', { door: 'main' })).not.toThrow();
  });
});

describe('beforeSend', () => {
  it('strips query and hash from url and referrer', () => {
    const p = beforeSend('pageview', {
      url: '/signup?fp=abc&un=Dana',
      referrer: 'https://agreement.1lev1.com/hascama?name=Dana#x'
    });
    expect(p).toEqual({ url: '/signup', referrer: 'https://agreement.1lev1.com/hascama' });
  });

  it('never sends the key of a page only its link opens, nor what the page is called', () => {
    const key = `12.${'a'.repeat(43)}`;
    expect(beforeSend('pageview', { url: `/plan/${key}?gap=w1`, referrer: '', title: 'Dana’s party' })).toEqual({ url: '/plan/:key', referrer: '', title: '' });
    expect(beforeSend('pageview', { url: '/plan/new', title: 'What it takes' })).toEqual({ url: '/plan/new', title: 'What it takes' });
  });
});

describe('loadPulse', () => {
  afterEach(() => {
    document.head.querySelectorAll('script[data-pulse]').forEach((s) => s.remove());
  });

  it('loads nothing without a website id', () => {
    loadPulse({ websiteId: '' });
    expect(document.querySelector('script[data-pulse]')).toBeNull();
  });

  it('adds one privacy-configured script', () => {
    loadPulse({ websiteId: 'w1', src: 'data:text/javascript,' });
    loadPulse({ websiteId: 'w1', src: 'data:text/javascript,' });
    const all = document.querySelectorAll('script[data-pulse]');
    expect(all).toHaveLength(1);
    const s = all[0] as HTMLScriptElement;
    expect(s.dataset.websiteId).toBe('w1');
    expect(s.dataset.excludeSearch).toBe('true');
    expect(s.dataset.excludeHash).toBe('true');
    expect(s.dataset.beforeSend).toBe(BEFORE_SEND_GLOBAL);
    expect(typeof (window as any)[BEFORE_SEND_GLOBAL]).toBe('function');
  });
});
