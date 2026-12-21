<!--
  BriefMoments.svelte — one notification at a time, arriving above the brief.

  Each line is a real thing the system does (approve, the silence clock, a
  split, a match, a counter version). They turn only while ambient motion is
  allowed; otherwise the first one simply stands. The box keeps the height of
  two lines, so a longer sentence never moves what is under it.
-->
<script>
  import { fly } from 'svelte/transition';
  import { cubicIn, cubicOut } from 'svelte/easing';
  import { t } from '$lib/translations';
  import { ambientAnimates } from '$lib/stores/motion.js';

  let moments = $derived([
    $t('home.mgr.hero.moment1'),
    $t('home.mgr.hero.moment2'),
    $t('home.mgr.hero.moment3'),
    $t('home.mgr.hero.moment4'),
    $t('home.mgr.hero.moment5')
  ]);
  let current = $state(0);
  $effect(() => {
    if (!$ambientAnimates) return;
    const id = setInterval(() => {
      current = (current + 1) % 5;
    }, 3800);
    return () => clearInterval(id);
  });
</script>

<div class="bm" aria-live="off">
  <span class="bm-mark" aria-hidden="true">
    <svg viewBox="0 0 26 24" width="18" height="17">
      <path
        d="M13 22C6 17 2 13 2 8a5.5 5.5 0 0 1 11-1.5A5.5 5.5 0 0 1 24 8c0 5-4 9-11 14z"
        fill="currentColor"
      />
    </svg>
  </span>
  <span class="bm-text">
    {#key current}
      <span
        in:fly={{ y: 24, duration: 420, delay: 200, easing: cubicOut }}
        out:fly={{ y: -24, duration: 240, easing: cubicIn }}>{moments[current]}</span
      >
    {/key}
  </span>
</div>

<style>
  .bm {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    box-sizing: border-box;
    padding: 10px 14px;
    border-radius: 18px;
    background: var(--hm-surface);
    border: 1px solid var(--hm-line);
    box-shadow: 0 18px 40px -18px rgb(43 33 16 / 0.4);
    color: var(--hm-ink);
  }
  /* the ones waiting behind it */
  .bm::after {
    content: '';
    position: absolute;
    inset: auto 16px -8px;
    height: 7px;
    border-radius: 0 0 14px 14px;
    background: var(--hm-surface);
    border: 1px solid var(--hm-line);
    border-top: 0;
    opacity: 0.75;
  }
  .bm-mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    border-radius: 11px;
    background: var(--hm-accent-soft);
    color: var(--hm-accent);
  }
  .bm-text {
    display: grid;
    flex: 1;
    align-items: center;
    min-width: 0;
    min-height: 2.7em;
    overflow: hidden;
    font-size: 14.5px;
    font-weight: 600;
    line-height: 1.35;
    text-wrap: balance;
  }
  .bm-text > span {
    grid-area: 1 / 1;
  }
  :global(html.dark) .bm {
    box-shadow: 0 18px 40px -18px rgb(0 0 0 / 0.8);
  }
  :global(html.business) .bm {
    border-radius: 8px;
  }
  :global(html.business) .bm-mark {
    border-radius: 6px;
  }
</style>
