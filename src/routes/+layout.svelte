<script>
  /* const app = firebase()
  import { getMessaging, onMessage } from "firebase/messaging";

$: if(browser){
  const messaging = getMessaging(app);

onMessage(messaging, (payload) => {
  console.log('Message received. ', payload);
  // ...
});
}*/
  import '../app.postcss';
  import { Toaster } from 'svelte-sonner';
  import { lang, doesLang, langUs } from '$lib/stores/lang.js';
  import SucssesConf from '$lib/celim/sucssesConf.svelte';
  import { confettiStore } from '$lib/stores/confettiStore';
  // Importing the store also wires <html> class syncing and the
  // prefers-color-scheme listener on load. The classes themselves are already
  // on the element (server-stamped + the inline script in app.html); this
  // keeps them in step once the user changes a setting.
  import { setTheme } from '$lib/stores/theme';
  import { normalizeTheme, THEME_PARAM } from '$lib/theme/themeParam.js';
  import { onMount } from 'svelte';
  import { locale, isRtl, t } from '$lib/translations';
  import { dirOf } from '$lib/translations/dir.js';
  import { goto, afterNavigate, beforeNavigate, invalidate } from '$app/navigation';
  import { goToPath } from '$lib/func/goToPath';
  import { startSwReadCache, tellSwOwner } from '$lib/offline/swBridge';
  import { navigating, page } from '$app/state';
  import { browser } from '$app/env';
  import SessionExpiredBanner from '$lib/components/screens/SessionExpiredBanner.svelte';
  import OfflineBanner from '$lib/components/screens/OfflineBanner.svelte';
  import MobileFooter from '$lib/components/footer/mobileFooter.svelte';
  import SiteNav from '$lib/components/nav/SiteNav.svelte';
  import AccessibilityPanel from '$lib/components/a11y/AccessibilityPanel.svelte';
  // Importing the store wires the <html> classes for the saved display
  // preferences, the same way the theme store does above.
  import '$lib/stores/a11y.js';
  import { showFoot } from '$lib/stores/showFoot.js';
  import { Bot } from '$lib/components/bot';
  // One editor for logged work hours, mounted once so `openTimeEditor` reaches
  // it from any page — a lev card, the moach, the bot, a notification link.
  import TimeEditorDialog from '$lib/components/timers/TimeEditorDialog.svelte';
  import OpeningMessageHost from '$lib/components/candidacy/OpeningMessageHost.svelte';
  import { socketClient } from '$lib/stores/socketClient';
  import { realtimeBus } from '$lib/realtime/bus.svelte';
  import { patchUser } from '$lib/stores/userStore.js';
  import { toast } from 'svelte-sonner';
  import { addMes } from '$lib/stores/pendMisMes.js';
  import { forumStore } from '$lib/stores/forumStore';
  import { MoneyState, provideMoney, ensureRates } from '$lib/money/context.svelte';
  import { ensureVocab } from '$lib/translation/vocab.svelte';
  import { syncWebMcp } from '$lib/webmcp/sync';
  import ReportHost from '$lib/components/report/ReportHost.svelte';
  import { keepPage } from '$lib/report/trail';

  /**
   * @typedef {Object} Props
   * @property {any} [data] - import firebase from "$lib/func/firebase";
   * @property {import('svelte').Snippet} [children]
   */

  /** @type {Props} */
  let { data, children } = $props();

  // Server render: put THIS request's language on the shared i18n instance,
  // synchronously, before any component reads `$t`.
  //
  // `$lib/translations` is one module-level instance for every request the
  // server handles at once. `locale.set()` does not switch it: it starts a
  // load, and when that load resolves the library calls `locale.forceSet()` -
  // for whichever request started it. So while this request awaited its own
  // `loadTranslations` in the layout load, another request's load could land
  // and switch the shared locale, and this page rendered in that language (72
  // concurrent requests: 15 wrong, `/project` in Chinese for a Hebrew reader;
  // PLAN_MULTILINGUAL_SEO §7). The render itself is synchronous, so setting
  // the locale here - its first line - holds for the whole page. This
  // request's translations are already loaded: the layout load awaited them.
  if (!browser && data?.lang) {
    locale.forceSet(data.lang);
    lang.set(data.lang);
    langUs.set(data.lang);
  }

  // The reader's currency and today's rates for every <Money> below
  // (PLAN_MULTI_CURRENCY D-C6). Per app instance, never a module store — see
  // $lib/money/context.svelte.ts.
  const money = provideMoney(
    new MoneyState({
      currency: data?.currency,
      chosen: data?.currencyChosen,
      fx: data?.fx,
      lang: data?.lang
    })
  );
  $effect(() => {
    if (data?.lang) money.lang = data.lang;
    // A newer table arrives with a later navigation (the day rolled over, or
    // the first load gave up waiting on a cold provider).
    if (data?.fx) money.fx = data.fx;
  });
  onMount(() => {
    void ensureRates(money);
  });

  // G1b (PLAN_DISTRIBUTED_EXECUTION): the service worker keeps this member's
  // pages for when the server does not answer. It cannot read cookies, so it is
  // told who is signed in — now, and before each navigation fetches its data.
  onMount(() => startSwReadCache((key) => invalidate(key)));

  // Another 90 days for this session, once a day ($lib/auth/account).
  onMount(() => {
    if (data?.loggedIn) void import('$lib/auth/account').then((a) => a.keepSession());
  });
  beforeNavigate(() => tellSwOwner());
  // Which pages came before an error, for a report the person may send ($lib/report/trail).
  afterNavigate(({ to }) => keepPage(to?.route.id, /** @type {Record<string, string>} */ (to?.params ?? {})));

  // WebMCP (PLAN_WEBMCP): the tools this page offers a browser agent. A no-op
  // unless the browser has document.modelContext and the server has WEBMCP on.
  $effect(() => {
    if (!browser) return;
    const path = page.url.pathname;
    const signedIn = !!data?.loggedIn;
    void syncWebMcp(path, signedIn);
  });

  // Skills / roles / work-ways / values, in every reader's language, come from
  // the translation-cache catalog (PLAN_UGC_TRANSLATION §19).
  $effect(() => {
    ensureVocab($lang);
  });

  // The bottom bar, for the rest of the site.
  //
  // `(reg)` and `(regandnon)` mount it through `foot.svelte`, which also carries
  // the chat panel and the meeting drawer a signed-in member needs — that stays
  // where it is, so vaul/threlte/draggable never reach the landing page's
  // bundle. Every other route is in **no group at all** (`/`, `/about`, `/guid`,
  // `/deals`, `/chat`, …) and until now had no bar whatsoever. This mounts the
  // bar there, for members and guests alike.
  //
  // `page.route.id` keeps the group in the path (`/(reg)/lev`), which is the
  // only reliable way to ask "did a group layout already put a bar on screen?"
  // — matching on pathnames would drift the moment a route moves.
  const GROUPED = /^\/\((?:reg|regandnon)\)/;
  // Auth screens are the exception: they *are* the login/signup buttons, and a
  // bar offering the same two would only sit on top of the form.
  const AUTH_ROUTES =
    /^(?:\/(?:he|en|ar|ru|es|zh))?\/(?:login|signup|confirm-email)(?:\/|$)/;
  // The fair kiosk (/exhibit, docs/inprogress/PLAN_EXHIBITION_MODE.md) is a
  // full-screen installation with its own large controls: no bar, no bot and
  // no floating accessibility button on top of it.
  const KIOSK = /^\/exhibit(?:\/|$)/;
  let kiosk = $derived(KIOSK.test(page.route.id ?? ''));
  // The same story as a public page (/play): no bar and no bot over the
  // game either, but a member of the public keeps the accessibility button.
  const PLAY = /^\/play(?:\/|$)/;
  let story = $derived(kiosk || PLAY.test(page.route.id ?? ''));
  let wantsMenu = $derived($showFoot && !story && !AUTH_ROUTES.test(page.url.pathname));
  // The menu of two sides is one for the whole site, so it stays put between pages; the
  // previous bar is mounted here only where no group layout has put one up already.
  let showMenu = $derived(wantsMenu && !!data?.twoSides);
  let showBar = $derived(wantsMenu && !data?.twoSides && !GROUPED.test(page.route.id ?? ''));

  // A `?theme=` link on a client-side navigation never reaches hooks.server.js,
  // so honour it here too. Only a recognised value acts: navigating away to a
  // plain address leaves the pinned look alone (the cookie is the memory), and
  // a later switch in the appearance menu is not undone — this reads the URL,
  // never the theme store, so it does not re-run when the theme changes.
  $effect(() => {
    const pinned = normalizeTheme(page.url.searchParams.get(THEME_PARAM));
    if (pinned) setTheme(pinned);
  });

  // `<html dir/lang>` follow the locale — the one place the client keeps them
  // in sync. The server stamps both on first paint (hooks.server.js `%dir%`);
  // this covers every later change (LangSwitch, /me/settings, a `data.lang`
  // from the loader) without each caller touching the document itself.
  $effect(() => {
    const code = $locale;
    if (!browser || !code) return;
    const root = document.documentElement;
    const dir = dirOf(code);
    if (root.getAttribute('dir') !== dir) root.setAttribute('dir', dir);
    if (root.getAttribute('lang') !== code) root.setAttribute('lang', code);
  });

  // Ensure locale and lang are synchronized
  $effect(() => {
    if (data?.lang) {
      console.log('Setting locale and lang from data.lang:', data.lang);
      // Sync both stores
      lang.set(data.lang);
      locale.set(data.lang);
      langUs.set(data.lang);
      doesLang.set(true);
    } else if (data && browser) {
      console.log('No data.lang, calling getLang()');
      getLang();
    }
  });

  function getLang() {
    console.log('getLang called with data:', data);
    let la;
    if (!data?.lang) {
      const fromSe = data?.userAgent;
      if ($doesLang == false) {
        if (fromSe?.includes('he')) {
          la = 'he';
        } else if (fromSe?.includes('ar')) {
          la = 'ar';
        } else {
          la = 'en';
        }
      } else {
        la = $langUs;
      }
    } else {
      la = data.lang;
    }
    // if (navigator.languages != undefined)
    //     return navigator.languages[0];
    // return navigator.language;

    // Sync all language stores
    lang.set(la);
    locale.set(la);
    langUs.set(la);
    doesLang.set(true);
    document.cookie = `lang=${la}; path=/; max-age=31536000; samesite=lax`;
  }

  onMount(() => {
    if (data) {
      // getLang() is now called in the effect above, so we just handle navigation
      let x;
      let user;
      if ($lang != 'he' && $lang != 'ar' && x == null && user == 0) {
        console.log('after', $lang);
        goToPath('/en');
      } else if ($lang == 'ar' && x == null && user == 0) {
        console.log('Registration', $lang);
        goToPath('/ar');
      }
    }

    // Connect to Socket.IO only once there is a real session. `id` alone is not
    // one: between signup and email confirmation the id cookie is already set
    // while no JWT exists yet, and the socket authenticates from that JWT — so
    // connecting on `id` meant every just-registered user watched the
    // check-email screen throw "Authentication failed: Invalid or expired JWT".
    if (browser && data?.id && data?.loggedIn) {
      console.log('[Layout] Connecting to Socket.IO for user', data.id);

      // Connect - will read JWT from cookie automatically
      socketClient.connect(data.id);
      // Screens follow what actions change (`rt:changed`); the notifications
      // below are for people — the toast, chat lines and the profile patch
      // (docs/done/PLAN_REALTIME_MIGRATION.md §3.4).
      realtimeBus.start();

      // Listen for notifications
      // The payload carries more than NotificationPayload declares (actionResult, links, initiatorId…).
      const unsubscribe = socketClient.onNotification((/** @type {any} */ notification) => {
        console.log('[Layout] Received notification:', notification);

        // Update chat stores if it's a chat message
        const meta = notification.metadata || {};
        const actionResult =
          notification.actionResult || notification.data?.actionResult || {};
        const actionParams =
          notification.actionParams || notification.data?.actionParams || {};

        // Profile changes (pic / basic info) made on any of the user's
        // devices: patch the shared userStore so every open page reflects it
        // instantly. The /me pages re-run from the realtime `user:<me>` change.
        if (meta.type === 'profile' && notification.data?.attributes) {
          patchUser(notification.data.attributes);
        }

        if (
          (meta.type === 'askMessage' || meta.type === 'meetingMessage') &&
          meta.forumId
        ) {
          const senderName = actionResult.senderName || 'Unknown';

          const isMe = String(actionResult.userId) === String(data.id);

          forumStore.addMessage(meta.forumId, {
            id: actionResult.messageId || Date.now(),
            message: actionParams.content || '',
            username: senderName,
            pic: actionResult.senderPic,
            timestamp: actionResult.createdAt || new Date().toISOString(),
            sentByMe: isMe
          });
        }

        // Get the message in the user's language
        const userLang = $locale || 'he';
        const pick = (s) => (s && (s[userLang] || s.en || s.he)) || '';
        const title = pick(notification.title);
        const body = pick(notification.body);

        // Display notification using toast (only if not from me)
        const isFromMe = notification.initiatorId === String(data.id);

        if (!isFromMe) {
          // A notice about one vote carries every place to answer it (the
          // rikma's vote page, the heart filtered to it) — one button each, so
          // the member picks. The words come labelled from the server.
          const links = Array.isArray(notification.links) ? notification.links : [];
          const button = (l) => ({ label: pick(l.label), onClick: () => goToPath(l.href) });
          const url = notification.metadata?.url;
          toast.info(title, {
            description: body,
            duration: links.length ? 10000 : 5000,
            action: links[0]
              ? button(links[0])
              : url
                ? {
                    label: $t('common.buttons.view'),
                    // A legacy url may be a bare segment ('lev'); from any page
                    // other than / that would resolve relative to it.
                    onClick: () => goToPath(String(url).startsWith('/') ? url : `/${url}`)
                  }
                : undefined,
            cancel: links[1] ? button(links[1]) : undefined
          });
        }
      });

      // Cleanup on unmount
      return () => {
        unsubscribe();
        socketClient.disconnect();
      };
    }
  });
</script>

{#if navigating.to}
  <div class="nav-progress-track">
    <div class="nav-progress-bar"></div>
  </div>
{/if}

<!-- WCAG 2.4.1 (Bypass Blocks): every page here opens with the same header and
     navigation, and without this a keyboard or screen-reader user has to walk
     through all of it again on each page before reaching the content. Visible
     only while focused. -->
<a class="skip-to-content" href="#main-content">{$t('ui.a11y.skip')}</a>

<main id="main-content" tabindex="-1">
  {#if data?.sessionExpired && !kiosk}
    <SessionExpiredBanner />
  {/if}
  <OfflineBanner />
  {@render children?.()}
  <Toaster
    dir={$isRtl ? 'rtl' : 'ltr'}
    toastOptions={{
      style: `direction: ${$isRtl ? 'rtl' : 'ltr'}; text-align: start;`
    }}
    richColors
    closeButton
    position="top-center"
  />
  <SucssesConf success={$confettiStore} />
  {#if showBar}
    <MobileFooter isAuthed={!!data?.loggedIn} />
  {/if}
  {#if !story}
    <Bot {data} />
  {/if}
  {#if !kiosk}
    <ReportHost signedIn={!!data?.loggedIn} contentReports={!!data?.contentReports} />
  {/if}
  {#if data?.loggedIn}
    <TimeEditorDialog />
    <OpeningMessageHost />
  {/if}
</main>

<!-- Beside <main>, not in it: an open sheet of the menu puts the page behind it to rest. -->
{#if showMenu}
  <SiteNav member={!!data?.loggedIn} uid={data?.uid} folded={!!data?.navFolded} />
{/if}

{#if !kiosk}
  <AccessibilityPanel />
{/if}

<style>
  /* Off-screen until focused, then pinned to the top of the viewport. Left
     physical rather than logical so it lands in the same place in all five
     locales, RTL included. */
  .skip-to-content {
    position: fixed;
    top: -100px;
    inset-inline-end: 1rem;
    z-index: 10000;
    padding: 0.6rem 1rem;
    border-radius: 0 0 0.5rem 0.5rem;
    /* app.postcss retired #ff0092 for exactly this reason: white on it is
       3.71:1, under the 4.5:1 that file commits to. --barbi-pink/--gold is
       the pair it guarantees, and it follows the theme — the skip link was
       still hot pink in the professional identity. */
    background: var(--barbi-pink, #b80069);
    color: var(--gold, #ffffff);
    font-weight: 700;
    text-decoration: none;
    transition: top 0.15s ease-in-out;
  }

  .skip-to-content:focus {
    top: 0;
  }

  /* The target takes focus programmatically via the skip link, but it is not
     an interactive control — no focus ring on it. */
  main:focus {
    outline: none;
  }

  .nav-progress-track {
    position: fixed;
    top: 0;
    inset-inline-end: 0;
    inset-inline-start: 0;
    z-index: 9999;
    height: 3px;
    background: transparent;
    overflow: hidden;
    pointer-events: none;
  }

  .nav-progress-bar {
    height: 100%;
    width: 40%;
    background: linear-gradient(90deg, #d946ef, #f59e0b, #a855f7);
    animation: navslide 1s ease-in-out infinite;
  }

  @keyframes navslide {
    0% {
      transform: translateX(-100%);
    }
    100% {
      transform: translateX(350%);
    }
  }
</style>
