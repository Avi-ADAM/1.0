import { describe, expect, it } from 'vitest';
import { CSP_REPORT_ONLY, CSP_REPORT_PATH, readCspReport } from './csp.js';

describe('CSP_REPORT_ONLY', () => {
  it('is one header line that names where to report', () => {
    expect(CSP_REPORT_ONLY).not.toMatch(/[\r\n]/);
    expect(CSP_REPORT_ONLY).toContain(`report-uri ${CSP_REPORT_PATH}`);
    expect(CSP_REPORT_ONLY).toContain("object-src 'none'");
  });

  it('knows what the site itself loads, or every page view is a report', () => {
    const of = (name: string) => CSP_REPORT_ONLY.split('; ').find((d) => d.startsWith(name + ' ')) ?? '';
    expect(of('script-src')).toContain('https://pulse.1lev1.com');
    expect(of('script-src')).toContain('https://telegram.org');
    expect(of('font-src')).toContain('https://res.cloudinary.com');
  });
});

describe('readCspReport', () => {
  const report = (r: Record<string, unknown>) => readCspReport({ 'csp-report': r });

  it('keeps the rule, the origin and the page — not the query, not the full address', () => {
    expect(
      report({
        'effective-directive': 'script-src-elem',
        'blocked-uri': 'https://cdn.example.com/a.js?key=secret',
        'document-uri': 'https://www.1lev1.com/wish/new?token=secret',
        'script-sample': 'secret()'
      })
    ).toEqual({ directive: 'script-src-elem', blocked: 'https://cdn.example.com', page: '/wish/new' });
  });

  it('reads the older field and the keywords', () => {
    expect(
      report({ 'violated-directive': "script-src 'self'", 'blocked-uri': 'eval', 'document-uri': 'https://x.co/' })
    ).toEqual({ directive: 'script-src', blocked: 'eval', page: '/' });
  });

  it('refuses what is not a report', () => {
    for (const body of [null, 'x', {}, { 'csp-report': 1 }, { 'csp-report': { 'effective-directive': 'a\nb' } }]) {
      expect(readCspReport(body)).toBeNull();
    }
  });
});
