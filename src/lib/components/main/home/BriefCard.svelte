<!--
  BriefCard.svelte — the hero's promise, drawn as the screen it promises.

  Shira's morning brief, the way /hub greets a member: what waits for her, what
  silence will approve and when, her share in a rikma, and what Lev found. It
  is an *example* and says so (the badge), and every word is HTML read through
  $t(), so the server-rendered page carries it for crawlers and screen readers.

  The depth is real CSS 3D, not a picture: a stack of earlier agreements behind
  the card, and three notes floating at their own distance in front of it — the
  silence clock, the signatures, Lev's find. The rig turns toward the pointer
  and drifts on its own while ambient motion is on; under reduced motion, a
  calm or hidden scene, or the business theme's settled mode, it rests at one
  still angle. Nothing in it is a control: the "button" is a span, the same
  rule as the homepage's vote card.
-->
<script>
  import { onMount } from 'svelte';
  import { t, isRtl } from '$lib/translations';
  import { sceneAnimates } from '$lib/stores/motion.js';
  import { PALETTE } from '$lib/components/main/splitSeed.js';

  /** @type {HTMLElement | undefined} */
  let root = $state();

  /* -1..1 each: where the pointer is relative to the card's centre. */
  let px = $state(0);
  let py = $state(0);
  let onScreen = $state(true);
  let reduced = $state(false);
  let mounted = $state(false);

  /* The resting angle faces the copy: the stage sits at the reading end. */
  let side = $derived($isRtl ? 1 : -1);
  let live = $derived(mounted && $sceneAnimates && !reduced && onScreen);

  let rx = $derived(7 - py * 7);
  let ry = $derived(side * 11 + px * 12);
  /* the sheen follows the pointer across the card's face */
  let gx = $derived(50 + px * 40);
  let gy = $derived(30 + py * 40);

  /* The share ring: 18% of a circle of r=15. */
  const RING_R = 15;
  const RING_C = 2 * Math.PI * RING_R;

  onMount(() => {
    mounted = true;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduced = mq.matches;
    const onMq = () => (reduced = mq.matches);
    mq.addEventListener('change', onMq);

    /** @type {IntersectionObserver | undefined} */
    let io;
    if (root) {
      io = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting));
      io.observe(root);
    }
    return () => {
      mq.removeEventListener('change', onMq);
      io?.disconnect();
    };
  });

  /* One loop while live: ease toward the pointer, or drift when it is idle.
     It stops the moment the card leaves the screen or motion is turned down. */
  let target = { x: 0, y: 0 };
  let lastPointer = 0;
  $effect(() => {
    if (!live) {
      px = 0;
      py = 0;
      return;
    }
    let raf = 0;
    const tick = (/** @type {number} */ now) => {
      const idle = now - lastPointer > 2200;
      const tx = idle ? Math.sin(now / 2600) * 0.45 : target.x;
      const ty = idle ? Math.cos(now / 3400) * 0.3 : target.y;
      px += (tx - px) * 0.07;
      py += (ty - py) * 0.07;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });

  /** @param {PointerEvent} e */
  function onPointer(e) {
    if (!live || !root || e.pointerType === 'touch') return;
    const r = root.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    target = {
      x: Math.max(-1, Math.min(1, (e.clientX - cx) / (r.width * 0.9))),
      y: Math.max(-1, Math.min(1, (e.clientY - cy) / (r.height * 0.9)))
    };
    lastPointer = performance.now();
  }
</script>

<svelte:window onpointermove={onPointer} />

<figure
  class="bc"
  class:bc-live={live}
  bind:this={root}
  aria-label={$t('home.mgr.brief.aria')}
  style:--rx="{rx}deg"
  style:--ry="{ry}deg"
  style:--gx="{gx}%"
  style:--gy="{gy}%"
>
  <div class="bc-rig">
    <!-- earlier agreements, stacked behind -->
    <span class="bc-sheet bc-sheet-2" aria-hidden="true"></span>
    <span class="bc-sheet bc-sheet-1" aria-hidden="true"></span>

    <div class="bc-card">
      <span class="bc-glare" aria-hidden="true"></span>
      <div class="bc-head">
        <span class="bc-mark" aria-hidden="true">
          <svg viewBox="0 0 26 24" width="20" height="18">
            <path
              d="M13 22C6 17 2 13 2 8a5.5 5.5 0 0 1 11-1.5A5.5 5.5 0 0 1 24 8c0 5-4 9-11 14z"
              fill="currentColor"
            />
          </svg>
        </span>
        <div class="bc-hello">
          <p class="bc-greet">{$t('home.mgr.brief.greeting')}</p>
          <p class="bc-sum"><span class="bc-pulse" aria-hidden="true"></span>{$t('home.mgr.brief.summary')}</p>
        </div>
        <span class="bc-sample">{$t('home.mgr.hero.sample')}</span>
      </div>

      <ul class="bc-rows">
        <li>
          <span class="bc-ring" aria-hidden="true">
            <svg viewBox="0 0 40 40" width="40" height="40">
              <circle cx="20" cy="20" r={RING_R} class="bc-ring-track" />
              <circle
                cx="20"
                cy="20"
                r={RING_R}
                class="bc-ring-fill"
                style:stroke-dasharray="{RING_C * 0.18} {RING_C}"
              />
            </svg>
          </span>
          <span class="bc-row-text">
            <b>{$t('home.mgr.brief.r1Name')}</b>
            <small>{$t('home.mgr.brief.r1Meta')}</small>
          </span>
          <span class="bc-num" dir="ltr">{$t('home.mgr.brief.r1Share')}</span>
        </li>
        <li class="bc-row-wait">
          <span class="bc-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" />
            </svg>
          </span>
          <span class="bc-row-text">
            <b>{$t('home.mgr.brief.r2Name')}</b>
            <small>{$t('home.mgr.brief.r2Meta')}</small>
          </span>
          <span class="bc-dot-wait" aria-hidden="true"></span>
        </li>
        <li>
          <span class="bc-faces" aria-hidden="true">
            <span style:background={PALETTE[1]}></span>
            <span style:background={PALETTE[2]}></span>
            <span style:background={PALETTE[3]}></span>
          </span>
          <span class="bc-row-text">
            <b>{$t('home.mgr.brief.r3Name')}</b>
            <small>{$t('home.mgr.brief.r3Meta')}</small>
          </span>
        </li>
      </ul>
    </div>

    <!-- floating at their own depth, in front of the card -->
    <div class="bc-float bc-clock">
      <span class="bc-timer" class:bc-timer-run={live} aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22">
          <circle cx="12" cy="12" r="9" class="bc-timer-track" />
          <circle cx="12" cy="12" r="9" class="bc-timer-fill" />
        </svg>
      </span>
      {$t('home.mgr.brief.silence')}
    </div>

    <div class="bc-float bc-signed">
      <span class="bc-faces bc-faces-sm" aria-hidden="true">
        <span style:background={PALETTE[0]}></span>
        <span style:background={PALETTE[1]}></span>
        <span style:background={PALETTE[2]}></span>
        <span class="bc-face-wait"></span>
      </span>
      {$t('home.mgr.brief.signed')}
    </div>

    <div class="bc-float bc-lev">
      <span class="bc-lev-label">
        <svg class="bc-lev-spark" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"
          ><path d="M8 0c.6 4.2 3.8 7.4 8 8-4.2.6-7.4 3.8-8 8-.6-4.2-3.8-7.4-8-8 4.2-.6 7.4-3.8 8-8Z" fill="currentColor"
          /></svg
        >{$t('home.mgr.brief.levLabel')}
      </span>
      <p class="bc-lev-text">{$t('home.mgr.brief.levText')}</p>
      <p class="bc-lev-why">{$t('home.mgr.brief.levWhy')}</p>
      <span class="bc-lev-cta" aria-hidden="true">{$t('home.mgr.brief.levCta')}</span>
    </div>
  </div>
</figure>

<style>
  .bc {
    position: relative;
    width: min(100%, 430px);
    margin: 0;
    perspective: 1300px;
    perspective-origin: 50% 40%;
    color: var(--hm-ink);
    font-family: inherit;
  }
  .bc-rig {
    position: relative;
    transform-style: preserve-3d;
    transform: rotateX(var(--rx, 7deg)) rotateY(var(--ry, -11deg));
    transition: transform 0.9s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  /* while live the loop already eases; a CSS transition on top would lag it */
  .bc-live .bc-rig {
    transition: none;
  }

  /* --- the stack of earlier agreements -------------------------------- */
  .bc-sheet {
    position: absolute;
    inset: 0;
    border-radius: var(--hm-radius-lg, 28px);
    background: var(--hm-surface);
    border: 1px solid var(--hm-line);
  }
  .bc-sheet-1 {
    transform: translateZ(-34px) translate(5%, 4%) rotate(3deg);
    opacity: 0.85;
  }
  .bc-sheet-2 {
    transform: translateZ(-70px) translate(9%, 8%) rotate(6deg);
    opacity: 0.6;
    background: var(--hm-gold);
  }

  /* --- the card itself ------------------------------------------------- */
  .bc-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 22px 22px 26px;
    border-radius: var(--hm-radius-lg, 28px);
    background: var(--hm-surface);
    border: 1px solid var(--hm-line);
    box-shadow:
      0 2px 0 color-mix(in srgb, var(--hm-ink) 4%, transparent),
      0 40px 80px -20px rgb(43 33 16 / 0.35);
    overflow: hidden;
  }
  :global(html.dark) .bc-card {
    box-shadow: 0 40px 90px -20px rgb(0 0 0 / 0.7);
  }
  .bc-glare {
    position: absolute;
    inset: 0;
    background: radial-gradient(
      circle at var(--gx, 50%) var(--gy, 30%),
      rgb(255 255 255 / 0.45) 0%,
      transparent 55%
    );
    mix-blend-mode: soft-light;
    pointer-events: none;
  }
  .bc-head {
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }
  .bc-mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    border-radius: 14px;
    background: var(--hm-accent-soft);
    color: var(--hm-accent);
  }
  .bc-hello {
    flex: 1;
    min-width: 0;
  }
  .bc-greet {
    margin: 0;
    font-family: var(--hm-display);
    font-weight: var(--hm-display-weight, 900);
    font-size: 22px;
    line-height: 1.15;
  }
  .bc-sum {
    display: flex;
    align-items: center;
    gap: 7px;
    margin: 4px 0 0;
    font-size: 13.5px;
    line-height: 1.4;
    color: var(--hm-muted);
  }
  .bc-pulse {
    width: 7px;
    height: 7px;
    flex-shrink: 0;
    border-radius: 999px;
    background: var(--hm-accent);
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--hm-accent) 50%, transparent);
  }
  .bc-live .bc-pulse {
    animation: bc-pulse 2.4s ease-out infinite;
  }
  @keyframes bc-pulse {
    0% {
      box-shadow: 0 0 0 0 color-mix(in srgb, var(--hm-accent) 50%, transparent);
    }
    80%,
    100% {
      box-shadow: 0 0 0 9px transparent;
    }
  }
  .bc-sample {
    flex-shrink: 0;
    padding: 3px 10px;
    border-radius: var(--hm-pill, 999px);
    border: 1px dashed var(--hm-muted);
    color: var(--hm-muted);
    font-size: 12px;
    font-weight: 700;
  }

  .bc-rows {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .bc-rows li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 0;
    border-top: 1px solid var(--hm-line);
  }
  .bc-row-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .bc-row-text b {
    font-size: 15.5px;
    font-weight: 800;
    line-height: 1.3;
  }
  .bc-row-text small {
    font-size: 13px;
    line-height: 1.35;
    color: var(--hm-muted);
  }
  .bc-num {
    font-family: var(--hm-display);
    font-weight: 700;
    font-size: 22px;
    color: var(--hm-accent);
    font-variant-numeric: tabular-nums;
  }
  .bc-ring {
    flex-shrink: 0;
    display: inline-flex;
  }
  .bc-ring svg {
    transform: rotate(-90deg);
  }
  .bc-ring-track {
    fill: none;
    stroke: var(--hm-track);
    stroke-width: 6;
  }
  .bc-ring-fill {
    fill: none;
    stroke: var(--hm-accent);
    stroke-width: 6;
    stroke-linecap: round;
  }
  .bc-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    border-radius: 12px;
    background: var(--hm-gold);
    color: var(--hm-gold-ink);
  }
  .bc-dot-wait {
    width: 10px;
    height: 10px;
    flex-shrink: 0;
    border-radius: 999px;
    background: var(--hm-night-gold, #f0c040);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--hm-night-gold, #f0c040) 25%, transparent);
  }
  .bc-faces {
    display: flex;
    flex-shrink: 0;
    width: 40px;
  }
  .bc-faces span {
    width: 22px;
    height: 22px;
    flex-shrink: 0;
    border-radius: 999px;
    border: 2px solid var(--hm-surface);
  }
  .bc-faces span + span {
    margin-inline-start: -9px;
  }
  .bc-faces-sm {
    width: auto;
  }
  .bc-faces-sm span {
    width: 18px;
    height: 18px;
  }
  .bc-faces .bc-face-wait {
    background: var(--hm-chip);
    border: 1.5px dashed var(--hm-muted);
  }

  /* --- the floating notes ------------------------------------------------ */
  .bc-float {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 14px;
    background: var(--hm-surface);
    border: 1px solid var(--hm-line);
    box-shadow: 0 18px 40px -12px rgb(43 33 16 / 0.35);
    font-size: 13px;
    font-weight: 700;
    white-space: nowrap;
  }
  :global(html.business) .bc-float,
  :global(html.business) .bc-card,
  :global(html.business) .bc-sheet {
    border-radius: 8px;
  }
  .bc-clock {
    top: -22px;
    inset-inline-end: -14px;
    transform: translateZ(70px);
    background: var(--hm-ink);
    color: var(--hm-bg);
    border-color: transparent;
  }
  .bc-timer {
    display: inline-flex;
  }
  .bc-timer svg {
    transform: rotate(-90deg);
  }
  .bc-timer-track {
    fill: none;
    stroke: color-mix(in srgb, var(--hm-bg) 25%, transparent);
    stroke-width: 3;
  }
  .bc-timer-fill {
    fill: none;
    stroke: var(--hm-night-gold, #f0c040);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-dasharray: 56.5;
    stroke-dashoffset: 16;
  }
  .bc-timer-run .bc-timer-fill {
    animation: bc-timer 7s linear infinite;
  }
  @keyframes bc-timer {
    from {
      stroke-dashoffset: 56.5;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  /* hangs off the card's start edge, overlapping only the padding and the
     icon column, so it never covers a line of text in any locale. It needs
     room beside the card, so it shows only where the stage has some. */
  .bc-signed {
    top: 27%;
    inset-inline-end: calc(100% - 40px);
    transform: translateZ(46px);
  }
  @media (max-width: 759px), (min-width: 1000px) and (max-width: 1279px) {
    .bc-signed {
      display: none;
    }
  }
  .bc-lev {
    bottom: -132px;
    inset-inline-start: 18%;
    inset-inline-end: -22px;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    padding: 14px 16px 16px;
    border-radius: 18px;
    white-space: normal;
    transform: translateZ(96px);
    background: var(--hm-night-bg, #1a130a);
    color: var(--hm-night-ink, #fbf6ea);
    border-color: color-mix(in srgb, var(--hm-night-gold, #f0c040) 35%, transparent);
    box-shadow: 0 30px 60px -16px rgb(0 0 0 / 0.55);
  }
  .bc-lev-label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.4px;
    color: var(--hm-night-gold, #f0c040);
  }
  /* a drawn four-point star: the ✦ glyph shrinks to something that reads as ×,
     and a cross is the one mark this page must not show */
  .bc-lev-spark {
    flex: none;
    color: var(--hm-night-pink, #ff5cad);
  }
  .bc-live .bc-lev-spark {
    animation: bc-spark 3s ease-in-out infinite;
  }
  @keyframes bc-spark {
    0%,
    100% {
      opacity: 1;
      transform: scale(1);
    }
    50% {
      opacity: 0.5;
      transform: scale(0.75) rotate(45deg);
    }
  }
  .bc-lev-text {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    line-height: 1.4;
  }
  .bc-lev-why {
    margin: 0;
    font-size: 13px;
    font-weight: 500;
    color: var(--hm-night-muted, #d9cca8);
  }
  .bc-lev-why::before {
    content: '"';
  }
  .bc-lev-why::after {
    content: '"';
  }
  .bc-lev-cta {
    margin-top: 8px;
    padding: 7px 14px;
    border-radius: var(--hm-pill, 999px);
    background: var(--hm-night-gold, #f0c040);
    color: var(--hm-night-bg, #1a130a);
    font-size: 13px;
    font-weight: 800;
  }

  @media (max-width: 520px) {
    .bc-card {
      padding: 18px 16px 22px;
    }
    .bc-greet {
      font-size: 19px;
    }
    .bc-clock {
      inset-inline-end: 0;
    }
    .bc-lev {
      inset-inline-start: 8%;
      inset-inline-end: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .bc-rig {
      transition: none;
    }
  }
</style>
