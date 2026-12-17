// src/lib/server/googleConnectedApps.ts
//
// Domain verification for Google's Connected Apps (Gemini app, Search AI Mode).
// Google Connected Console hands the developer a file, google-connected-apps.json,
// whose `verification_tokens` array must be served at
// https://<domain>/.well-known/google-connected-apps with HTTP 200 and no
// redirect (developers.google.com/connected-apps/gpc/prerequisites).
//
// The token lives in GOOGLE_CONNECTED_APPS_TOKENS, never in the repo. The env
// var takes either the downloaded file's whole JSON, or the bare token(s)
// separated by commas or spaces, so pasting whichever is at hand works.

/** Tokens from the env value, or [] when there are none to serve. */
export function parseVerificationTokens(raw: string | undefined | null): string[] {
  const value = String(raw ?? '').trim();
  if (!value) return [];

  if (value.startsWith('{')) {
    try {
      const parsed = JSON.parse(value);
      const list = parsed?.verification_tokens;
      if (!Array.isArray(list)) return [];
      return clean(list);
    } catch {
      return [];
    }
  }
  return clean(value.split(/[\s,]+/));
}

function clean(list: unknown[]): string[] {
  const out: string[] = [];
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const t = item.trim();
    // A token is an opaque string; anything with quotes, brackets or control
    // characters is a paste gone wrong, not a token.
    if (!t || t.length > 512 || /[\s"'<>{}[\]\\]/.test(t)) continue;
    if (!out.includes(t)) out.push(t);
  }
  return out;
}

/** The document Google reads, or null when nothing is configured (→ 404). */
export function verificationDocument(raw: string | undefined | null) {
  const verification_tokens = parseVerificationTokens(raw);
  return verification_tokens.length ? { verification_tokens } : null;
}
