// Ambient SvelteKit types for this app.
//
// `event.locals` is populated in hooks.server.js on every request; without
// these declarations every `locals.lang` / `locals.tok` read in a +page.server
// file is a type error ("Property 'lang' does not exist on type 'Locals'").
declare global {
  namespace App {
    interface Locals {
      /** UI locale for this request, resolved from ?lang / path / cookie. */
      lang: import('$lib/i18n/locales.js').Locale;
      /** Set by a member-written page's loader when it rendered a real UGC translation (`$lib/server/seo/ugcIndex.js`). */
      ugcTranslated?: boolean;
      /** Raw Accept-Language header, kept for client-side fallbacks. */
      userAgent: string | null;
      /** ISO-4217 code amounts are shown in: the `currency` cookie, else guessed from Accept-Language. */
      currency: string;
      /** Whether `currency` is the reader's own choice (cookie) rather than a guess. */
      currencyChosen: boolean;
      /** Derived from the sec-ch-ua-mobile client hint. */
      isDesktop: boolean;
      /** JWT from the HttpOnly cookie, or false when signed out. */
      tok: string | false;
      /**
       * Signed-in user id, or false. Derived from the **signed** JWT (see
       * `src/lib/server/identity.js`) — never from the client-writable `id`
       * cookie, which any caller can set to any value.
       */
      uid: string | false;
      /** Signed-in username, from the same verified source as `uid`. */
      un: string | false;
      /**
       * A JWT was present but nobody could be asked whose it is (network /
       * upstream failure), so `uid` is false for this request only. Not a
       * signed-out visitor: pages should offer a retry, not /login (QA C-4).
       */
      identityUnreachable?: boolean;
      /** Signed-in email, or false. */
      email: string | false;
      /**
       * The request arrived with a JWT cookie whose `exp` had passed. The
       * request is treated as signed-out (`tok === false`) and the dead cookies
       * are cleared, but pages can still say "your session expired" instead of
       * silently pretending the visitor was never logged in.
       */
      sessionExpired: boolean;
      /**
       * Visual identity for this request: the `theme` cookie, overridden by
       * `?theme=` when a shared link pins one. Already stamped onto <html> by
       * the hook — this is here for server code that has to branch on it.
       */
      theme: 'personal' | 'business';
      /**
       * Correlation id for this request (incoming `x-request-id` or a fresh
       * uuid), echoed on the response and stamped on every log line below.
       */
      reqId: string;
      /** Request-scoped structured logger — `locals.log.info('…', { … })`. */
      log: import('$lib/server/log.js').Logger;
    }

    /** Shape returned by `handleError` in hooks.server.js / hooks.client.js. */
    interface Error {
      message: string;
      /**
       * `auth` = sign-in problem (expired/misaligned token); `unreachable` = the
       * backend did not answer (a load's 503 — never a 404, see
       * $lib/server/sendReply.js); `server` = anything else.
       */
      code?: 'auth' | 'server' | 'unreachable';
      /** Path (without the leading slash) the visitor was trying to reach. */
      from?: string;
      sessionExpired?: boolean;
    }

    /** Shallow-routing state (`pushState`) — a screen inside a page with its own history entry. */
    interface PageState {
      /** The moach sales page's split screen (`prPr/hamatanot.svelte`). */
      salesSplit?: boolean;
      /** The declaration, the second screen of /signup. */
      declaration?: boolean;
      /** An open sheet of the site's menu ($lib/nav/state.svelte), so the back button closes it. */
      nav?: 'plus' | 'all';
    }
  }
}

export {};
