// Preloaded into the meetings site's dev server (node --import) while it is being filmed.
// In development the site forwards /api/send and /api/action to http://localhost:5173 (the main
// site). Here those calls go to the in-memory stand-in that shoot.mjs runs (GM_FAKE), and any
// other host is refused, so filming can neither read nor write real data.
const FAKE = process.env.GM_FAKE;
const real = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
  if (url.host === 'localhost:5173') return real(FAKE + url.pathname + url.search, init ?? input);
  if (['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return real(input, init);
  return Promise.reject(new Error(`sealed: ${url.host} is not reachable while filming`));
};
