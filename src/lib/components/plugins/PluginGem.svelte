<!--
  A plugin's medallion: a cut stone in a gold ring. The colour says what the
  plugin is about, the drawing on it which one it is. Decorative: its name is
  always written beside it.
-->
<script lang="ts">
  import type { StoreListing } from '$lib/plugins/types';
  import { FACETS, GEM_HUES, PRONGS, TABLE, type GemHue } from './gem';

  let { hue = 'knowledge', glyph, size = 64 }: { hue?: GemHue; glyph?: StoreListing['glyph']; size?: number } = $props();

  let shades = $derived(GEM_HUES[hue]);
</script>

<svg class="block flex-none" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
  <circle cx="50" cy="50" r="46.5" fill="#1b1206" stroke="#f0c040" stroke-width="2.4" />
  <circle cx="50" cy="50" r="43.4" fill="none" stroke="#aa771c" stroke-width="2" />
  {#each FACETS as f, i (i)}<polygon points={f.points} fill={shades[f.shade]} />{/each}
  <polygon points={TABLE} fill={shades[2]} />
  {#each PRONGS as [cx, cy] (`${cx},${cy}`)}<circle {cx} {cy} r="3" fill="#f0c040" />{/each}
  <g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    {#if glyph === 'broadcast'}
      <circle cx="50" cy="50" r="4.2" fill="#fff" stroke="none" />
      <path
        d="M41.5 58.5a12 12 0 0 1 0-17M58.5 41.5a12 12 0 0 1 0 17M36.3 63.7a19.4 19.4 0 0 1 0-27.4M63.7 36.3a19.4 19.4 0 0 1 0 27.4"
      />
    {:else if glyph === 'puzzle'}
      <path d="M39 42h7.2a4.6 4.6 0 1 1 7.6 0H61v7.2a4.6 4.6 0 1 1 0 7.6V64H39z" />
    {/if}
  </g>
</svg>
