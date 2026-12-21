<!--
  BriefCard.svelte — the homepage's promise, drawn as the screen it promises.

  Shira's morning brief, the way /hub greets a member: what waits for her, what
  silence will approve and when, her share in a rikma, and what Lev found. Each
  line starts with a bead in the colour of the heart's thread that ends there
  (`--hm-t0..3`), so the card reads as the hero's drawing, arrived. It is an
  *example* and says so (the badge), and every word is HTML read through $t(),
  so the server-rendered page carries it for crawlers and screen readers.

  The depth is real CSS 3D, not a picture: earlier agreements stacked behind
  the card, and three things standing in front of it at their own distance - the
  notification that just arrived (BriefMoments), the consent clock (BriefClock)
  and Lev's find (BriefLev). The rig turns toward the pointer and drifts on its
  own while ambient motion is on; under reduced motion, a calm or hidden scene,
  or the business theme's settled mode, it rests at one still angle. Nothing in
  it is a control: the "button" is a span, the same rule as the homepage's vote
  card.
-->
<script>
  import { onMount } from 'svelte';
  import { t, isRtl } from '$lib/translations';
  import { sceneAnimates } from '$lib/stores/motion.js';
  import BriefMoments from './BriefMoments.svelte';
  import BriefClock from './BriefClock.svelte';
  import BriefLev from './BriefLev.svelte';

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

  let rx = $derived(5 - py * 6);
  let ry = $derived(side * 8 + px * 10);
  /* the sheen follows the pointer across the card's face */
  let gx = $derived(50 + px * 40);
  let gy = $derived(30 + py * 40);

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
    <div class="bc-moments"><BriefMoments /></div>

    <div class="bc-stack">
      <!-- earlier agreements, behind -->
      <span class="bc-sheet bc-sheet-2" aria-hidden="true"></span>
      <span class="bc-sheet bc-sheet-1" aria-hidden="true"></span>

      <div class="bc-card">
        <span class="bc-glare" aria-hidden="true"></span>
        <div class="bc-head">
          <div class="bc-hello">
            <p class="bc-greet">{$t('home.mgr.brief.greeting')}</p>
            <p class="bc-sum">{$t('home.mgr.brief.summary')}</p>
          </div>
          <span class="bc-sample">{$t('home.mgr.hero.sample')}</span>
        </div>

        <ul class="bc-rows">
          <li style:--bead="var(--hm-t0)">
            <span class="bc-bead" aria-hidden="true"></span>
            <span class="bc-row-text">
              <b>{$t('home.mgr.brief.r1Name')}</b>
              <small>{$t('home.mgr.brief.r1Meta')}</small>
            </span>
            <span class="bc-num" dir="ltr">{$t('home.mgr.brief.r1Share')}</span>
          </li>
          <li style:--bead="var(--hm-t1)">
            <span class="bc-bead" aria-hidden="true"></span>
            <span class="bc-row-text">
              <b>{$t('home.mgr.brief.r2Name')}</b>
              <small>{$t('home.mgr.brief.r2Meta')}</small>
            </span>
          </li>
          <li style:--bead="var(--hm-t2)">
            <span class="bc-bead" aria-hidden="true"></span>
            <span class="bc-row-text">
              <b>{$t('home.mgr.brief.r3Name')}</b>
              <small>{$t('home.mgr.brief.r3Meta')}</small>
            </span>
          </li>
        </ul>
      </div>
      <div class="bc-clock"><BriefClock /></div>
    </div>

    <div class="bc-lev"><BriefLev /></div>
  </div>
</figure>

<style>
  .bc {
    position: relative;
    width: min(100%, 470px);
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

  /* --- the earlier agreements ----------------------------------------- */
  .bc-stack {
    position: relative;
    transform-style: preserve-3d;
  }
  .bc-sheet {
    position: absolute;
    inset: 0;
    border-radius: var(--hm-radius-lg, 28px);
    background: var(--hm-bg);
    border: 1px solid var(--hm-line);
  }
  .bc-sheet-1 {
    transform: translateZ(-34px) translate(-3%, 2.5%) rotate(-2.5deg);
    opacity: 0.9;
  }
  .bc-sheet-2 {
    transform: translateZ(-70px) translate(-6%, 5%) rotate(-5deg);
    opacity: 0.6;
    background: var(--hm-gold);
  }

  /* --- in front of the card, each at its own distance ------------------- */
  .bc-moments {
    width: min(86%, 390px);
    margin: 0 auto 38px;
    transform: translateZ(56px);
  }
  .bc-clock {
    position: absolute;
    top: -20px;
    inset-inline-end: -18px;
    display: flex;
    transform: translateZ(74px);
  }
  /* laid over the card's own bottom padding, never over a line of text */
  .bc-lev {
    position: relative;
    margin-top: -46px;
    margin-inline: 13% -24px;
    transform: translateZ(92px);
  }

  /* --- the card itself ------------------------------------------------- */
  .bc-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 32px 26px 56px;
    border-radius: var(--hm-radius-lg, 28px);
    background: var(--hm-bg);
    border: 1px solid var(--hm-line);
    box-shadow: 0 30px 60px -28px rgb(43 33 16 / 0.35);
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
  .bc-hello {
    flex: 1;
    min-width: 0;
  }
  .bc-greet {
    margin: 0;
    font-family: var(--hm-display);
    font-weight: var(--hm-display-weight, 900);
    font-size: 25px;
    line-height: 1.1;
  }
  .bc-sum {
    margin: 6px 0 0;
    font-size: 15px;
    line-height: 1.45;
    color: var(--hm-muted);
  }
  .bc-sample {
    flex-shrink: 0;
    padding: 3px 11px;
    border-radius: var(--hm-pill, 999px);
    border: 1px dashed var(--hm-muted);
    color: var(--hm-muted);
    font-size: 13px;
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
    gap: 14px;
    padding: 14px 0;
    border-top: 1px solid var(--hm-line);
  }
  .bc-bead {
    flex-shrink: 0;
    box-sizing: border-box;
    width: 18px;
    height: 18px;
    border-radius: 999px;
    border: 3px solid var(--bead);
  }
  .bc-row-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .bc-row-text b {
    font-size: 17px;
    font-weight: 800;
    line-height: 1.35;
  }
  .bc-row-text small {
    font-size: 14px;
    line-height: 1.4;
    color: var(--hm-muted);
  }
  .bc-num {
    font-weight: 800;
    font-size: 26px;
    color: var(--hm-accent);
    font-variant-numeric: tabular-nums;
  }

  :global(html.business) .bc-card,
  :global(html.business) .bc-sheet {
    border-radius: 8px;
  }

  @media (prefers-reduced-motion: reduce) {
    .bc-rig {
      transition: none;
    }
  }
</style>
