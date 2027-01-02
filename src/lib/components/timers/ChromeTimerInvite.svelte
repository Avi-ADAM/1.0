<!--
  An invitation to install the 1lev1 Timer Chrome extension
  (extensions/chrome-timer, published on the Chrome Web Store).

  One component, five looks, so every place on the site says the same thing:
  - `card`     — the full pitch with the three points (the /download page);
  - `badge`    — a dark store badge, like StoreBadge (the homepage footer);
  - `banner`   — one line across a page (the timers pages);
  - `floating` — the banner as a small card pinned to the corner, for the
                 personal timers page, whose dial fills the whole screen;
  - `hint`     — one quiet line under a mission's own timer controls.

  `card` and `badge` render on the server and stay put, except inside our own
  apps (the Windows WebView, the mobile build), where onMount removes them like
  StoreBadge does. The three nudges (`banner`, `floating`, `hint`) appear only
  after mount, and only where the extension can be installed — a Chromium
  browser on a computer — and only until the member closes them ("I already
  have it" or ✕), which is remembered in localStorage. The extension itself
  cannot be detected from the page (it has no content script), hence the
  close button.

  Every link carries its placement as `utm_source`, which the Chrome Web Store
  dashboard reports, and `data-cta="chrome-timer"` for the home click events.
-->
<script>
  import { onMount } from 'svelte';
  import { t } from '$lib/translations';
  import { isMobileBuild } from '$lib/platform';
  import { isOurDesktopApp } from '$lib/download/store.js';
  import {
    chromeExtensionUrl,
    canInstallChromeExtension,
    CHROME_INVITE_DISMISSED_KEY
  } from '$lib/timers/chromeExtension.js';

  /**
   * @typedef {Object} Props
   * @property {'card' | 'badge' | 'banner' | 'floating' | 'hint'} [variant]
   * @property {string} [source] placement name for the store's utm_source
   */

  /** @type {Props} */
  let { variant = 'banner', source = '' } = $props();

  const ICON = '/brand/chrome-timer-128.png';
  const nudge = $derived(variant === 'banner' || variant === 'floating' || variant === 'hint');
  const href = $derived(chromeExtensionUrl(source || variant));

  let inApp = $state(isMobileBuild);
  // The nudges start hidden, so the server render and a phone never flash them.
  let canShowNudge = $state(false);

  onMount(() => {
    const nav = /** @type {Navigator & { userAgentData?: { brands?: { brand: string }[], mobile?: boolean } }} */ (
      navigator
    );
    inApp = isMobileBuild || isOurDesktopApp(nav.userAgent);
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(CHROME_INVITE_DISMISSED_KEY) === '1';
    } catch {
      // storage blocked: show it, the ✕ still hides it for this visit
    }
    canShowNudge = !inApp && !dismissed && canInstallChromeExtension(nav.userAgent, nav.userAgentData);
  });

  function dismiss() {
    canShowNudge = false;
    try {
      localStorage.setItem(CHROME_INVITE_DISMISSED_KEY, '1');
    } catch {
      // nothing to remember it in; hidden for this visit only
    }
  }

  const visible = $derived(nudge ? canShowNudge : !inApp);
</script>

{#if visible}
  {#if variant === 'card'}
    <div class="cti-card">
      <img class="cti-icon" src={ICON} alt={$t('chromeTimer.iconAlt')} width="72" height="72" loading="lazy" />
      <div class="cti-card-body">
        <h3 class="cti-title">{$t('chromeTimer.title')}</h3>
        <p class="cti-lede">{$t('chromeTimer.lede')}</p>
        <ul class="cti-points">
          <li>{$t('chromeTimer.p1')}</li>
          <li>{$t('chromeTimer.p2')}</li>
          <li>{$t('chromeTimer.p3')}</li>
        </ul>
        <div class="cti-card-cta">
          <a class="cti-btn" {href} target="_blank" rel="noopener" data-cta="chrome-timer">
            <img src={ICON} alt="" width="22" height="22" />
            {$t('chromeTimer.cta')}
            <span class="sr-only">{$t('chromeTimer.newTab')}</span>
          </a>
          <span class="cti-meta">{$t('chromeTimer.free')}</span>
        </div>
      </div>
    </div>
  {:else if variant === 'badge'}
    <a class="cti-badge" {href} target="_blank" rel="noopener" data-cta="chrome-timer">
      <img class="cti-badge-icon" src={ICON} alt="" width="26" height="26" loading="lazy" />
      <span class="cti-badge-text">
        <span class="cti-badge-top">{$t('chromeTimer.badgeTop')}</span>
        <span class="cti-badge-name">Chrome Web Store</span>
      </span>
      <span class="sr-only">{$t('chromeTimer.name')} {$t('chromeTimer.newTab')}</span>
    </a>
  {:else if variant === 'hint'}
    <p class="cti-hint">
      <img src={ICON} alt="" width="20" height="20" loading="lazy" />
      <span>
        {$t('chromeTimer.missionHint')}
        <a {href} target="_blank" rel="noopener" data-cta="chrome-timer">
          {$t('chromeTimer.bannerCta')}<span class="sr-only"> {$t('chromeTimer.newTab')}</span>
        </a>
      </span>
      <button type="button" class="cti-x" onclick={dismiss} aria-label={$t('chromeTimer.dismiss')} title={$t('chromeTimer.dismiss')}>
        ✕
      </button>
    </p>
  {:else}
    <aside class="cti-banner" class:cti-floating={variant === 'floating'} aria-label={$t('chromeTimer.name')}>
      <img class="cti-banner-icon" src={ICON} alt={$t('chromeTimer.iconAlt')} width="44" height="44" />
      <div class="cti-banner-body">
        <strong>{$t('chromeTimer.name')}</strong>
        <span>{$t('chromeTimer.bannerText')}</span>
      </div>
      <div class="cti-banner-actions">
        <a class="cti-btn cti-btn-sm" {href} target="_blank" rel="noopener" data-cta="chrome-timer">
          {$t('chromeTimer.bannerCta')}<span class="sr-only"> {$t('chromeTimer.newTab')}</span>
        </a>
        <button type="button" class="cti-link" onclick={dismiss}>{$t('chromeTimer.haveIt')}</button>
      </div>
      <button type="button" class="cti-x" onclick={dismiss} aria-label={$t('chromeTimer.dismiss')} title={$t('chromeTimer.dismiss')}>
        ✕
      </button>
    </aside>
  {/if}
{/if}

<style>
  .cti-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    padding: 0.75rem 1.6rem;
    border-radius: 9999px;
    background: var(--barbi-pink, #ff0092);
    color: #fff;
    font-weight: 700;
    text-decoration: none;
    white-space: nowrap;
    transition:
      transform 0.15s ease,
      box-shadow 0.15s ease;
  }

  .cti-btn img {
    border-radius: 9999px;
    background: #fff;
  }

  .cti-btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 18px rgb(0 0 0 / 0.18);
  }

  .cti-btn:focus-visible,
  .cti-badge:focus-visible,
  .cti-link:focus-visible,
  .cti-x:focus-visible,
  .cti-hint a:focus-visible {
    outline: 3px solid var(--gold, #f5c451);
    outline-offset: 3px;
  }

  .cti-btn-sm {
    padding: 0.5rem 1.1rem;
    font-size: 0.92rem;
  }

  /* card — the /download page */
  .cti-card {
    display: flex;
    gap: 1.25rem;
    align-items: flex-start;
    padding: 1.5rem;
    border: 2px solid var(--gold, #d4a72c);
    border-radius: var(--radius-theme, 0.9rem);
    background: linear-gradient(135deg, rgb(245 196 81 / 0.14), rgb(255 0 146 / 0.06));
    text-align: start;
  }

  .cti-icon {
    flex-shrink: 0;
    border-radius: 9999px;
    box-shadow: 0 4px 14px rgb(0 0 0 / 0.18);
  }

  .cti-card-body {
    flex: 1;
    min-width: 0;
  }

  .cti-title {
    margin: 0 0 0.4rem;
    font-size: 1.3rem;
    font-weight: 800;
    color: var(--gold, #b8860b);
  }

  .cti-lede {
    margin: 0 0 0.75rem;
  }

  .cti-points {
    margin: 0 0 1.1rem;
    padding-inline-start: 1.25rem;
    list-style: disc;
    font-size: 0.95rem;
  }

  .cti-points li {
    margin-bottom: 0.3rem;
  }

  .cti-card-cta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1rem;
  }

  .cti-meta {
    font-size: 0.88rem;
    color: var(--tm, #94a3b8);
  }

  @media (max-width: 34rem) {
    .cti-card {
      flex-direction: column;
      align-items: center;
      text-align: center;
    }
    .cti-points {
      text-align: start;
    }
    .cti-card-cta {
      justify-content: center;
    }
  }

  /* badge — the homepage footer, beside the Microsoft Store badge */
  .cti-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    min-height: 2.75rem;
    padding-block: 0.35rem;
    padding-inline: 0.65rem 0.95rem;
    border: 1px solid rgb(255 255 255 / 0.28);
    border-radius: 0.5rem;
    background: #000;
    color: #fff;
    text-decoration: none;
    line-height: 1.15;
  }

  .cti-badge-icon {
    flex-shrink: 0;
    border-radius: 9999px;
  }

  .cti-badge-text {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    text-align: start;
  }

  .cti-badge-top {
    font-size: 0.66rem;
    font-weight: 500;
    opacity: 0.9;
  }

  .cti-badge-name {
    font-size: 0.95rem;
    font-weight: 600;
  }

  /* banner / floating — the timers pages */
  .cti-banner {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1rem;
    margin-block: 0 1rem;
    padding-block: 0.85rem;
    padding-inline: 1rem 2.5rem;
    border: 1px solid var(--gold, #d4a72c);
    border-radius: var(--radius-theme, 0.75rem);
    background: linear-gradient(135deg, rgb(245 196 81 / 0.16), rgb(255 0 146 / 0.07));
  }

  .cti-banner-icon {
    flex-shrink: 0;
    border-radius: 9999px;
  }

  .cti-banner-body {
    display: flex;
    flex: 1 1 14rem;
    flex-direction: column;
    gap: 0.1rem;
    line-height: 1.4;
  }

  .cti-banner-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.9rem;
  }

  .cti-link {
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font-size: 0.88rem;
    text-decoration: underline;
    cursor: pointer;
    opacity: 0.8;
  }

  .cti-x {
    position: absolute;
    inset-block-start: 0.4rem;
    inset-inline-end: 0.5rem;
    width: 1.75rem;
    height: 1.75rem;
    border: 0;
    border-radius: 9999px;
    background: transparent;
    color: inherit;
    font-size: 0.9rem;
    line-height: 1;
    cursor: pointer;
    opacity: 0.65;
  }

  .cti-x:hover {
    opacity: 1;
    background: rgb(148 163 184 / 0.2);
  }

  /* The personal timers page is a full-screen dial on a dark gradient: the
     banner becomes a light card pinned to the bottom corner, above the dial. */
  .cti-floating {
    position: fixed;
    z-index: 40;
    /* above the accessibility button, which keeps that corner */
    inset-block-end: calc(var(--rail-bottom) + var(--rail-step));
    inset-inline-start: calc(1rem + var(--nav-w));
    max-width: min(24rem, calc(100vw - 2rem));
    margin: 0;
    background: #fffdf6;
    color: #1f2937;
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.35);
  }

  /* hint — under a mission's timer controls */
  .cti-hint {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    margin: 0.75rem 0 0;
    padding-inline-end: 2rem;
    font-size: 0.88rem;
    line-height: 1.5;
    opacity: 0.9;
  }

  .cti-hint img {
    flex-shrink: 0;
    margin-block-start: 0.1rem;
    border-radius: 9999px;
  }

  .cti-hint a {
    font-weight: 700;
    color: var(--gold, #b8860b);
  }

  .cti-hint .cti-x {
    inset-block-start: -0.2rem;
    inset-inline-end: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .cti-btn {
      transition: none;
    }
    .cti-btn:hover {
      transform: none;
    }
  }
</style>
