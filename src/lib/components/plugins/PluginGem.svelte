<!--
  A plugin's medallion: a cut stone in a gold ring. The colour says what the
  plugin is about, the drawing on it which one it is. Decorative: its name is
  always written beside it.
-->
<script lang="ts">
  import type { StoreListing } from '$lib/plugins/types';
  import { FACETS, GEM_HUES, GLYPHS, PRONGS, TABLE, type GemHue } from './gem';

  let { hue = 'knowledge', glyph, size = 64 }: { hue?: GemHue; glyph?: StoreListing['glyph']; size?: number } = $props();

  let shades = $derived(GEM_HUES[hue]);
  let drawing = $derived(glyph ? GLYPHS[glyph] : null);
</script>

<svg class="block flex-none" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
  <circle cx="50" cy="50" r="46.5" fill="#1b1206" stroke="#f0c040" stroke-width="2.4" />
  <circle cx="50" cy="50" r="43.4" fill="none" stroke="#aa771c" stroke-width="2" />
  {#each FACETS as f, i (i)}<polygon points={f.points} fill={shades[f.shade]} />{/each}
  <polygon points={TABLE} fill={shades[2]} />
  {#each PRONGS as [cx, cy] (`${cx},${cy}`)}<circle {cx} {cy} r="3" fill="#f0c040" />{/each}
  {#if drawing}
    <g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      {#if drawing.dot}<circle cx="50" cy="50" r={drawing.dot} fill="#fff" stroke="none" />{/if}
      <path d={drawing.path} />
    </g>
  {/if}
</svg>
