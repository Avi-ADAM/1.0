// Google Connected Apps domain verification (Gemini app, Search AI Mode).
// Served straight from here with 200 and no redirect, as Google requires; the
// token is GOOGLE_CONNECTED_APPS_TOKENS (see $lib/server/googleConnectedApps).
// Public and unauthenticated by design: Google reads it before any sign-in.
import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import type { RequestHandler } from './$types';
import { verificationDocument } from '$lib/server/googleConnectedApps.js';

export const GET: RequestHandler = async () => {
  const doc = verificationDocument(env.GOOGLE_CONNECTED_APPS_TOKENS);
  if (!doc) {
    return json({ error: 'not_configured' }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  }
  // Short cache: a new token from the console should show up within minutes.
  return json(doc, { headers: { 'Cache-Control': 'public, max-age=300' } });
};
