<script>
  /**
   * HeartGem — the heart in the middle of the coin field, cut in gold and pink.
   *
   * It keeps everything the drawn heart did: the member's photo and name in the
   * middle, a diamond for every kind that has something waiting, its count on
   * it, a click to see only that kind and a second click to see everything, the
   * sentence for the page's tooltip, the way to /me, and the beat while loading.
   *
   * Two layers share one transform. The canvas (`heartRenderer.ts`) draws what
   * has volume; over it, ordinary HTML holds what has to be read, focused or
   * clicked. CSS turns that layer with the same angles and the same perspective,
   * so the numbers stay on their diamonds and a keyboard or a screen reader
   * meets real buttons and links. Where WebGL2 is missing, `flat` paints the
   * same layout in CSS and nothing stops working.
   *
   * **It draws only when something moves.** Between heartbeats there is no
   * animation frame running at all, and none while the heart is off screen or
   * the member asked for less motion.
   */
  import { onMount, untrack } from 'svelte';
  import { t } from '$lib/translations';
  import LevViewSwitch from '../LevViewSwitch.svelte';
  import { GEMS } from './heartGems.js';
  import { CROWN, CROWN_FRONT, DEPTH, PORTRAIT, VIEW_H, VIEW_W, heartOutline, surfaceDepth } from './heartGeometry.js';
  import { BLEED, PERSPECTIVE, beatScale, createHeartRenderer } from './heartRenderer.js';

  /**
   * @typedef {Object} Props
   * @property {string} [picLink]
   * @property {string} [pic] - shown when the member has no photo
   * @property {string} [name]
   * @property {Record<string, number>} [counts] - per diamond key
   * @property {string | null} [soleKey] - the kind currently shown alone, if any
   * @property {boolean} [low] - still loading: the heart beats and waits
   * @property {(key: string) => void} [onPick]
   * @property {(payload: { id: any }) => void} [onHover]
   * @property {(view: 'list' | 'cards' | 'coins') => void} [onView]
   */

  /** @type {Props} */
  let {
    picLink = '',
    pic = '',
    name = '',
    counts = {},
    soleKey = null,
    low = false,
    onPick,
    onHover,
    onView
  } = $props();

  /** Girdle radius of a diamond at rest, in heart units. */
  const GEM_R = 42;
  const SET = GEMS.map((g) => ({ ...g, z: surfaceDepth(g.x, g.y) + GEM_R * 0.42 }));

  let shown = $derived(SET.filter((g) => Number(counts[g.key]) > 0));

  /** What a diamond does, and how many are waiting behind it.
   * @param {typeof SET[number]} g */
  const label = (g) => `${$t(g.hint)} (${counts[g.key]})`;
  /** @param {string} key */
  const say = (key) => onHover?.({ id: $t(key) });

  /** The crown has room for one line: a long name gets smaller letters, down to a limit.
   * In heart units, like everything placed on the heart. */
  let nameSize = $derived(Math.max(18, Math.min(31, 300 / Math.max(1, name.length))));

  /** The name of whatever the pointer or the keyboard is on. */
  let hot = $state(/** @type {string | null} */ (null));
  let flat = $state(false);

  /** @type {HTMLElement} */
  let root;
  /** @type {HTMLCanvasElement} */
  let canvas;
  /** @type {HTMLElement} */
  let under;
  /** @type {HTMLElement} */
  let over;
  /** @type {Record<string, HTMLElement>} */
  const seats = $state({});

  /** Asks for a frame; a no-op until the canvas is up. */
  let wake = () => {};
  /** Sends light across the facets from a point. */
  let ripple = (/** @type {number} */ _x, /** @type {number} */ _y) => {};

  $effect(() => {
    // Anything here changing is a reason to draw again.
    void [shown, soleKey, hot, name];
    wake();
  });

  /** @param {typeof SET[number]} g */
  function pick(g) {
    ripple(g.x, g.y);
    onPick?.(g.key);
  }

  /** @param {string} key @param {string} hint */
  function enter(key, hint) {
    hot = key;
    say(hint);
  }
  /** @param {string} key */
  function leave(key) {
    if (hot === key) hot = null;
    say('lev.page.diamondsHint');
  }

  const BEAT_EVERY = 5200;
  const BEAT_MS = 1150;
  /** Lub-dub: two soft bumps. @param {number} s seconds into the beat */
  const pulse = (s) =>
    Math.exp(-(((s - 0.16) / 0.09) ** 2)) + 0.6 * Math.exp(-(((s - 0.46) / 0.12) ** 2));

  onMount(() => {
    let gl = createHeartRenderer(canvas);
    flat = !gl;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let still = motion.matches;
    let inView = true;
    let pointer = /** @type {{ x: number, y: number } | null} */ (null);
    /** Where the heart stands on the screen, -1..1: what a phone tilts it by. */
    let stand = { x: 0, y: 0 };
    let hovering = false;

    const spring = (v = 0) => ({ v, d: 0 });
    const tiltX = spring();
    const tiltY = spring();
    const lightX = spring();
    const lightY = spring();
    const crown = spring(1);
    const stones = new Map(
      SET.map((g, i) => [g.key, { grow: spring(), live: spring(1), spin: i * 0.7, push: 0 }])
    );

    let raf = 0;
    let last = 0;
    let beatAt = -Infinity;
    let beatTimer = 0;
    let wave = { x: 0, y: 0, at: -Infinity, power: 0 };

    /** Moves a spring towards `to`; true while it is still on its way. */
    function step(/** @type {{ v: number, d: number }} */ s, /** @type {number} */ to, /** @type {number} */ dt, k = 120, c = 15) {
      if (still) {
        s.v = to;
        s.d = 0;
        return false;
      }
      s.d += ((to - s.v) * k - s.d * c) * dt;
      s.v += s.d * dt;
      if (Math.abs(to - s.v) < 0.0008 && Math.abs(s.d) < 0.004) {
        s.v = to;
        s.d = 0;
        return false;
      }
      return true;
    }

    function fit() {
      // Hovering scales the whole heart up by half, so it is drawn that much finer.
      const sharp = Math.min(3, window.devicePixelRatio || 1) * (hovering ? 1.5 : 1);
      gl?.resize(Math.round(canvas.clientWidth * sharp), Math.round(canvas.clientHeight * sharp));
    }

    function frame(/** @type {number} */ now) {
      raf = 0;
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      let busy = false;

      const lean = pointer ?? { x: stand.x * 0.8, y: stand.y * 0.8 };
      busy = step(tiltY, still ? 0 : lean.x * 0.34, dt, 70, 13) || busy;
      busy = step(tiltX, still ? 0 : -lean.y * 0.3, dt, 70, 13) || busy;
      busy = step(lightX, pointer?.x ?? 0, dt, 60, 14) || busy;
      busy = step(lightY, pointer?.y ?? 0, dt, 60, 14) || busy;
      busy = step(crown, hot === 'me' ? 1.16 : 1, dt) || busy;

      const since = (now - beatAt) / 1000;
      const beat = since < BEAT_MS / 1000 ? pulse(since) : 0;
      if (since < BEAT_MS / 1000) busy = true;
      const age = (now - wave.at) / 1000;
      if (age < 1.2) busy = true;

      const { xy, z } = beatScale(beat);
      const turn = `rotateX(${tiltX.v}rad) rotateY(${tiltY.v}rad) scale3d(${xy},${xy},${z})`;
      under.style.transform = turn;
      over.style.transform = turn;

      const gems = [];
      for (const g of shown) {
        const s = /** @type {NonNullable<ReturnType<typeof stones.get>>} */ (stones.get(g.key));
        const chosen = soleKey === g.key;
        const lit = hot === g.key;
        busy = step(s.grow, lit ? 1 : chosen ? 0.35 : 0, dt, 150, 16) || busy;
        busy = step(s.live, soleKey && !chosen && !lit ? 0.42 : 1, dt, 90, 18) || busy;
        if (lit && !still) {
          s.push = 1.5;
          busy = true;
        } else s.push = s.push > 0.02 ? s.push * Math.exp(-2.2 * dt) : 0;
        if (s.push) busy = true;
        s.spin += s.push * dt;

        const k = 1 + s.grow.v * 0.95;
        const place = {
          x: g.x * (1 - s.grow.v * 0.12),
          y: g.y * (1 - s.grow.v * 0.12),
          z: g.z + s.grow.v * 60
        };
        gems.push({
          ...place,
          r: GEM_R * k,
          // The heart's own tilt turns the stones a little too: that is the sparkle.
          spin: s.spin + tiltY.v * 1.6,
          color: g.color,
          glow: Math.max(s.grow.v, chosen ? 0.8 : 0),
          live: s.live.v,
          order: s.grow.v
        });
        const seat = seats[g.key];
        if (seat) {
          seat.style.transform = `translate(-50%, -50%) translate3d(calc(${place.x} * var(--u)), calc(${place.y} * var(--u)), calc(${place.z + GEM_R * k * 0.8} * var(--u))) scale(${k})`;
          seat.style.opacity = String(0.4 + 0.6 * s.live.v);
        }
      }
      // The stone under the pointer goes over its neighbours.
      gems.sort((a, b) => a.order - b.order);

      gl?.draw({
        rx: tiltX.v,
        ry: tiltY.v,
        beat,
        wave: {
          x: wave.x,
          y: wave.y,
          radius: 60 + age * 520,
          power: age < 1.2 ? wave.power * (1 - age / 1.2) : 0
        },
        light: { x: lightX.v, y: lightY.v },
        crown: crown.v,
        gems
      });
      if (busy && inView) raf = requestAnimationFrame(frame);
    }

    wake = () => {
      if (!raf && inView) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    ripple = (x, y) => {
      if (still) return;
      wave = { x, y, at: performance.now(), power: 1.25 };
      wake();
    };

    function scheduleBeat() {
      clearTimeout(beatTimer);
      if (still || !inView || document.hidden || flat) return;
      beatTimer = window.setTimeout(() => {
        beatAt = performance.now();
        wave = { x: PORTRAIT.x, y: PORTRAIT.y, at: beatAt + 90, power: 0.6 };
        wake();
        scheduleBeat();
      }, BEAT_EVERY);
    }

    const onMove = (/** @type {PointerEvent} */ e) => {
      const box = root.getBoundingClientRect();
      const at = (/** @type {number} */ v, /** @type {number} */ from, /** @type {number} */ size) =>
        Math.max(-1, Math.min(1, ((v - from) / size) * 2 - 1));
      pointer = { x: at(e.clientX, box.left, box.width), y: at(e.clientY, box.top, box.height) };
      wake();
    };
    const onEnter = () => {
      hovering = true;
      fit();
      wake();
    };
    const onLeave = () => {
      pointer = null;
      hovering = false;
      wake();
    };
    /** Only shrink the canvas back once the heart itself has shrunk back. */
    const onSettled = (/** @type {TransitionEvent} */ e) => {
      if (e.target !== root || hovering) return;
      fit();
      wake();
    };
    // Panning the field moves the heart across the screen, and it turns as a
    // solid thing would. This is what makes it one on a phone, with no pointer.
    let measuring = false;
    const onScroll = () => {
      if (measuring || !inView || still) return;
      measuring = true;
      requestAnimationFrame(() => {
        measuring = false;
        const box = root.getBoundingClientRect();
        stand = {
          x: Math.max(-1, Math.min(1, ((box.left + box.width / 2) / window.innerWidth) * 2 - 1)),
          y: Math.max(-1, Math.min(1, ((box.top + box.height / 2) / window.innerHeight) * 2 - 1))
        };
        wake();
      });
    };
    const onMotion = () => {
      still = motion.matches;
      scheduleBeat();
      wake();
    };
    const onVisible = () => {
      scheduleBeat();
      wake();
    };
    const onLost = (/** @type {Event} */ e) => {
      e.preventDefault();
      gl = null;
      flat = true;
    };
    const onRestored = () => {
      gl = createHeartRenderer(canvas);
      flat = !gl;
      fit();
      scheduleBeat();
      wake();
    };

    const sight = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      scheduleBeat();
      onScroll();
      wake();
    });
    sight.observe(root);

    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerenter', onEnter);
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('transitionend', onSettled);
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    document.addEventListener('visibilitychange', onVisible);
    motion.addEventListener('change', onMotion);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    fit();
    scheduleBeat();
    wake();

    return () => {
      wake = () => {};
      ripple = () => {};
      cancelAnimationFrame(raf);
      clearTimeout(beatTimer);
      sight.disconnect();
      document.removeEventListener('scroll', onScroll, { capture: true });
      document.removeEventListener('visibilitychange', onVisible);
      motion.removeEventListener('change', onMotion);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      gl?.destroy();
    };
  });

  const flatShape = untrack(() =>
    heartOutline(96)
      .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
      .join(' ')
  );
</script>

<div
  class="heart"
  class:loading={low}
  class:flat
  bind:this={root}
  role="group"
  aria-label={$t('lev.page.heartTitle')}
  style:--perspective={PERSPECTIVE}
  style:--bleed={BLEED}
  style:--w={VIEW_W}
  style:--h={VIEW_H}
  onmouseenter={() => say('lev.page.diamondsHint')}
  onmouseleave={() => say('lev.page.heartTitle')}
>
  <div class="scene">
    {#if flat}
      <svg class="flat-heart" viewBox="{-VIEW_W / 2} {-VIEW_H / 2} {VIEW_W} {VIEW_H}" aria-hidden="true">
        <defs>
          <linearGradient id="lev-heart-flat" x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stop-color="#ffd34d" />
            <stop offset="1" stop-color="#ec0a86" />
          </linearGradient>
        </defs>
        <polygon points={flatShape} fill="url(#lev-heart-flat)" stroke="#ffe9a8" stroke-width="5" />
      </svg>
    {/if}

    <!-- Below the canvas: the body has a hole here, and the ring and its glass
         are drawn over the photo's edge. -->
    <div class="plane" bind:this={under}>
      <img
        class="photo"
        src={picLink || pic}
        alt=""
        width="80"
        height="80"
        style:--x={PORTRAIT.x}
        style:--y={PORTRAIT.y}
        style:--z={DEPTH - 6}
        style:--d={(PORTRAIT.r + 4) * 2}
      />
    </div>

    <canvas bind:this={canvas} aria-hidden="true"></canvas>

    <div class="plane" bind:this={over}>
      <a
        class="spot face"
        href="/me"
        tabindex="-1"
        aria-hidden="true"
        style:--x={PORTRAIT.x}
        style:--y={PORTRAIT.y}
        style:--z={DEPTH + 10}
        style:--d={PORTRAIT.r * 2}
        onmouseenter={() => enter('me', 'lev.diamonds.toControlRoom')}
        onmouseleave={() => leave('me')}
      ></a>

      <a
        class="spot name"
        class:grown={hot === 'me'}
        href="/me"
        data-sveltekit-preload-data
        title={name}
        style:--x={CROWN.x}
        style:--y={CROWN.y + 3}
        style:--z={CROWN_FRONT + 1}
        style:--d={CROWN.half * 2 - 28}
        style:--letters={nameSize}
        onmouseenter={() => enter('me', 'lev.diamonds.toControlRoom')}
        onmouseleave={() => leave('me')}
        onfocus={() => enter('me', 'lev.diamonds.toControlRoom')}
        onblur={() => leave('me')}
      >
        <span dir="auto">{name || $t('lev.diamonds.toControlRoom')}</span>
      </a>

      {#each shown as g (g.key)}
        <button
          type="button"
          class="gem"
          bind:this={seats[g.key]}
          aria-pressed={soleKey === g.key}
          aria-label={label(g)}
          style:--tint="rgb({g.color.map((c) => Math.round(c * 255)).join(' ')})"
          onclick={() => pick(g)}
          onmouseenter={() => enter(g.key, g.hint)}
          onmouseleave={() => leave(g.key)}
          onfocus={() => enter(g.key, g.hint)}
          onblur={() => leave(g.key)}
        >
          <span class="sign"><g.icon size="100%" strokeWidth={2.4} aria-hidden="true" /></span>
          <span class="count">{counts[g.key]}</span>
        </button>
      {/each}

      {#if !low}
        <!-- A pointer over the switch reads as "change the view", nothing else. -->
        <div
          class="spot view"
          role="presentation"
          style:--x={0}
          style:--y={-148}
          style:--z={DEPTH + 20}
          onmouseenter={() => say('lev.page.toggleCoinsCards')}
          onmouseleave={() => say('lev.page.diamondsHint')}
        >
          <LevViewSwitch compact value="coins" onChange={(v) => onView?.(v)} />
        </div>
      {/if}
    </div>
  </div>
</div>

<style>
  .heart {
    /* As large as the hole the coin field keeps for it (`heartRadius` in
       newcoinui.svelte, same breakpoint): any larger and it covers coins. */
    --size: 256px;
    /* One heart unit, in pixels: everything below is placed in heart units. */
    --u: calc(var(--size) / var(--w));
    position: relative;
    width: var(--size);
    height: calc(var(--h) * var(--u));
    transition: transform 1s ease-in-out;
  }
  @media (min-width: 551px) {
    .heart {
      --size: 300px;
    }
  }
  @media (hover: hover) {
    .heart:hover {
      transform: scale(1.5);
    }
  }

  .scene {
    position: absolute;
    inset: 0;
    perspective: calc(var(--perspective) * var(--u));
  }
  /* The light the gold throws on the field behind it. */
  .scene::before {
    content: '';
    position: absolute;
    inset: -14%;
    background: radial-gradient(closest-side, rgb(255 92 168 / 0.42), rgb(255 190 80 / 0.14) 62%, transparent);
    pointer-events: none;
  }

  canvas,
  .flat-heart {
    position: absolute;
    top: 50%;
    left: 50%;
    width: calc(100% * var(--bleed));
    height: calc(100% * var(--bleed));
    transform: translate(-50%, -50%);
    pointer-events: none;
  }
  .flat-heart {
    width: 100%;
    height: 100%;
  }
  .flat canvas {
    visibility: hidden;
  }

  .plane {
    position: absolute;
    inset: 0;
    transform-style: preserve-3d;
    pointer-events: none;
  }
  .plane > :global(*) {
    pointer-events: auto;
  }

  .photo,
  .spot,
  .gem {
    position: absolute;
    top: 50%;
    left: 50%;
  }
  .photo,
  .spot {
    transform: translate(-50%, -50%)
      translate3d(calc(var(--x) * var(--u)), calc(var(--y) * var(--u)), calc(var(--z) * var(--u)));
  }
  .photo,
  .face {
    width: calc(var(--d) * var(--u));
    height: calc(var(--d) * var(--u));
    border-radius: 50%;
  }
  .photo {
    max-width: none;
    object-fit: cover;
    background: #5a0634;
  }

  /* The whole crown is the link; the name is centred on its band. */
  .name {
    width: calc(var(--d) * var(--u));
    height: calc(96 * var(--u));
    padding-top: calc(50 * var(--u));
    display: grid;
    place-items: center;
    font-family: David, 'Times New Roman', serif;
    font-size: calc(var(--letters) * var(--u));
    font-weight: 700;
    line-height: 1.2;
    text-decoration: none;
    color: #ffe7ad;
    text-shadow: 0 1px 1px rgb(40 0 22 / 0.9);
  }
  .name span {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: transform 0.25s ease-out;
  }
  /* The crown grows under the pointer, and its name with it. */
  .name.grown span {
    transform: translateY(calc(4 * var(--u))) scale(1.14);
  }

  /* Bigger than the stone it sits on: a finger is wider than a diamond. */
  .gem {
    width: 44px;
    height: 40px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    cursor: pointer;
    display: grid;
    place-items: center;
  }
  .sign,
  .count {
    grid-area: 1 / 1;
  }
  /* What the stone is about, engraved on its face. */
  .sign {
    width: 13px;
    height: 13px;
    transform: translateY(4px);
    color: #6b0040;
    filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px rgb(255 255 255 / 0.8));
    pointer-events: none;
  }
  /* The drawn heart's wide, leaning numerals. */
  .count {
    transform: translateY(-12px) skewX(-9deg) scaleX(1.2);
    font-family: Arial, sans-serif;
    font-size: 13px;
    font-weight: 800;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: #fff;
    -webkit-text-stroke: 3px #6b0040;
    paint-order: stroke fill;
    pointer-events: none;
  }
  .gem:focus-visible,
  .name:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 1px;
  }

  /* No WebGL2: the same layout, painted flat. */
  .flat .photo {
    border: 3px solid #ffd34d;
  }
  .flat .name {
    background: linear-gradient(#ffd34d 7%, #6b0340 7% 93%, #ffd34d 93%) bottom / 100% calc(46 * var(--u)) no-repeat;
  }
  .flat .name::before {
    content: '';
    position: absolute;
    inset: 0 0 calc(45 * var(--u));
    clip-path: polygon(0 24%, 14% 66%, 25% 12%, 37% 66%, 50% 0, 63% 66%, 75% 12%, 86% 66%, 100% 24%, 100% 100%, 0 100%);
    background: linear-gradient(#fff0b8, #f5a623);
  }
  .flat .gem::before {
    content: '';
    grid-area: 1 / 1;
    width: 34px;
    height: 25px;
    clip-path: polygon(22% 0, 78% 0, 100% 34%, 50% 100%, 0 34%);
    background: linear-gradient(#fff, var(--tint));
  }

  /* Still loading: the heart beats, as it always has, until there is data. */
  .loading .scene {
    animation: beat 2.75s infinite alternate;
  }
  @keyframes beat {
    from {
      transform: scale(0.2);
    }
    to {
      transform: scale(1.4);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .heart,
    .name span {
      transition: none;
    }
    .loading .scene {
      animation: none;
    }
  }
</style>
