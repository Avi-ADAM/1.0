import { describe, it, expect } from 'vitest';
import {
  DEFAULT_REDIRECT,
  isMeetingsUrl,
  safeRedirectTarget,
  signupHrefFor,
  signupReturnTarget,
  sisterReturnTarget
} from './redirectTarget.js';

describe('safeRedirectTarget', () => {
  it('keeps a path inside this app, the shape hooks and the error screens send', () => {
    expect(safeRedirectTarget('lev/123')).toBe('lev/123');
    expect(safeRedirectTarget('/onboard?step=2')).toBe('/onboard?step=2');
  });

  it('keeps an absolute url on a 1lev1 host, so a sister app gets its visitor back', () => {
    expect(safeRedirectTarget('https://meetings.1lev1.com/meeting/42?guest=true')).toBe(
      'https://meetings.1lev1.com/meeting/42?guest=true'
    );
    expect(safeRedirectTarget('https://1lev1.com/lev')).toBe('https://1lev1.com/lev');
  });

  it('refuses to hand a freshly signed-in visitor to somebody else', () => {
    expect(safeRedirectTarget('https://evil.example/login')).toBe(DEFAULT_REDIRECT);
    // Suffix look-alikes: neither of these is a 1lev1 host.
    expect(safeRedirectTarget('https://evil1lev1.com/')).toBe(DEFAULT_REDIRECT);
    expect(safeRedirectTarget('https://1lev1.com.evil.example/')).toBe(DEFAULT_REDIRECT);
  });

  it('refuses protocol-relative urls, which read as a path but are not one', () => {
    expect(safeRedirectTarget('//evil.example')).toBe(DEFAULT_REDIRECT);
    expect(safeRedirectTarget('/\\evil.example')).toBe(DEFAULT_REDIRECT);
    expect(safeRedirectTarget('\\\\evil.example')).toBe(DEFAULT_REDIRECT);
  });

  it('refuses schemes that are not a web page', () => {
    expect(safeRedirectTarget('javascript:alert(1)')).toBe(DEFAULT_REDIRECT);
    expect(safeRedirectTarget('data:text/html,<script>')).toBe(DEFAULT_REDIRECT);
  });

  it('falls back when there is nothing usable', () => {
    expect(safeRedirectTarget(null)).toBe(DEFAULT_REDIRECT);
    expect(safeRedirectTarget('   ')).toBe(DEFAULT_REDIRECT);
    expect(safeRedirectTarget('', '/lev')).toBe('/lev');
  });

  it('lets the sister app through on localhost, where dev runs it on another port', () => {
    expect(safeRedirectTarget('http://localhost:5555/meeting/1')).toBe(
      'http://localhost:5555/meeting/1'
    );
  });
});

const MEETINGS = 'https://meetings.1lev1.com/meeting';
const WWW = 'www.1lev1.com';

describe('sisterReturnTarget', () => {
  it('keeps an absolute url on another 1lev1 host', () => {
    expect(sisterReturnTarget(MEETINGS, WWW)).toBe(MEETINGS);
    expect(sisterReturnTarget('https://consensus.1lev1.com/x', WWW)).toBe('https://consensus.1lev1.com/x');
  });

  it('is not a sister when it is this very host, or only a path', () => {
    expect(sisterReturnTarget('https://www.1lev1.com/lev', WWW)).toBe('');
    expect(sisterReturnTarget('/lev', WWW)).toBe('');
  });

  it('refuses anything safeRedirectTarget refuses', () => {
    expect(sisterReturnTarget('https://evil.example/meeting', WWW)).toBe('');
    expect(sisterReturnTarget('https://meetings.1lev1.com.evil.example/', WWW)).toBe('');
    expect(sisterReturnTarget('//meetings.1lev1.com', WWW)).toBe('');
    expect(sisterReturnTarget(null, WWW)).toBe('');
  });

  it('treats localhost on another port as the sister app in development', () => {
    expect(sisterReturnTarget('http://localhost:5555/meeting', 'localhost')).toBe('http://localhost:5555/meeting');
  });
});

describe('signupReturnTarget (the reg_next cookie)', () => {
  it('stores a sister url or a path of ours', () => {
    expect(signupReturnTarget(MEETINGS, WWW)).toBe(MEETINGS);
    expect(signupReturnTarget('/mcp-connect?x=1', WWW)).toBe('/mcp-connect?x=1');
  });

  it('stores nothing for an outside host, a protocol-relative url, or a same-host absolute url', () => {
    expect(signupReturnTarget('https://evil.example/', WWW)).toBe('');
    expect(signupReturnTarget('//evil.example', WWW)).toBe('');
    expect(signupReturnTarget('https://www.1lev1.com/lev', WWW)).toBe('');
    expect(signupReturnTarget(undefined, WWW)).toBe('');
  });
});

describe('signupHrefFor (the sign-up button on /login)', () => {
  it('sends a meetings visitor to the agreement, remembering where to return', () => {
    expect(signupHrefFor(MEETINGS, WWW)).toBe(`/hascama?next=${encodeURIComponent(MEETINGS)}`);
  });

  it('keeps the OAuth consent case', () => {
    expect(signupHrefFor('/mcp-connect?r=1', WWW)).toBe(`/hascama?next=${encodeURIComponent('/mcp-connect?r=1')}`);
  });

  it('sends a guest from a public page to the agreement with where they were', () => {
    expect(signupHrefFor('/project/1', WWW)).toBe(`/hascama?from=${encodeURIComponent('/project/1')}`);
    expect(signupHrefFor('availableMission/291', WWW)).toBe(`/hascama?from=${encodeURIComponent('availableMission/291')}`);
  });

  it('leaves everyone else on the home page route', () => {
    expect(signupHrefFor('', WWW)).toBe('/');
    expect(signupHrefFor('/lev/3', WWW)).toBe(`/?from=${encodeURIComponent('/lev/3')}`);
  });
});

describe('isMeetingsUrl', () => {
  it('recognises the meetings app only', () => {
    expect(isMeetingsUrl(MEETINGS)).toBe(true);
    expect(isMeetingsUrl('https://consensus.1lev1.com/')).toBe(false);
    expect(isMeetingsUrl('/meeting')).toBe(false);
    expect(isMeetingsUrl(undefined)).toBe(false);
  });
});
