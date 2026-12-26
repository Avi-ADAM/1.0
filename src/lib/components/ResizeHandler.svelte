<script>
  import { useThrelte } from '@threlte/core'
  import { onMount } from 'svelte'
  
  let { size } = $props()
  
  const { renderer, camera, invalidate } = useThrelte()
  
  function updateSize() {
    if (renderer && size && size.width && size.height) {
      renderer.setSize(size.width, size.height)
      
      // `camera` is a store: the camera itself is on `.current`.
      const cam = camera.current
      if ('isPerspectiveCamera' in cam && 'aspect' in cam) {
        cam.aspect = size.width / size.height
        cam.updateProjectionMatrix()
      }
      
      invalidate()
    }
  }
  
  // Run on mount to handle initial sizing
  onMount(() => {
    // Use a small delay to ensure renderer is ready
    setTimeout(updateSize, 10)
    console.log("size updated",size)
  })
  
  // Watch for size changes and manually resize the renderer
  $effect(() => {
    updateSize()
  })
</script>