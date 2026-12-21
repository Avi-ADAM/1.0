<!--
  HeartStill.svelte — the heart without the scene.

  The hero is laid out around the heart, so it cannot simply go missing when
  the visitor hides the scene, or when the browser has no WebGL. This is the
  scene's last act as a plain drawing: the same four strands, from the same
  curve and at the same thickness (heartThreads.js), standing still.
-->
<script>
  import { seedShares } from '$lib/components/main/splitSeed.js';
  import {
    HEART_MID_Y,
    HEART_RATIO,
    HEART_SCALE,
    TAU,
    heart,
    radiusOf,
    strandInset
  } from './heartThreads.js';

  const W = 2 * HEART_SCALE;
  const H = W / HEART_RATIO;
  const STEPS = 90;

  const strands = seedShares(4).map(({ share }, i) => {
    let d = '';
    for (let k = 0; k < STEPS; k++) {
      heart((k / STEPS) * TAU, {
        set: (x, y) => {
          const px = x * strandInset(i);
          const py = -(y * strandInset(i) + i * 0.01);
          d += `${k ? 'L' : 'M'}${px.toFixed(3)} ${py.toFixed(3)}`;
        }
      });
    }
    return { i, d: d + 'Z', width: 2 * radiusOf(share) };
  });
</script>

<svg viewBox="{-W / 2} {-HEART_MID_Y - H / 2} {W} {H}" aria-hidden="true">
  {#each strands as { i, d, width } (i)}
    <path {d} style:stroke="var(--hm-t{i})" stroke-width={width} />
  {/each}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    fill: none;
  }
  path {
    stroke-linejoin: round;
  }
</style>
