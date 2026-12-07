<!--
  "Get it from Microsoft Store" — the link to the Windows app's Store listing.

  Dark on purpose, like every store badge: it reads on the light, dark and
  business themes alike without a per-theme variant.

  Hidden inside our own apps (the Windows WebView, the mobile build): there it
  would only offer to install what the visitor is already in. The server cannot
  tell, so it renders the badge and onMount removes it there.
-->
<script>
  import { onMount } from 'svelte';
  import { t } from '$lib/translations';
  import { isMobileBuild } from '$lib/platform';
  import { MS_STORE_URL, isOurDesktopApp } from '$lib/download/store.js';

  /** @type {{ size?: 'sm' | 'md' }} */
  let { size = 'md' } = $props();

  let inApp = $state(isMobileBuild);

  onMount(() => {
    inApp = isMobileBuild || isOurDesktopApp(navigator.userAgent);
  });
</script>

{#if !inApp}
  <a
    class="msb"
    class:msb-sm={size === 'sm'}
    href={MS_STORE_URL}
    target="_blank"
    rel="noopener"
    data-cta="ms-store"
  >
    <svg class="msb-logo" viewBox="0 0 23 23" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" fill="#f25022" />
      <rect x="12" y="1" width="10" height="10" fill="#7fba00" />
      <rect x="1" y="12" width="10" height="10" fill="#00a4ef" />
      <rect x="12" y="12" width="10" height="10" fill="#ffb900" />
    </svg>
    <span class="msb-text">
      <span class="msb-top">{$t('common.store.badgeTop')}</span>
      <span class="msb-name">Microsoft Store</span>
    </span>
    <span class="sr-only">{$t('common.store.newTab')}</span>
  </a>
{/if}

<style>
  .msb {
    display: inline-flex;
    align-items: center;
    gap: 0.7rem;
    min-height: 3.25rem;
    padding-block: 0.45rem;
    padding-inline: 0.95rem 1.15rem;
    border: 1px solid rgb(255 255 255 / 0.28);
    border-radius: 0.6rem;
    background: #000;
    color: #fff;
    text-decoration: none;
    line-height: 1.15;
    transition:
      transform 0.15s ease,
      box-shadow 0.15s ease;
  }

  .msb:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 18px rgb(0 0 0 / 0.25);
  }

  .msb:focus-visible {
    outline: 3px solid var(--gold, #f5c451);
    outline-offset: 3px;
  }

  .msb-logo {
    flex-shrink: 0;
    width: 1.6rem;
    height: 1.6rem;
  }

  .msb-text {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    text-align: start;
  }

  .msb-top {
    font-size: 0.72rem;
    font-weight: 500;
    opacity: 0.9;
  }

  .msb-name {
    font-size: 1.12rem;
    font-weight: 600;
    letter-spacing: 0.01em;
  }

  .msb-sm {
    gap: 0.55rem;
    min-height: 2.75rem;
    padding-block: 0.35rem;
    padding-inline: 0.75rem 0.95rem;
    border-radius: 0.5rem;
  }

  .msb-sm .msb-logo {
    width: 1.3rem;
    height: 1.3rem;
  }

  .msb-sm .msb-top {
    font-size: 0.66rem;
  }

  .msb-sm .msb-name {
    font-size: 0.95rem;
  }

  @media (prefers-reduced-motion: reduce) {
    .msb {
      transition: none;
    }
    .msb:hover {
      transform: none;
    }
  }
</style>
