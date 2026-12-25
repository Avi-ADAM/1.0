<script>
  /**
   * Regalia — the member at the centre of `/me`, crowned.
   *
   * The crown sits on their own head: gold from the first day, with four stones
   * and a heart. Each stone is something they have here, and the diamond under
   * the photo shows the one that was picked, a single figure at a time. A stone
   * is dark until it has something to say, so nobody is greeted by zeros. The
   * heart on the crown leads to the lev page, whose own crown leads back here.
   *
   * Built like the lev page's heart (`HeartGem.svelte`): the canvas draws what
   * has volume, and over it ordinary HTML, turned by the same angles, holds what
   * has to be read, focused or clicked. Without WebGL2 `flat` paints the same
   * layout in SVG. It draws only when something moves.
   */
  import { onMount } from 'svelte';
  import { TourItem } from 'svelte-tour';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { t } from '$lib/translations';
  import { STONES, shownFigure } from '$lib/me/regalia.js';
  import { BLEED, PERSPECTIVE, createStage } from '../../gold/stage.js';
  import { BEAT_EVERY, BEAT_MS, pulse, spring, step } from '../../gold/spring.js';
  import {
    DIAMOND,
    FACE,
    HEART,
    RIBBON,
    RIBBON_FRONT,
    SEATS,
    STONE_R,
    VIEW,
    buildRegalia
  } from './regaliaGeometry.js';

  /**
   * @typedef {import('$lib/me/regalia.js').StoneKey} StoneKey
   * @typedef {import('$lib/me/regalia.js').Figure & { caption: string }} Shown
   * @typedef {Object} Props
   * @property {string} [name]
   * @property {string} photo
   * @property {Shown[]} figures - all five, the dark ones with no lines
   * @property {boolean} [ready] - every figure that is coming has come
   * @property {import('svelte').Snippet} [actions] - what the member can change here
   * @property {import('svelte').Snippet} [month] - the way to "my month", under the diamond
   */

  /** @type {Props} */
  let { name = '', photo, figures, ready = false, actions, month } = $props();

  /** @type {Record<StoneKey, [number, number, number]>} */
  const COLOR = {
    money: [0.66, 0.83, 1],
    hours: [1, 0.18, 0.57],
    people: [0.18, 0.54, 1],
    waiting: [0.61, 0.3, 1],
    done: [0.08, 0.76, 0.48]
  };
  /** A stone with nothing to say yet: clear, and a little smoky. */
  const DARK = [0.66, 0.6, 0.66];
  const css = (/** @type {number[]} */ c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;

  const CROWN_STONES = /** @type {Exclude<StoneKey, 'money'>[]} */ (Object.keys(SEATS));

  let picked = $state(/** @type {StoneKey | null} */ (null));
  let hot = $state(/** @type {string | null} */ (null));
  /** Painted until the 3D one is up, so there is a crown from the first paint. */
  let flat = $state(true);

  let byKey = $derived(
    /** @type {Record<StoneKey, Shown>} */ (Object.fromEntries(figures.map((f) => [f.key, f])))
  );
  let shown = $derived(/** @type {Shown | null} */ (shownFigure(figures, picked)));
  let lit = $derived(STONES.filter((k) => byKey[k].lines.length));
  /** The longest line decides the size of the letters: the diamond is only so wide. */
  let letters = $derived(
    shown
      ? Math.min(shown.lines.length > 1 ? 30 : 46, 330 / Math.max(...shown.lines.map((l) => l.length)))
      : 0
  );
  let nameSize = $derived(Math.max(15, Math.min(27, 270 / Math.max(1, name.length))));

  /** @param {StoneKey} key */
  const pick = (key) => (picked = shown?.key === key ? null : key);
  const next = () => {
    if (shown) picked = lit[(lit.indexOf(shown.key) + 1) % lit.length];
  };

  /** @type {HTMLElement} */
  let root;
  /** @type {HTMLCanvasElement} */
  let canvas;
  /** @type {HTMLElement} */
  let under;
  /** @type {HTMLElement} */
  let over;

  /** Asks for a frame; a no-op until the canvas is up. */
  let wake = () => {};
  $effect(() => {
    void [lit, shown, hot];
    wake();
  });

  onMount(() => {
    const regalia = buildRegalia();
    const raise = () => {
      const stage = createStage(canvas, VIEW);
      return stage && { ...stage, gold: stage.goldwork(regalia.data) };
    };
    let stage = raise();
    flat = !stage;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let still = motion.matches;
    let inView = true;
    let pointer = /** @type {{ x: number, y: number } | null} */ (null);
    /** Where it stands on the screen, -1..1: what a phone turns it by. */
    let stand = 0;

    const tiltX = spring();
    const tiltY = spring();
    const heart = spring(1);
    const spin = spring(0.2);
    const tint = COLOR.money.map((v) => spring(v));
    const stones = new Map(CROWN_STONES.map((key) => [key, { on: spring(), grow: spring() }]));
    let turned = 0;
    let was = /** @type {StoneKey | null | undefined} */ (undefined);

    let raf = 0;
    let last = 0;
    let beatAt = -Infinity;
    let beatTimer = 0;

    function fit() {
      const sharp = Math.min(3, window.devicePixelRatio || 1);
      stage?.resize(Math.round(canvas.clientWidth * sharp), Math.round(canvas.clientHeight * sharp));
    }

    function frame(/** @type {number} */ now) {
      raf = 0;
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      let busy = false;
      const go = (/** @type {import('../../gold/spring.js').Spring} */ s, /** @type {number} */ to, k = 120, c = 15) => {
        busy = step(s, to, dt, still, k, c) || busy;
      };

      go(tiltY, still ? 0 : (pointer?.x ?? 0) * 0.3, 70, 13);
      go(tiltX, still ? 0 : -(pointer?.y ?? stand * 0.7) * 0.2, 70, 13);

      const key = shown?.key ?? null;
      if (was !== undefined && was !== key) turned += Math.PI * 1.25;
      was = key;
      go(spin, 0.2 + turned, 26, 9);
      const to = key && key !== 'money' ? COLOR[key].map((v) => v + (1 - v) * 0.14) : COLOR.money;
      tint.forEach((s, i) => go(s, to[i], 40, 13));

      const since = (now - beatAt) / 1000;
      const beating = since < BEAT_MS / 1000;
      if (beating) busy = true;
      go(heart, hot === 'lev' ? 1.2 : 1);
      const swell = heart.v + (beating ? pulse(since) * 0.13 : 0);

      const turn = `rotateX(${tiltX.v}rad) rotateY(${tiltY.v}rad)`;
      under.style.transform = turn;
      over.style.transform = turn;

      const gems = CROWN_STONES.map((k, i) => {
        const s = /** @type {NonNullable<ReturnType<typeof stones.get>>} */ (stones.get(k));
        const on = lit.includes(k);
        go(s.on, on ? 1 : 0, 40, 12);
        go(s.grow, on ? (key === k ? 1 : hot === k ? 0.5 : 0) : 0, 150, 16);
        const color = /** @type {[number, number, number]} */ (
          COLOR[k].map((v, c) => DARK[c] + (v - DARK[c]) * s.on.v)
        );
        return {
          ...SEATS[k],
          z: SEATS[k].z + s.grow.v * 14,
          r: STONE_R * (0.86 + 0.14 * s.on.v + s.grow.v * 0.42),
          spin: i * 0.7 + spin.v * 0.5 + tiltY.v * 1.6,
          color,
          glow: s.grow.v,
          live: 0.62 + 0.38 * s.on.v,
          order: s.grow.v
        };
      }).sort((a, b) => a.order - b.order);

      stage?.begin({ rx: tiltX.v, ry: tiltY.v, light: { x: pointer?.x ?? 0, y: pointer?.y ?? 0 } });
      stage?.gold([{ from: 0 }, { from: regalia.heartFrom, x: HEART.x, y: HEART.y, grow: swell }]);
      stage?.gems([
        {
          ...DIAMOND,
          spin: spin.v + tiltY.v * 0.9,
          color: /** @type {[number, number, number]} */ (tint.map((s) => s.v)),
          glow: key && key !== 'money' ? 0.35 : 0,
          live: 1
        },
        ...gems
      ]);
      if (busy && inView) raf = requestAnimationFrame(frame);
    }

    wake = () => {
      if (!raf && inView) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    /** The heart in the crown beats at the lev heart's own pace. */
    function scheduleBeat() {
      clearTimeout(beatTimer);
      if (still || !inView || document.hidden || flat) return;
      beatTimer = window.setTimeout(() => {
        beatAt = performance.now();
        wake();
        scheduleBeat();
      }, BEAT_EVERY);
    }

    const side = (/** @type {number} */ v, /** @type {number} */ from, /** @type {number} */ size) =>
      Math.max(-1, Math.min(1, ((v - from) / size) * 2 - 1));
    const onMove = (/** @type {PointerEvent} */ e) => {
      if (e.pointerType === 'touch') return;
      const box = root.getBoundingClientRect();
      pointer = { x: side(e.clientX, box.left, box.width), y: side(e.clientY, box.top, box.height) };
      wake();
    };
    const onLeave = () => {
      pointer = null;
      wake();
    };
    // On a phone the page scrolls past it, and it turns as a solid thing would.
    let measuring = false;
    const onScroll = () => {
      if (measuring || !inView || still) return;
      measuring = true;
      requestAnimationFrame(() => {
        measuring = false;
        const box = root.getBoundingClientRect();
        stand = side(box.top + box.height / 2, 0, window.innerHeight);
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
      stage = null;
      flat = true;
    };
    const onRestored = () => {
      stage = raise();
      flat = !stage;
      fit();
      onVisible();
    };

    const sight = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      onVisible();
    });
    sight.observe(root);
    // The page moves and resizes it with the window, the footer and the layout.
    const box = new ResizeObserver(() => {
      fit();
      wake();
    });
    box.observe(root);

    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerleave', onLeave);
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
      cancelAnimationFrame(raf);
      clearTimeout(beatTimer);
      sight.disconnect();
      box.disconnect();
      document.removeEventListener('scroll', onScroll, { capture: true });
      document.removeEventListener('visibilitychange', onVisible);
      motion.removeEventListener('change', onMotion);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      stage?.destroy();
    };
  });

  /** The painted crown's lilies: where, and how big. */
  const FLAT_FLEURS = [-118, -262, 0.8, 118, -262, 0.8, -72, -274, 1, 72, -274, 1, 0, -270, 1.35];
  const FLAT_CROWN = '-104,-150 -118,-262 -78,-212 -72,-280 -34,-214 0,-300 34,-214 72,-280 78,-212 118,-262 104,-150';
</script>

<!-- Everything placed on it is in the badge's own units, times `--u`. -->
{#snippet spot(/** @type {{ x: number, y: number, z: number }} */ at, /** @type {import('svelte').Snippet} */ body)}
  <div class="spot" style:--x={at.x} style:--y={at.y} style:--z={at.z}>{@render body()}</div>
{/snippet}

<div
  class="regalia"
  class:flat
  bind:this={root}
  role="group"
  aria-label={$t('me.crown.title')}
  style:--perspective={PERSPECTIVE}
  style:--bleed={BLEED}
  style:--w={VIEW.w}
>
  <div class="scene">
    {#if flat}
      <svg class="painted" viewBox="{-VIEW.w / 2} {-VIEW.h / 2} {VIEW.w} {VIEW.h}" aria-hidden="true">
        <defs>
          <linearGradient id="me-crown-gold" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0" stop-color="#ffe9a8" />
            <stop offset="1" stop-color="#e09a1b" />
          </linearGradient>
        </defs>
        <circle cx={FACE.x} cy={FACE.y} r="166" fill="none" stroke="url(#me-crown-gold)" stroke-width="30" stroke-dasharray="26 9" />
        <polygon
          points="-144,178 -80,126 80,126 144,178 0,314"
          fill={css(shown ? COLOR[shown.key] : COLOR.money)}
          stroke="#fff"
          stroke-width="4"
          stroke-linejoin="round"
        />
        <path
          d="M-144,178H144M-80,126L-48,178L0,314L48,178L80,126M-48,178L0,126L48,178"
          fill="none"
          stroke="#fff"
          stroke-width="3"
          stroke-linejoin="round"
          opacity="0.7"
        />
      </svg>
    {/if}

    <!-- Below the canvas, so the ring, the crown and the ribbon lie over its edge. -->
    <div class="plane" bind:this={under}>
      <img
        class="photo spot"
        src={photo}
        alt=""
        style:--x={FACE.x}
        style:--y={FACE.y}
        style:--z={0}
        style:--d={(FACE.r + 6) * 2}
      />
    </div>

    <canvas bind:this={canvas} aria-hidden="true"></canvas>

    {#if flat}
      <svg class="painted" viewBox="{-VIEW.w / 2} {-VIEW.h / 2} {VIEW.w} {VIEW.h}" aria-hidden="true">
        <defs>
          <linearGradient id="me-crown-enamel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.1" stop-color="#22d3ae" />
            <stop offset="0.45" stop-color="#7df5dc" />
            <stop offset="0.72" stop-color="#fbe3fb" />
          </linearGradient>
          <linearGradient id="me-crown-band" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#0b9a95" />
            <stop offset="0.5" stop-color="#1450a0" />
            <stop offset="1" stop-color="#7a148a" />
          </linearGradient>
          <g id="me-crown-orchid" fill="#ff6af0">
            {#each [0, 60, 120, 180, 240, 300] as turn (turn)}
              <ellipse cy="-10" rx="4" ry="7" transform="rotate({turn})" />
            {/each}
            <circle r="3.4" fill="#fff" />
          </g>
        </defs>
        {#each { length: FLAT_FLEURS.length / 3 }, i}
          <g
            transform="translate({FLAT_FLEURS[i * 3]} {FLAT_FLEURS[i * 3 + 1]}) scale({FLAT_FLEURS[i * 3 + 2]})"
            fill="none"
            stroke-linecap="round"
          >
            {#each [{ stroke: '#e8a82a', width: 12 }, { stroke: '#3fe0c0', width: 8 }] as { stroke, width } (stroke)}
              <path
                d="M2,8 C5,-10 14,-22 23,-18 C33,-13 31,0 22,-2 M-2,8 C-5,-10 -14,-22 -23,-18 C-33,-13 -31,0 -22,-2"
                {stroke}
                stroke-width={width}
              />
            {/each}
          </g>
        {/each}
        <polygon points={FLAT_CROWN} fill="url(#me-crown-enamel)" stroke="#e8a82a" stroke-width="4" stroke-linejoin="round" />
        <rect x="-108" y="-198" width="216" height="46" rx="6" fill="url(#me-crown-band)" stroke="#ffd34d" stroke-width="5" />
        <use href="#me-crown-orchid" y="-175" />
        <path
          transform="translate({HEART.x} {HEART.y})"
          d="M0,26 C-46,-4 -24,-36 0,-16 C24,-36 46,-4 0,26Z"
          fill="#ff1a75"
          stroke="#ffd34d"
          stroke-width="3"
        />
        <rect x="-104" y={RIBBON.y - 21} width="208" height="42" rx="6" fill="#6b0340" stroke="#ffd34d" stroke-width="5" />
      </svg>
    {/if}

    <div class="plane" bind:this={over}>
      {#snippet lev()}
        <TourItem message={$t('pages.me.message1')}>
          <a
            class="hit"
            href="/lev"
            data-sveltekit-preload-data
            title={$t('pages.me.levtitle')}
            aria-label={$t('pages.me.levtitle')}
            onmouseenter={() => (hot = 'lev')}
            onmouseleave={() => (hot = null)}
            onfocus={() => (hot = 'lev')}
            onblur={() => (hot = null)}
          ></a>
        </TourItem>
      {/snippet}
      {@render spot({ ...HEART, z: HEART.z + 14 }, lev)}

      {#each CROWN_STONES as key (key)}
        {@const f = byKey[key]}
        <div
          class="spot"
          class:unlit={!f.lines.length}
          style:--x={SEATS[key].x}
          style:--y={SEATS[key].y}
          style:--z={SEATS[key].z + STONE_R}
          style:--tint={css(f.lines.length ? COLOR[key] : DARK)}
        >
          {#if f.lines.length}
            <button
              type="button"
              class="hit gem"
              aria-pressed={shown?.key === key}
              aria-label={`${f.caption}: ${f.lines.join(', ')}`}
              title={f.caption}
              onclick={() => pick(key)}
              onmouseenter={() => (hot = key)}
              onmouseleave={() => (hot = null)}
              onfocus={() => (hot = key)}
              onblur={() => (hot = null)}
            ></button>
          {:else}
            <span class="hit gem" title={ready ? $t('me.crown.empty') : undefined}></span>
          {/if}
        </div>
      {/each}

      {#snippet ribbon()}
        <span class="name" dir="auto" title={name} style:--letters={nameSize}>{name}</span>
      {/snippet}
      {@render spot({ x: 0, y: RIBBON.y, z: RIBBON_FRONT + 3 }, ribbon)}

      {#snippet diamond()}
        <TourItem message={$t('pages.me.message10')}>
          <div class="face">
            {#if lit.length > 1}
              <button type="button" class="turn" title={$t('me.crown.next')} aria-label={$t('me.crown.next')} onclick={next}></button>
            {/if}
            {#if shown}
              {#key shown.key}
                <span class="figure" style:--letters={letters}>
                  {#each shown.lines as line (line)}<bdi>{line}</bdi>{/each}
                </span>
              {/key}
            {:else if ready}
              <span class="figure words">{$t('me.crown.empty')}</span>
            {/if}
          </div>
        </TourItem>
      {/snippet}
      {@render spot({ x: 0, y: DIAMOND.y, z: DIAMOND.z + 90 }, diamond)}
    </div>
  </div>

  <!-- What the number means, and the way to the page that breaks it down. -->
  <p class="caption" aria-live="polite">
    {#if shown}
      <span class="sr-only">{shown.lines.join(', ')}</span>
      {#if shown.href}
        <a href={shown.href} data-sveltekit-preload-data>
          {shown.caption}<ChevronRight size="1.1em" strokeWidth={2.6} class="rtl:-scale-x-100" aria-hidden="true" />
        </a>
      {:else}
        <span>{shown.caption}</span>
      {/if}
    {/if}
  </p>

  {#if actions}
    <div class="actions">{@render actions()}</div>
  {/if}
  {#if month}
    <div class="below">{@render month()}</div>
  {/if}
</div>

<style>
  .regalia {
    position: relative;
    width: 100%;
    height: 100%;
    container-type: inline-size;
  }
  .regalia > * {
    /* One badge unit in pixels. */
    --u: calc(100cqw / var(--w));
  }

  .scene {
    position: absolute;
    inset: 0;
    perspective: calc(var(--perspective) * var(--u));
  }
  /* The light the gold throws behind it. */
  .scene::before {
    content: '';
    position: absolute;
    inset: -4% -12%;
    background: radial-gradient(closest-side, rgb(255 92 168 / 0.3), rgb(255 190 80 / 0.16) 58%, transparent);
    pointer-events: none;
  }

  canvas,
  .painted {
    position: absolute;
    top: 50%;
    left: 50%;
    width: calc(100% * var(--bleed));
    height: calc(100% * var(--bleed));
    max-width: none;
    transform: translate(-50%, -50%);
    pointer-events: none;
  }
  .painted {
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
  .spot {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%)
      translate3d(calc(var(--x) * var(--u)), calc(var(--y) * var(--u)), calc(var(--z) * var(--u)));
  }
  .photo {
    width: calc(var(--d) * var(--u));
    height: calc(var(--d) * var(--u));
    max-width: none;
    border-radius: 50%;
    object-fit: cover;
    background: #5a0634;
  }

  /* As big as a finger where there is room, and never over the stone beside it. */
  .hit {
    display: block;
    width: min(44px, calc(70 * var(--u)));
    height: min(44px, calc(70 * var(--u)));
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    pointer-events: auto;
  }
  button.hit,
  .turn {
    cursor: pointer;
  }
  .hit:focus-visible,
  .turn:focus-visible {
    outline: 3px solid #7a1050;
    outline-offset: 1px;
    box-shadow: 0 0 0 6px #fff;
  }

  .name {
    display: block;
    max-width: calc(178 * var(--u));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: David, 'Times New Roman', serif;
    font-size: calc(var(--letters) * var(--u));
    font-weight: 700;
    line-height: 1.3;
    color: #ffe7ad;
    text-shadow: 0 1px 1px rgb(40 0 22 / 0.9);
  }

  .face {
    position: relative;
    display: grid;
    place-items: center;
    width: calc(230 * var(--u));
    height: calc(150 * var(--u));
  }
  .turn {
    position: absolute;
    inset: 0;
    border: 0;
    border-radius: 40% 40% 50% 50%;
    background: none;
    pointer-events: auto;
  }
  .figure {
    display: grid;
    justify-items: center;
    padding: 0.06em 0.5em 0.1em;
    border-radius: 0.8em;
    background: rgb(255 255 255 / 0.74);
    box-shadow: 0 0 0.5em rgb(255 255 255 / 0.6);
    font-size: calc(var(--letters) * var(--u));
    font-weight: 700;
    line-height: 1.18;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    color: #3d0626;
    animation: appear 0.45s ease-out both;
  }
  .words {
    max-width: calc(196 * var(--u));
    padding: 0.4em 0.9em;
    border-radius: 1.2em;
    font-size: max(12px, calc(19 * var(--u)));
    line-height: 1.3;
    text-align: center;
    white-space: normal;
  }
  @keyframes appear {
    from {
      opacity: 0;
      scale: 0.7;
    }
  }

  .caption {
    position: absolute;
    inset-inline: 0;
    bottom: 0;
    margin: 0;
    text-align: center;
    font-size: max(13px, calc(21 * var(--u)));
    font-weight: 700;
    line-height: 1.25;
    color: #5a0f3a;
  }
  .caption a {
    display: inline-flex;
    align-items: center;
    gap: 0.15em;
    color: inherit;
    text-decoration: underline;
    text-decoration-color: rgb(212 175 55 / 0.8);
    text-underline-offset: 0.2em;
  }
  .caption a:hover {
    text-decoration-thickness: 2px;
  }
  :global(.dark) .caption {
    color: #ffd7ec;
  }

  /* On both sides of the diamond's point, where the badge is empty. */
  .actions {
    position: absolute;
    inset-inline: 0;
    bottom: calc(46 * var(--u));
    display: flex;
    justify-content: space-between;
    align-items: center;
    pointer-events: none;
  }
  .actions > :global(*) {
    pointer-events: auto;
  }

  /* Under the badge itself; the page keeps this strip clear. */
  .below {
    position: absolute;
    inset-inline: 0;
    top: calc(100% + 6px);
    display: flex;
    justify-content: center;
  }

  /* No WebGL2: the same layout, painted flat. */
  .flat .gem::before {
    content: '';
    display: block;
    width: calc(40 * var(--u));
    height: calc(30 * var(--u));
    margin: auto;
    clip-path: polygon(22% 0, 78% 0, 100% 34%, 50% 100%, 0 34%);
    background: linear-gradient(#fff, var(--tint));
  }
  .flat .hit {
    display: grid;
  }

  @media (prefers-reduced-motion: reduce) {
    .figure {
      animation: none;
    }
  }
</style>
