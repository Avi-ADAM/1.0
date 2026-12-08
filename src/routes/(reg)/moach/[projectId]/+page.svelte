<script>
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';

  onMount(() => {
    // Keep the query (?lang=, ?focus=…): dropping it sent a link that asked for
    // one language to a page rendered in the device's other one.
    goto(`/moach/${page.params.projectId}/main${page.url.search}${page.url.hash}`, {
      replaceState: true
    });
  });
</script>
