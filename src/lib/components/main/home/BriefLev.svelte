<!--
  BriefLev.svelte — what Lev found, as a card of its own: its own voice, on its
  own dark ground, standing out in front of the brief. An example like the rest,
  so the "button" is a span.
-->
<script>
  import { t } from '$lib/translations';

  /** `bead` - on a phone the thread's own bead sits on the card's edge instead. */
  let { bead = true } = $props();
</script>

<div class="bl">
  <span class="bl-label">
    {#if bead}<span class="bl-bead" aria-hidden="true"></span>{/if}{$t('home.mgr.brief.levLabel')}
  </span>
  <p class="bl-text">{$t('home.mgr.brief.levText')}</p>
  <p class="bl-why">{$t('home.mgr.brief.levWhy')}</p>
  <span class="bl-cta" aria-hidden="true">{$t('home.mgr.brief.levCta')}</span>
</div>

<style>
  .bl {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    padding: 18px 20px 20px;
    border-radius: 20px;
    background: var(--hm-night-bg, #1a130a);
    color: var(--hm-night-ink, #fbf6ea);
    border: 1px solid color-mix(in srgb, var(--hm-night-gold, #f0c040) 35%, transparent);
    box-shadow: 0 30px 60px -16px rgb(0 0 0 / 0.55);
  }
  /* by night the page is as dark as this card, so it lifts instead */
  :global(html.dark) .bl {
    background: color-mix(in srgb, var(--hm-night-gold, #f0c040) 11%, var(--hm-night-bg, #1a130a));
    border-color: color-mix(in srgb, var(--hm-night-gold, #f0c040) 55%, transparent);
    box-shadow: 0 30px 60px -16px rgb(0 0 0 / 0.9);
  }
  :global(html.business) .bl {
    border-radius: 8px;
  }
  .bl-label {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    font-weight: 800;
    color: var(--hm-night-gold, #f0c040);
  }
  /* the teal thread as it looks at night: this card is always dark */
  .bl-bead {
    box-sizing: border-box;
    width: 12px;
    height: 12px;
    flex-shrink: 0;
    border-radius: 999px;
    border: 3px solid #3cc4de;
  }
  .bl-text {
    margin: 0;
    font-size: 17px;
    font-weight: 700;
    line-height: 1.4;
  }
  .bl-why {
    margin: 0;
    font-size: 14px;
    color: var(--hm-night-muted, #d9cca8);
  }
  .bl-why::before {
    content: '"';
  }
  .bl-why::after {
    content: '"';
  }
  .bl-cta {
    margin-top: 10px;
    padding: 8px 18px;
    border-radius: var(--hm-pill, 999px);
    background: var(--hm-night-gold, #f0c040);
    color: var(--hm-night-bg, #1a130a);
    font-family: var(--hm-btn-face, inherit);
    font-size: 15px;
    font-weight: 800;
  }
</style>
