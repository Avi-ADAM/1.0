<script lang="ts">
  import AppHeader from '$lib/components/AppHeader.svelte';

  let { children } = $props();
</script>

<AppHeader />
<div class="ground">{@render children?.()}</div>

<style>
  .ground {
    display: contents;
  }
  /* On these cards gold is an ink. Business keeps `--gold` as its paper, so here it takes the
     other half of the pair. */
  :global(html.business) .ground {
    --gold: var(--goldink);
  }
</style>
