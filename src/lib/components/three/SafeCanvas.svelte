<!--
  threlte's `<Canvas>`, for a scene that decorates a page people came to use.

  Where the browser has no WebGL (an old phone, a blocked graphics driver, a
  remote desktop) `<Canvas>` throws while it mounts, and the error took the whole
  page with it: /hascama and /quorum showed "500" instead of their words and
  their form. Here the scene is simply not drawn and the page stays.
-->
<script>
  import { Canvas } from '@threlte/core';

  /** @type {{ children?: import('svelte').Snippet } & Record<string, any>} */
  let { children, ...rest } = $props();

  let failed = $state(false);
</script>

{#if !failed}
  <svelte:boundary onerror={() => (failed = true)}>
    <Canvas {...rest}>{@render children?.()}</Canvas>
  </svelte:boundary>
{/if}
