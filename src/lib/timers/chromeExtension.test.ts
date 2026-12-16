import { describe, it, expect } from 'vitest';
import {
  CHROME_EXTENSION_ID,
  CHROME_EXTENSION_URL,
  chromeExtensionUrl,
  canInstallChromeExtension
} from './chromeExtension.js';

const CHROME_WIN =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const EDGE =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
const CHROME_ANDROID =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const FIREFOX = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0';
const SAFARI_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const CHROME_IOS =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1';

describe('CHROME_EXTENSION_URL', () => {
  it('is the store listing of the published item', () => {
    const u = new URL(CHROME_EXTENSION_URL);
    expect(u.protocol).toBe('https:');
    expect(u.hostname).toBe('chromewebstore.google.com');
    expect(u.pathname.endsWith(`/${CHROME_EXTENSION_ID}`)).toBe(true);
  });
});

describe('chromeExtensionUrl', () => {
  it('tags the placement as utm_source', () => {
    expect(new URL(chromeExtensionUrl('timers')).searchParams.get('utm_source')).toBe('1lev1-timers');
  });
  it('falls back to the plain listing for an empty or odd source', () => {
    expect(chromeExtensionUrl()).toBe(CHROME_EXTENSION_URL);
    expect(chromeExtensionUrl('a b&c=d')).toBe(CHROME_EXTENSION_URL);
  });
});

describe('canInstallChromeExtension', () => {
  it('says yes to Chromium on a computer', () => {
    expect(canInstallChromeExtension(CHROME_WIN)).toBe(true);
    expect(canInstallChromeExtension(EDGE)).toBe(true);
  });
  it('says no to phones, Firefox and Safari', () => {
    expect(canInstallChromeExtension(CHROME_ANDROID)).toBe(false);
    expect(canInstallChromeExtension(CHROME_IOS)).toBe(false);
    expect(canInstallChromeExtension(FIREFOX)).toBe(false);
    expect(canInstallChromeExtension(SAFARI_MAC)).toBe(false);
    expect(canInstallChromeExtension('')).toBe(false);
  });
  it('prefers client hints when the browser gives them', () => {
    const brands = [{ brand: 'Google Chrome' }, { brand: 'Chromium' }, { brand: 'Not_A Brand' }];
    expect(canInstallChromeExtension(CHROME_WIN, { brands, mobile: false })).toBe(true);
    expect(canInstallChromeExtension(CHROME_WIN, { brands, mobile: true })).toBe(false);
  });
});
