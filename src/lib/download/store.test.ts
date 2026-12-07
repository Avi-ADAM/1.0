import { describe, expect, it } from 'vitest';
import { MS_STORE_URL, isOurDesktopApp } from './store.js';

describe('MS_STORE_URL', () => {
  it('is the https listing of the Store id', () => {
    const u = new URL(MS_STORE_URL);
    expect(u.protocol).toBe('https:');
    expect(u.hostname).toBe('apps.microsoft.com');
    expect(u.pathname).toBe('/detail/9PKWJRVM2GR5');
  });
});

describe('isOurDesktopApp', () => {
  const edge =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';

  it('recognises the WebView2 user agent the app stamps', () => {
    expect(isOurDesktopApp(`${edge} 1lev1-desktop/0.1.2`)).toBe(true);
  });

  it('is false for an ordinary browser', () => {
    expect(isOurDesktopApp(edge)).toBe(false);
  });

  it('does not match the token glued to another word', () => {
    expect(isOurDesktopApp(`${edge} not1lev1-desktop/1.0`)).toBe(false);
  });

  it('is false with no user agent', () => {
    expect(isOurDesktopApp('')).toBe(false);
    expect(isOurDesktopApp(undefined)).toBe(false);
    expect(isOurDesktopApp(null)).toBe(false);
  });
});
