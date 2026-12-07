import { describe, expect, it, vi } from 'vitest';
import { FLASH_COOKIE, flashCookieHeader, flashEvent, takeFlash } from './flash.js';
import { EVENTS } from './track.js';

vi.mock('@vercel/analytics', () => ({ track: () => {} }));

describe('flashEvent', () => {
  const jar = () => ({ set: vi.fn() });

  it('queues an event name in a short, readable cookie', () => {
    const cookies = jar();
    flashEvent(cookies, 'email_confirmed', new URL('https://www.1lev1.com/confirm-email'));
    expect(cookies.set).toHaveBeenCalledWith(
      FLASH_COOKIE,
      'email_confirmed',
      expect.objectContaining({ path: '/', httpOnly: false, secure: true, maxAge: 600 })
    );
  });

  it('is not secure-only on a plain-http dev server', () => {
    const cookies = jar();
    flashEvent(cookies, 'email_confirmed', new URL('http://localhost:5173/confirm-email'));
    expect(cookies.set.mock.calls[0][2]).toMatchObject({ secure: false });
  });

  it('refuses anything that is not an event name', () => {
    const cookies = jar();
    flashEvent(cookies, 'a@b.co', new URL('https://www.1lev1.com/'));
    flashEvent(cookies, 'x'.repeat(40), new URL('https://www.1lev1.com/'));
    expect(cookies.set).not.toHaveBeenCalled();
  });
});

describe('takeFlash', () => {
  it('returns the queued name once and clears it', () => {
    const doc = { cookie: 'lang=he; pulse_flash=email_confirmed; un=x' };
    expect(takeFlash(doc)).toBe('email_confirmed');
    expect(doc.cookie).toBe('pulse_flash=; Max-Age=0; path=/');
  });

  it('returns nothing without the cookie', () => {
    expect(takeFlash({ cookie: 'lang=he' })).toBeNull();
    expect(takeFlash(undefined)).toBeNull();
  });

  it('clears a malformed value without returning it', () => {
    const doc = { cookie: 'pulse_flash=%40evil' };
    expect(takeFlash(doc)).toBeNull();
    expect(doc.cookie).toBe('pulse_flash=; Max-Age=0; path=/');
  });
});

describe('flashCookieHeader', () => {
  it('builds the same cookie for a hand-made redirect', () => {
    expect(flashCookieHeader('agreement_back_signed', new URL('https://www.1lev1.com/hascama?ref=true'))).toBe(
      'pulse_flash=agreement_back_signed; Path=/; Max-Age=600; SameSite=Lax; Secure'
    );
    expect(flashCookieHeader('agreement_back_signed', new URL('http://localhost:5173/hascama'))).toBe(
      'pulse_flash=agreement_back_signed; Path=/; Max-Age=600; SameSite=Lax'
    );
  });

  it('refuses anything that is not an event name', () => {
    expect(flashCookieHeader('a; Domain=.evil', new URL('https://www.1lev1.com/'))).toBeNull();
  });
});

describe('the events the server flashes are on the list', () => {
  it.each(['email_confirmed', 'agreement_back_signed'])('%s is allowed, with no properties', (name) => {
    expect(EVENTS[name as keyof typeof EVENTS]).toEqual([]);
  });
});
