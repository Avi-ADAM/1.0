<!--
  StitchStory.svelte — "where do your agreements live today?", in one picture.

  Five scattered notes — a chat, an email, a group, a sheet, a memory — and one
  agreement card. Scrolling sews each note into the card with a running stitch:
  the thread is drawn, the note straightens, and the line it answers lights up
  in the card (half-half becomes "your part 12%", "about 3,000" becomes the
  agreed price). No platform logos: generic shapes only, because there is no
  integration to imply.

  Geometry lives in one coordinate box per layout (wide 1000×600, narrow
  400×920). The stage keeps that aspect ratio, so the HTML notes (placed in %)
  and the SVG threads always meet. Right-to-left mirrors x once, in `mx`.

  Every word is HTML. Before hydration, without JS, under reduced motion or
  with the scene hidden, it renders sewn (p = 1).
-->
<script>
  import { onMount } from 'svelte';
  import { t, isRtl } from '$lib/translations';
  import { sceneVisible } from '$lib/stores/motion.js';

  /** @typedef {{ key: string, kind: 'chat' | 'mail' | 'group' | 'sheet' | 'memory', row: number }} Note */

  /** Notes, each sewn to one row of the card (row 0 is the card's title). */
  /** @type {Note[]} */
  const NOTES = [
    { key: 'n5', kind: 'memory', row: 0 },
    { key: 'n3', kind: 'group', row: 1 },
    { key: 'n2', kind: 'mail', row: 2 },
    { key: 'n4', kind: 'sheet', row: 3 },
    { key: 'n1', kind: 'chat', row: 4 }
  ];

  const WIDE = {
    W: 1000,
    H: 600,
    noteW: 250,
    notes: [
      [150, 92, -5],
      [405, 128, 4],
      [135, 300, 3],
      [385, 340, -4],
      [165, 505, 5]
    ],
    ledger: { x: 620, y: 66, w: 360, h: 468 }
  };
  const NARROW = {
    W: 400,
    H: 940,
    noteW: 236,
    notes: [
      [140, 58, -4],
      [262, 150, 3],
      [136, 244, 3],
      [262, 340, -3],
      [140, 436, 4]
    ],
    ledger: { x: 30, y: 528, w: 360, h: 400 }
  };
  const ROWS = 6;

  /** @type {HTMLElement | undefined} */
  let root = $state();
  /** @type {HTMLElement | undefined} */
  let stage = $state();
  let narrow = $state(false);
  /* A wide screen tall enough to hold the whole picture while it sews. On a
     shorter one, pinning it would squeeze the stage to a few hundred pixels
     while the notes keep their type size, and everything piles up. */
  let tall = $state(false);
  let reduced = $state(false);
  let mounted = $state(false);
  /* 1 = sewn. The server and a no-motion visitor get the finished picture. */
  let p = $state(1);

  let G = $derived(narrow ? NARROW : WIDE);
  let scrolly = $derived(mounted && $sceneVisible && !reduced);
  /* pin the picture and sew on the scroll track — only when it fits */
  let pinned = $derived(scrolly && !narrow && tall);

  /** Mirror an x coordinate into the reading direction. */
  const mx = (/** @type {number} */ x) => ($isRtl ? G.W - x : x);

  const clamp = (/** @type {number} */ v) => Math.max(0, Math.min(1, v));
  /** How far note `row` is sewn: each starts a little after the previous. */
  const sewn = (/** @type {number} */ row) => clamp((p - row * 0.11) / 0.38);
  /** A card row lights once its thread arrives. */
  const lit = (/** @type {number} */ row) => sewn(row) > 0.92;

  function rowY(/** @type {number} */ row) {
    const L = G.ledger;
    return L.y + ((row + 0.5) * L.h) / ROWS;
  }

  /* One path per note, in the layout's own box. */
  let threads = $derived(
    NOTES.map((n, i) => {
      const [x, y] = G.notes[i];
      const L = G.ledger;
      const ey = rowY(n.row);
      let d;
      if (narrow) {
        const sy = y + 34;
        const lane = 12 + n.row * 3.5;
        const ex = L.x;
        d = `M ${mx(x)} ${sy} C ${mx(x)} ${sy + 46}, ${mx(lane)} ${sy + 10}, ${mx(lane)} ${sy + 70} L ${mx(lane)} ${ey - 18} Q ${mx(lane)} ${ey}, ${mx(ex)} ${ey}`;
      } else {
        const sx = x + G.noteW / 2 - 14;
        const ex = L.x;
        const mid = sx + (ex - sx) * 0.55;
        d = `M ${mx(sx)} ${y} C ${mx(mid)} ${y}, ${mx(ex - 70)} ${ey}, ${mx(ex)} ${ey}`;
      }
      return { key: n.key, row: n.row, d };
    })
  );

  /** @type {SVGPathElement[]} */
  let paths = $state([]);
  /* the needle: the moving tip of each thread while it is being sewn */
  let tips = $derived(
    threads.map((th, i) => {
      const k = sewn(th.row);
      const el = paths[i];
      if (!el || k <= 0.02 || k >= 0.98) return null;
      try {
        const len = el.getTotalLength();
        const pt = el.getPointAtLength(len * k);
        return { x: pt.x, y: pt.y };
      } catch {
        return null;
      }
    })
  );

  let ticking = false;
  function measure() {
    ticking = false;
    if (!scrolly || !root || !stage) {
      p = 1;
      return;
    }
    const vh = window.innerHeight;
    if (!pinned) {
      const r = stage.getBoundingClientRect();
      p = clamp((vh * 0.82 - r.top) / (r.height * 0.85));
    } else {
      const r = root.getBoundingClientRect();
      const run = r.height - vh;
      p = run > 0 ? clamp((-r.top + vh * 0.12) / (run * 0.82)) : 1;
    }
  }
  function schedule() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(measure);
  }

  onMount(() => {
    const wide = window.matchMedia('(min-width: 900px)');
    const high = window.matchMedia('(min-height: 880px)');
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      narrow = !wide.matches;
      tall = high.matches;
      reduced = rm.matches;
      schedule();
    };
    sync();
    mounted = true;
    wide.addEventListener('change', sync);
    high.addEventListener('change', sync);
    rm.addEventListener('change', sync);
    return () => {
      wide.removeEventListener('change', sync);
      high.removeEventListener('change', sync);
      rm.removeEventListener('change', sync);
    };
  });

  $effect(() => {
    // re-measure whenever motion is switched on or off
    void scrolly;
    void pinned;
    schedule();
  });

  const pct = (/** @type {number} */ v, /** @type {number} */ total) => `${(v / total) * 100}%`;
</script>

<svelte:window onscroll={schedule} onresize={schedule} />

<section
  id="stitch"
  class="ss"
  class:ss-scrolly={pinned}
  bind:this={root}
  aria-labelledby="ss-title"
>
  <div class="ss-sticky">
    <div class="ss-head">
      <span class="ss-eyebrow">{$t('home.mgr.stitch.eyebrow')}</span>
      <h2 id="ss-title" class="ss-title">{$t('home.mgr.stitch.title')}</h2>
    </div>

    <div
      class="ss-stage"
      bind:this={stage}
      style:aspect-ratio="{G.W} / {G.H}"
    >
      <!-- Decoration: the threads only show what the card's rows already say. -->
      <svg class="ss-threads" viewBox="0 0 {G.W} {G.H}" aria-hidden="true">
        <defs>
          {#each threads as th, i (th.key)}
            <mask id="ss-m-{th.key}" maskUnits="userSpaceOnUse" x="0" y="0" width={G.W} height={G.H}>
              <path
                bind:this={paths[i]}
                d={th.d}
                fill="none"
                stroke="#fff"
                stroke-width="14"
                pathLength="1"
                stroke-dasharray="1 1"
                stroke-dashoffset={1 - sewn(th.row)}
              />
            </mask>
          {/each}
        </defs>
        {#each threads as th (th.key)}
          <path class="ss-ghost" d={th.d} />
          <path class="ss-thread" d={th.d} mask="url(#ss-m-{th.key})" />
        {/each}
        {#each tips as tip, i (threads[i].key)}
          {#if tip}
            <circle class="ss-needle" cx={tip.x} cy={tip.y} r={narrow ? 5 : 6} />
          {/if}
        {/each}
      </svg>

      <ul class="ss-notes">
        {#each NOTES as note, i (note.key)}
          {@const [x, y, rot] = G.notes[i]}
          {@const k = sewn(note.row)}
          <!-- physical `left` on purpose: x is already mirrored by mx() -->
          <li
            class="ss-note ss-{note.kind}"
            class:ss-done={k >= 1}
            style:left={pct(mx(x) - G.noteW / 2, G.W)}
            style:top={pct(y, G.H)}
            style:width={pct(G.noteW, G.W)}
            style:--rot="{rot * (1 - k * 0.85)}deg"
          >
            <span class="ss-src">
              <span class="ss-src-icon" aria-hidden="true">
                {#if note.kind === 'chat'}
                  <svg viewBox="0 0 24 24" width="14" height="14"><path d="M4 5h16v10H9l-5 4z" /></svg>
                {:else if note.kind === 'mail'}
                  <svg viewBox="0 0 24 24" width="14" height="14"><path d="M3 6h18v12H3z M3 6l9 7 9-7" /></svg>
                {:else if note.kind === 'group'}
                  <svg viewBox="0 0 24 24" width="14" height="14"><circle cx="8" cy="9" r="3" /><circle cx="16" cy="9" r="3" /><path d="M2 20c1-4 4-5 6-5s5 1 6 5M10 20c1-4 4-5 6-5s5 1 6 5" /></svg>
                {:else if note.kind === 'sheet'}
                  <svg viewBox="0 0 24 24" width="14" height="14"><path d="M4 4h16v16H4z M4 10h16 M4 15h16 M10 4v16" /></svg>
                {:else}
                  <svg viewBox="0 0 24 24" width="14" height="14"><path d="M7 16a4 4 0 0 1 0-8 5 5 0 0 1 9.5-1.5A4 4 0 0 1 17 15H7z M8 19h.01 M5 21h.01" /></svg>
                {/if}
              </span>
              {$t(`home.mgr.stitch.${note.key}src`)}
            </span>
            <span class="ss-quote" dir="auto">{$t(`home.mgr.stitch.${note.key}`)}</span>
          </li>
        {/each}
      </ul>

      <div
        class="ss-ledger"
        class:ss-sealed={p >= 0.97}
        style:left={pct(mx(G.ledger.x + ($isRtl ? G.ledger.w : 0)), G.W)}
        style:top={pct(G.ledger.y, G.H)}
        style:width={pct(G.ledger.w, G.W)}
        style:height={pct(G.ledger.h, G.H)}
      >
        <div class="ss-row ss-row-title" class:ss-lit={lit(0)}>
          <span class="ss-knot" aria-hidden="true"></span>
          <span class="ss-mark" aria-hidden="true">
            <svg viewBox="0 0 26 24" width="16" height="15">
              <path d="M13 22C6 17 2 13 2 8a5.5 5.5 0 0 1 11-1.5A5.5 5.5 0 0 1 24 8c0 5-4 9-11 14z" fill="currentColor" />
            </svg>
          </span>
          <b>{$t('home.mgr.stitch.ledgerTitle')}</b>
        </div>
        <div class="ss-row" class:ss-lit={lit(1)}>
          <span class="ss-knot" aria-hidden="true"></span>
          <span class="ss-stamp">{$t('home.mgr.stitch.ledgerSigned')}</span>
        </div>
        <div class="ss-row" class:ss-lit={lit(2)}>
          <span class="ss-knot" aria-hidden="true"></span>
          <span class="ss-label">{$t('home.mgr.stitch.ledgerPrice')}</span>
          <span class="ss-value" dir="ltr">{$t('home.mgr.stitch.ledgerPriceV')}</span>
        </div>
        <div class="ss-row" class:ss-lit={lit(3)}>
          <span class="ss-knot" aria-hidden="true"></span>
          <span class="ss-label">{$t('home.mgr.stitch.ledgerHours')}</span>
          <span class="ss-value" dir="ltr">{$t('home.mgr.stitch.ledgerHoursV')}</span>
        </div>
        <div class="ss-row" class:ss-lit={lit(4)}>
          <span class="ss-knot" aria-hidden="true"></span>
          <span class="ss-label">{$t('home.mgr.stitch.ledgerShare')}</span>
          <span class="ss-value ss-value-accent" dir="ltr">{$t('home.mgr.stitch.ledgerShareV')}</span>
        </div>
        <div class="ss-row ss-row-next" class:ss-lit={p >= 0.97}>
          <span class="ss-clock" aria-hidden="true"></span>
          <span>{$t('home.mgr.stitch.ledgerNext')}</span>
        </div>
      </div>
    </div>

    <div class="ss-foot" class:ss-foot-on={p >= 0.9}>
      <p class="ss-punch">{$t('home.mgr.stitch.punch')}</p>
      <p class="ss-sub">{$t('home.mgr.stitch.sub')}</p>
    </div>
  </div>
</section>

<style>
  .ss {
    position: relative;
    padding: clamp(56px, 7vw, 96px) var(--hm-gutter, 24px);
    background:
      radial-gradient(ellipse 50% 40% at 50% 0%, color-mix(in srgb, var(--hm-glow-b) 70%, transparent) 0%, transparent 70%),
      var(--hm-bg);
  }
  /* wide + motion: a scroll track, and the picture stays put while it sews */
  .ss-scrolly {
    height: 185vh;
    padding-block: 0;
  }
  .ss-scrolly .ss-sticky {
    position: sticky;
    top: 68px;
    height: calc(100vh - 68px);
    justify-content: center;
    padding-block: 24px;
  }
  .ss-sticky {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: clamp(14px, 2.4vh, 28px);
  }
  .ss-head {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    text-align: center;
  }
  .ss-eyebrow {
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 1.5px;
    color: var(--hm-goldink);
  }
  .ss-title {
    margin: 0;
    font-family: var(--hm-display);
    font-weight: var(--hm-display-weight, 900);
    font-size: clamp(30px, 3.6vw, 52px);
    line-height: 1.1;
    color: var(--hm-ink);
  }

  .ss-stage {
    position: relative;
    width: 100%;
    max-width: 1100px;
  }
  .ss-scrolly .ss-stage {
    width: min(100%, calc((100vh - 68px - 300px) * 1.6667));
  }
  .ss-threads {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .ss-ghost {
    fill: none;
    stroke: var(--hm-line);
    stroke-width: 1.5;
    stroke-dasharray: 3 7;
  }
  .ss-thread {
    fill: none;
    stroke: var(--hm-accent);
    stroke-width: 3.2;
    stroke-linecap: round;
    stroke-dasharray: 11 8;
  }
  .ss-needle {
    fill: var(--hm-surface);
    stroke: var(--hm-accent);
    stroke-width: 3;
  }

  /* --- the notes ---------------------------------------------------------- */
  .ss-notes {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ss-note {
    position: absolute;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 14px 12px;
    border-radius: 16px;
    background: var(--hm-surface);
    border: 1px solid var(--hm-line);
    box-shadow: 0 14px 30px -14px rgb(43 33 16 / 0.35);
    color: var(--hm-ink);
    transform: translateY(-50%) rotate(var(--rot, 0deg));
    transition:
      transform 0.35s ease-out,
      border-color 0.3s,
      box-shadow 0.3s;
  }
  .ss-done {
    border-color: color-mix(in srgb, var(--hm-accent) 55%, transparent);
    box-shadow: 0 8px 20px -12px rgb(43 33 16 / 0.3);
  }
  .ss-src {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11.5px;
    font-weight: 800;
    letter-spacing: 0.8px;
    text-transform: uppercase;
    color: var(--hm-muted);
  }
  .ss-src-icon svg {
    display: block;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .ss-quote {
    font-size: 15px;
    font-weight: 600;
    line-height: 1.4;
  }
  .ss-chat {
    background: var(--hm-accent-soft);
    border-end-start-radius: 4px;
  }
  .ss-mail {
    border-top: 3px solid var(--hm-goldink);
  }
  .ss-sheet {
    background:
      repeating-linear-gradient(0deg, transparent 0 21px, var(--hm-line) 21px 22px),
      repeating-linear-gradient(90deg, transparent 0 47px, var(--hm-line) 47px 48px),
      var(--hm-surface);
  }
  .ss-memory {
    background: transparent;
    border: 1.5px dashed var(--hm-muted);
    box-shadow: none;
  }
  .ss-memory .ss-quote {
    font-style: italic;
    color: var(--hm-ink2);
  }
  .ss-group .ss-src-icon {
    color: var(--hm-accent);
  }

  /* --- the agreement card --------------------------------------------------- */
  .ss-ledger {
    position: absolute;
    display: grid;
    grid-template-rows: repeat(6, minmax(0, 1fr));
    padding-inline: 20px;
    border-radius: var(--hm-radius-lg, 28px);
    background: var(--hm-surface);
    border: 1px solid var(--hm-line);
    box-shadow:
      0 0 0 6px var(--hm-surface),
      0 0 0 7px var(--hm-line),
      0 40px 80px -30px rgb(43 33 16 / 0.4);
  }
  :global(html.business) .ss-ledger,
  :global(html.business) .ss-note {
    border-radius: 6px;
  }
  .ss-row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    border-bottom: 1px dashed var(--hm-line);
    opacity: 0.32;
    transition: opacity 0.4s;
  }
  .ss-row:last-child {
    border-bottom: 0;
  }
  .ss-lit {
    opacity: 1;
  }
  /* where the thread comes in: a knot on the card's starting edge */
  .ss-knot {
    position: absolute;
    inset-inline-start: -25px;
    width: 9px;
    height: 9px;
    border-radius: 999px;
    background: var(--hm-line);
    transition:
      background-color 0.3s,
      transform 0.3s;
  }
  .ss-lit .ss-knot {
    background: var(--hm-accent);
    transform: scale(1.25);
  }
  .ss-row-title b {
    font-family: var(--hm-display);
    font-weight: var(--hm-display-weight, 900);
    font-size: clamp(16px, 1.7vw, 22px);
    line-height: 1.15;
  }
  .ss-mark {
    display: inline-flex;
    color: var(--hm-accent);
  }
  .ss-label {
    flex: 1;
    min-width: 0;
    font-size: 14px;
    color: var(--hm-muted);
  }
  .ss-value {
    font-family: var(--hm-display);
    font-weight: 700;
    font-size: clamp(18px, 1.9vw, 26px);
    font-variant-numeric: tabular-nums;
  }
  .ss-value-accent {
    color: var(--hm-accent);
  }
  .ss-stamp {
    display: inline-flex;
    align-items: center;
    padding: 4px 12px;
    border-radius: 8px;
    border: 2px solid var(--hm-accent);
    color: var(--hm-accent);
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 0.5px;
    transform: rotate(-4deg) scale(0.9);
    transition: transform 0.35s cubic-bezier(0.34, 1.6, 0.64, 1);
  }
  .ss-lit .ss-stamp {
    transform: rotate(-4deg) scale(1);
  }
  .ss-row-next {
    font-size: 13px;
    line-height: 1.35;
    color: var(--hm-ink2);
  }
  .ss-clock {
    width: 12px;
    height: 12px;
    flex-shrink: 0;
    border-radius: 999px;
    border: 2px solid var(--hm-goldink);
    border-top-color: transparent;
  }
  .ss-sealed {
    border-color: color-mix(in srgb, var(--hm-accent) 50%, var(--hm-line));
  }

  .ss-foot {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    max-width: 760px;
    text-align: center;
  }
  .ss-scrolly .ss-foot {
    opacity: 0.35;
    transform: translateY(6px);
    transition:
      opacity 0.5s,
      transform 0.5s;
  }
  .ss-scrolly .ss-foot-on {
    opacity: 1;
    transform: none;
  }
  .ss-punch {
    margin: 0;
    font-family: var(--hm-display);
    font-weight: 700;
    font-size: clamp(20px, 2.1vw, 28px);
    line-height: 1.3;
    color: var(--hm-ink);
  }
  .ss-sub {
    margin: 0;
    font-size: 16px;
    line-height: 1.6;
    color: var(--hm-muted);
  }

  @media (max-width: 899px) {
    .ss-note {
      padding: 8px 12px 10px;
      gap: 4px;
    }
    .ss-quote {
      font-size: 14px;
    }
    .ss-ledger {
      padding-inline: 16px;
    }
    .ss-knot {
      inset-inline-start: -21px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .ss-note,
    .ss-row,
    .ss-knot,
    .ss-stamp,
    .ss-foot {
      transition: none;
    }
  }
</style>
