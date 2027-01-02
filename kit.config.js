import path from 'node:path';
import adapter from '@sveltejs/adapter-node';
import staticAdapter from '@sveltejs/adapter-static';
import noPink from './no-pink.cjs';

/**
 * What `vite.config.js` and `vitest.config.js` both hand to Vite. SvelteKit 3
 * no longer reads a `svelte.config.js`: its options go to the `sveltekit()`
 * plugin.
 */

/**
 * Kit 3 stopped defining `$lib` by itself. It is a plain Vite alias here, and
 * the same two names are in `jsconfig.json` → `paths` for the type checker.
 */
export const alias = {
  $lib: path.resolve('./src/lib'),
  $generated: path.resolve('./src/generated')
};

/** @returns {Parameters<typeof import('@sveltejs/kit/vite').sveltekit>[0]} */
export function kitOptions() {
  if (process.env.ADAPTER === 'mobile') {
    // Tauri (Android/desktop) build: pure SPA, no SvelteKit server at runtime.
    // All /api/* traffic must go to the remote server (VITE_URL) — see $lib/platform.
    return {
      preprocess: [noPink.markup],
      adapter: staticAdapter({
        pages: 'build',
        assets: 'build',
        fallback: 'index.html',
        precompress: false,
        strict: false
      })
    };
  }
  return {
    // Business has no pink: the drawings and inline styles (their stylesheets: postcss.config.cjs).
    preprocess: [noPink.markup],
    adapter: adapter({ out: 'build' }),
    // The cross-site form check lives in hooks.server.js ($lib/server/csrf.js),
    // which carries the trusted-origin list (the www pages posting
    // /api/upload here) and exempts /oauth/token — kit's own check has no
    // per-route escape.
    csrf: { trustedOrigins: ['*'] }
  };
}
