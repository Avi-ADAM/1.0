<!--
  The frame of an open sheet: "what to start" or "all pages". The menu stays on the screen
  under it, and the button that opened the sheet closes it; so do a tap outside, Escape and
  the phone's back button.
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { page } from '$app/state';
  import { t } from '$lib/translations';
  import { nav, type Sheet } from '$lib/nav/state.svelte';
  import NavIcon from './NavIcon.svelte';

  interface Props {
    kind: Sheet;
    label: string;
    /** A wide screen with the column: the sheet stands beside it. */
    beside?: boolean;
    children: Snippet;
  }
  let { kind, label, beside = false, children }: Props = $props();

  let box = $state<HTMLElement>();

  // The page behind rests: nothing there can be tapped, focused or read aloud while this is open.
  onMount(() => {
    const at = page.url.href;
    const menu = box!.closest('.site-nav')!;
    const rest = [...(menu.parentElement?.children ?? [])].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el !== menu && !el.inert
    );
    for (const el of rest) el.inert = true;
    box!.focus({ preventScroll: true });
    return () => {
      for (const el of rest) el.inert = false;
      if (page.url.href === at && nav.opener?.isConnected) nav.opener.focus({ preventScroll: true });
      nav.opener = null;
    };
  });
</script>

<!-- The veil is for a pointer alone: Escape, and the button inside, do the same. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="veil" onclick={() => nav.close()} onwheel={(e) => e.preventDefault()}></div>
<div class="sheet {kind}" class:beside role="dialog" aria-modal="true" aria-label={label} tabindex="-1" bind:this={box} data-how={kind}>
  <div class="inside">
    <header>
      <h2><span class="sprig"></span>{label}<span class="sprig turned"></span></h2>
      <button type="button" aria-label={$t('nav.ui.close')} onclick={() => nav.close()}><NavIcon name="close" size={22} /></button>
    </header>
    {@render children()}
  </div>
</div>

<style>
  .veil {
    position: fixed;
    inset: 0;
    z-index: 1000;
    background: var(--nv-veil);
    touch-action: none;
    animation: veil 0.2s ease both;
  }
  .sheet {
    position: fixed;
    z-index: 1000;
    inset-inline: 10px;
    bottom: calc(var(--dock-h) - 7px);
    margin-inline: auto;
    max-width: 30rem;
    max-height: calc(100dvh - var(--dock-h) - 8px);
    padding: 1.5px;
    display: flex;
    border-radius: 26px;
    background: var(--metal);
    box-shadow: 0 18px 50px rgba(0, 0, 0, 0.6);
    outline: none;
    animation: sheet 0.24s cubic-bezier(0.2, 0.8, 0.3, 1) both;
  }
  .inside {
    flex: 1;
    min-width: 0;
    padding: 16px 16px 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    border-radius: 24.5px;
    background: var(--nv-sheet);
    color: var(--nv-sheet-ink);
    font-size: 17px;
    line-height: 1.4;
  }
  .inside::-webkit-scrollbar {
    display: none;
  }
  header {
    position: relative;
    flex: none;
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  h2 {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 12px;
    font-family: var(--nv-title);
    font-size: 31px;
    font-weight: 700;
    line-height: 1.1;
    color: var(--nv-sheet-ink);
  }
  header button {
    position: absolute;
    inset-inline-end: -8px;
    top: 0;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: none;
    color: var(--nv-mute);
    cursor: pointer;
  }
  .sprig {
    display: none;
  }
  :global(html:not(.business)) .sprig {
    display: block;
    flex: none;
    width: 72px;
    height: 18px;
    background: url('./art/sprig.webp?no-inline') center / contain no-repeat;
  }
  :global(html:not(.business)) .turned {
    transform: scaleX(-1);
  }

  :global(html.business) .sheet {
    inset-inline: 0;
    padding: 0;
    border-radius: 24px 24px 0 0;
    background: none;
    bottom: calc(var(--dock-h) - 22px);
    max-height: calc(100dvh - var(--dock-h) + 14px);
  }
  :global(html.business) .inside {
    padding: 10px 16px 36px;
    gap: 12px;
    border-radius: 24px 24px 0 0;
  }
  :global(html.business) header {
    justify-content: space-between;
  }
  :global(html.business) h2 {
    font-size: 22px;
    font-weight: 800;
  }
  :global(html.business) header button {
    color: var(--nv-hot);
  }

  @media (max-width: 400px) {
    :global(html:not(.business)) .sprig {
      width: 52px;
    }
  }
  @media (min-width: 1280px) {
    .sheet.beside {
      inset-inline: calc(var(--nav-w) + 14px) auto;
      top: 14px;
      bottom: auto;
      width: 30rem;
      max-height: calc(100dvh - 28px);
    }
    :global(html.business) .sheet.beside .inside {
      padding-bottom: 20px;
      border-radius: 18px;
    }
  }

  @keyframes veil {
    from {
      opacity: 0;
    }
  }
  @keyframes sheet {
    from {
      opacity: 0;
      transform: translateY(18px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .veil,
    .sheet {
      animation: none;
    }
  }
</style>
