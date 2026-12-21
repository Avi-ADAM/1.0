<!--
  BriefClock.svelte — the consent clock: what passes by silence, and when.
  A ring that runs down while ambient motion is on, and rests part-way when not.
-->
<script>
  import { t } from '$lib/translations';
  import { sceneAnimates } from '$lib/stores/motion.js';
</script>

<span class="bk" class:bk-run={$sceneAnimates}>
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <circle cx="12" cy="12" r="9" class="bk-track" />
    <circle cx="12" cy="12" r="9" class="bk-fill" />
  </svg>
  {$t('home.mgr.brief.silence')}
</span>

<style>
  .bk {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 13px 8px 12px;
    border-radius: 14px;
    background: var(--hm-ink);
    color: var(--hm-bg);
    box-shadow: 0 18px 40px -12px rgb(43 33 16 / 0.45);
    font-size: 13.5px;
    font-weight: 700;
    line-height: 1.35;
  }
  :global(html.business) .bk {
    border-radius: 8px;
  }
  svg {
    flex-shrink: 0;
    transform: rotate(-90deg);
  }
  circle {
    fill: none;
    stroke-width: 3;
  }
  .bk-track {
    stroke: color-mix(in srgb, var(--hm-bg) 25%, transparent);
  }
  /* on the ink ground: gold by day, and by night, when the pill turns light,
     the accent, which is what still shows on it */
  .bk-fill {
    stroke: var(--hm-night-gold, #f0c040);
    stroke-linecap: round;
    stroke-dasharray: 56.5;
    stroke-dashoffset: 16;
  }
  :global(html.dark) .bk-fill {
    stroke: #b80068;
  }
  :global(html.business.dark) .bk-fill {
    stroke: #1d4ed8;
  }
  .bk-run .bk-fill {
    animation: bk-run 7s linear infinite;
  }
  @keyframes bk-run {
    from {
      stroke-dashoffset: 56.5;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .bk-run .bk-fill {
      animation: none;
    }
  }
</style>
