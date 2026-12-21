<!--
  HeroIntent.svelte — the homepage's one field, used twice (hero and final CTA).

  "What's going on?" with three explicit chips. Each chip swaps the example
  and the destination; nothing guesses the intent. The sentence is handed to a
  public page that already answers it (src/lib/home/intentPrefill.js):

    need     → /wish/new        (the concierge, no sign-up)
    build    → /vision#try      (the idea sketched as a rikma)
    business → /join/supplier   (a supplier card from a link or a sentence)

  The submit carries data-cta="intent:<chip>", which fpage's capture listener
  counts as home_cta — for the first time we see which side brings people.
-->
<script>
  import { t } from '$lib/translations';
  import { goto } from '$app/navigation';
  import { INTENTS, INTENT_ROUTES, INTENT_MAX, stashPrefill } from '$lib/home/intentPrefill.js';

  /** @type {{ id: string, compact?: boolean }} */
  let { id, compact = false } = $props();

  /** @type {import('$lib/home/intentPrefill.js').Intent} */
  let intent = $state('need');
  let text = $state('');
  /** @type {HTMLInputElement | undefined} */
  let input = $state();

  /** @param {import('$lib/home/intentPrefill.js').Intent} next */
  function choose(next) {
    intent = next;
    input?.focus();
  }

  /** @param {SubmitEvent} e */
  function submit(e) {
    e.preventDefault();
    const route = INTENT_ROUTES[intent];
    stashPrefill(route.key, text);
    goto(route.href);
  }
</script>

<form class="hi" class:hi-compact={compact} onsubmit={submit}>
  <div class="hi-top">
    <label class="hi-label" for="{id}-text">{$t('home.mgr.intent.label')}</label>
    <div class="hi-chips" role="group" aria-label={$t('home.mgr.intent.group')}>
      {#each INTENTS as key (key)}
        <button
          type="button"
          class="hi-chip"
          aria-pressed={intent === key}
          aria-controls="{id}-text"
          onclick={() => choose(key)}
        >
          <span class="hi-chip-dot" aria-hidden="true"></span>
          {$t(`home.mgr.intent.${key}`)}
        </button>
      {/each}
    </div>
  </div>

  <div class="hi-row">
    <!-- dir="auto" reads an empty field as left-to-right and would push the
         Hebrew example to the wrong side, so it waits for the first letter -->
    <input
      bind:this={input}
      id="{id}-text"
      type="text"
      dir={text ? 'auto' : undefined}
      autocomplete="off"
      maxlength={INTENT_MAX}
      bind:value={text}
      placeholder={$t(`home.mgr.intent.${intent}Ph`)}
      aria-describedby="{id}-hint"
    />
    <button type="submit" class="hi-go" data-cta="intent:{intent}">
      {$t(`home.mgr.intent.${intent}Go`)}
      <span class="hi-arrow" aria-hidden="true">→</span>
    </button>
  </div>

  <p class="hi-hint" id="{id}-hint" aria-live="polite">{$t(`home.mgr.intent.${intent}Hint`)}</p>
</form>

<style>
  /* Every colour is an --hm-* token inherited from the homepage root, so the
     field follows the four palettes (personal/business × day/night). */
  .hi {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: 100%;
    max-width: 620px;
    padding: 16px;
    border-radius: calc(var(--hm-radius-lg, 28px) - 4px);
    background: var(--hm-surface, #fff);
    border: 1px solid var(--hm-line, rgb(0 0 0 / 0.12));
    box-shadow: var(--hm-shadow);
    color: var(--hm-ink, #222);
    text-align: start;
  }
  /* The running stitch inside the edge: the thread motif, at rest. */
  .hi::before {
    content: '';
    position: absolute;
    inset: 6px;
    border-radius: calc(var(--hm-radius-lg, 28px) - 9px);
    border: 1.5px dashed color-mix(in srgb, var(--hm-accent, #b80069) 34%, transparent);
    pointer-events: none;
    transition: border-color 0.25s;
  }
  .hi:focus-within::before {
    border-color: var(--hm-accent, #b80069);
  }
  .hi-top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
  }
  .hi-label {
    font-family: var(--hm-display);
    font-weight: var(--hm-display-weight, 900);
    font-size: 20px;
    line-height: 1.2;
  }
  .hi-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .hi-chip {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 40px;
    padding: 0 13px;
    border-radius: var(--hm-pill, 999px);
    border: 1.5px solid var(--hm-line);
    background: transparent;
    color: var(--hm-ink2, #444);
    font: inherit;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    transition:
      background-color 0.2s,
      border-color 0.2s,
      color 0.2s;
  }
  .hi-chip:hover {
    border-color: var(--hm-accent);
  }
  .hi-chip-dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    border: 1.5px solid currentColor;
    transition:
      background-color 0.2s,
      transform 0.2s;
  }
  .hi-chip[aria-pressed='true'] {
    background: var(--hm-ink);
    border-color: var(--hm-ink);
    color: var(--hm-bg);
  }
  .hi-chip[aria-pressed='true'] .hi-chip-dot {
    background: var(--hm-night-gold, #f0c040);
    border-color: var(--hm-night-gold, #f0c040);
    transform: scale(1.15);
  }
  .hi-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .hi-row input {
    flex: 1 1 260px;
    min-width: 0;
    min-height: 56px;
    padding: 0 18px;
    border-radius: var(--hm-pill, 999px);
    border: 1.5px solid var(--hm-line);
    background: var(--hm-bg);
    color: var(--hm-ink);
    font: inherit;
    font-size: 17px;
  }
  .hi-row input::placeholder {
    color: var(--hm-muted);
    opacity: 0.9;
  }
  .hi-row input:focus {
    outline: none;
    border-color: var(--hm-accent);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--hm-accent) 18%, transparent);
  }
  .hi-go {
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 56px;
    padding: 0 24px;
    border: 0;
    border-radius: var(--hm-pill, 999px);
    background: var(--hm-cta-bg);
    color: var(--hm-cta-ink);
    font: inherit;
    font-family: var(--hm-btn-face, inherit);
    font-weight: 800;
    font-size: 17px;
    cursor: pointer;
    box-shadow: 0 10px 24px color-mix(in srgb, var(--hm-cta-bg) 32%, transparent);
    transition: transform 0.2s;
  }
  .hi-go:hover {
    transform: translateY(-1px);
  }
  .hi-go:focus-visible,
  .hi-chip:focus-visible {
    outline: 2px solid var(--hm-accent);
    outline-offset: 3px;
  }
  /* The arrow points forward in the reading direction. */
  :global([dir='rtl']) .hi-arrow {
    display: inline-block;
    transform: scaleX(-1);
  }
  .hi-hint {
    margin: 0;
    padding-inline: 4px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--hm-muted);
  }
  .hi-compact .hi-label {
    font-size: 18px;
  }
  @media (max-width: 520px) {
    .hi {
      padding: 14px;
    }
    /* the three short chips share one line on a phone */
    .hi-chip {
      padding: 0 10px;
      font-size: 13px;
    }
    .hi-chip-dot {
      display: none;
    }
    .hi-row input {
      padding: 0 14px;
      font-size: 16px;
    }
    .hi-go {
      flex: 1 1 100%;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .hi-go,
    .hi-chip,
    .hi-chip-dot {
      transition: none;
    }
  }
</style>
