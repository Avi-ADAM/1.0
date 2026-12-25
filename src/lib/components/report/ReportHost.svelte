<script lang="ts">
  /**
   * Mounted once in the root layout. The window itself is fetched only when somebody opens
   * it, so a page that nobody reports from does not carry it.
   */
  import type { Component } from 'svelte';
  import { closeReport, report } from '$lib/report/state.svelte';

  let { signedIn = false }: { signedIn?: boolean } = $props();
  let Dialog = $state.raw<Component<{ signedIn?: boolean }> | null>(null);

  $effect(() => {
    if (!report.open || Dialog) return;
    import('./ReportDialog.svelte').then(
      (m) => (Dialog = m.default),
      // Closed again, so the next press tries again.
      () => closeReport()
    );
  });
</script>

{#if report.open && Dialog}
  <Dialog {signedIn} />
{/if}
