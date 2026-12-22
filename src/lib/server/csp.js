/**
 * Content-Security-Policy, in report-only: the browser runs everything as
 * before and tells us what a real policy would have stopped
 * (PLAN_SECURITY_BASELINE 1.12). Enforcing comes after the reports are quiet.
 *
 * What it asks, in order of worth: scripts only from here, no plugins, no
 * `<base>` that redirects relative links, no framing by others. Images, media
 * and connections stay open to any https address — members paste links and
 * pictures from everywhere, and a rule nobody can meet teaches nothing.
 *
 * `'unsafe-inline'` for scripts is still here because app.html and kit's own
 * start-up script are inline. Dropping it needs a nonce on each of them; that
 * is the step that makes the policy stop an injected script, and it comes next.
 */

export const CSP_REPORT_PATH = '/api/csp-report';

/** @type {Record<string, string[]>} */
const DIRECTIVES = {
  'default-src': ["'self'"],
  'base-uri': ["'self'"],
  'object-src': ["'none'"],
  'frame-ancestors': ["'self'"],
  'form-action': ["'self'", 'https://*.1lev1.com'],
  // pulse: our visit counter ($lib/analytics/track). telegram.org: the sign-in widget.
  'script-src': [
    "'self'",
    "'unsafe-inline'",
    "'wasm-unsafe-eval'",
    'https://pulse.1lev1.com',
    'https://telegram.org'
  ],
  'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  // Cloudinary: the site's own Hebrew faces (app.postcss).
  'font-src': [
    "'self'",
    'data:',
    'https://res.cloudinary.com',
    'https://fonts.gstatic.com',
    'https://fonts.openmaptiles.org'
  ],
  'img-src': ["'self'", 'data:', 'blob:', 'https:'],
  'media-src': ["'self'", 'data:', 'blob:', 'https:'],
  'connect-src': ["'self'", 'blob:', 'data:', 'https:', 'wss:'],
  'frame-src': ["'self'", 'blob:', 'https:'],
  'worker-src': ["'self'", 'blob:'],
  'manifest-src': ["'self'"],
  'report-uri': [CSP_REPORT_PATH]
};

export const CSP_REPORT_ONLY = Object.entries(DIRECTIVES)
  .map(([name, sources]) => `${name} ${sources.join(' ')}`)
  .join('; ');

/** @param {unknown} value */
function originOf(value) {
  const raw = typeof value === 'string' ? value : '';
  // Keywords the browser sends instead of an address: inline, eval, data, blob …
  if (/^[a-z-]{1,30}$/.test(raw)) return raw;
  try {
    const url = new URL(raw);
    return url.origin === 'null' ? url.protocol : url.origin;
  } catch {
    return '?';
  }
}

/** @param {unknown} value the page's address, without the query — it can carry a token */
function pathOf(value) {
  try {
    return new URL(String(value)).pathname.slice(0, 120);
  } catch {
    return '?';
  }
}

/**
 * One line's worth of a browser's report: which rule, whose address, which
 * page. Never a full URL, a code sample or a referrer.
 *
 * @param {unknown} body
 * @returns {{ directive: string, blocked: string, page: string } | null}
 */
export function readCspReport(body) {
  const report = /** @type {any} */ (body)?.['csp-report'];
  if (!report || typeof report !== 'object') return null;
  const directive = String(report['effective-directive'] || report['violated-directive'] || '')
    .split(' ')[0]
    .slice(0, 40);
  if (!/^[a-z-]+$/.test(directive)) return null;
  return { directive, blocked: originOf(report['blocked-uri']), page: pathOf(report['document-uri']) };
}
