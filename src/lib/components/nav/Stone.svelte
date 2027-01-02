<!-- The stone of a side: pink home, teal buying, gold doing, violet me. Personal only; Business shows the side's icon. -->
<script lang="ts">
  import type { SideId } from '$lib/nav/siteMap';
  import NavIcon from './NavIcon.svelte';

  let { side, size = 28, icon = false }: { side: SideId; size?: number; icon?: boolean } = $props();
</script>

<span class="stone {side}" style:--size="{size}px" aria-hidden="true"></span>
{#if icon}<span class="icon"><NavIcon name={side} size={Math.round(size * 0.78)} /></span>{/if}

<style>
  .stone,
  :global(html:not(.business)) .icon {
    display: none;
  }
  :global(html:not(.business)) .stone {
    flex: none;
    display: block;
    width: var(--size);
    height: calc(var(--size) * 0.7045);
    background: center / contain no-repeat;
    filter: drop-shadow(0 1px 1px rgba(40, 0, 20, 0.5));
  }
  :global(html:not(.business)) .home {
    background-image: url('./art/stone-pink.webp?no-inline');
  }
  :global(html:not(.business)) .buy {
    background-image: url('./art/stone-teal.webp?no-inline');
  }
  :global(html:not(.business)) .doing {
    background-image: url('./art/stone-gold.webp?no-inline');
  }
  :global(html:not(.business)) .me {
    background-image: url('./art/stone-violet.webp?no-inline');
  }
</style>
