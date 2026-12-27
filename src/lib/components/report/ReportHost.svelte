<script lang="ts">
  /**
   * Mounted once in the root layout. The window itself is fetched only when somebody opens
   * it, so a page that nobody reports from does not carry it.
   */
  import type { Component } from 'svelte';
  import { closeReport, report, stopPicking } from '$lib/report/state.svelte';

  let { signedIn = false, contentReports = false }: { signedIn?: boolean; contentReports?: boolean } = $props();
  let Dialog = $state.raw<Component<{ signedIn?: boolean; contentReports?: boolean }> | null>(null);
  let Picker = $state.raw<Component | null>(null);

  $effect(() => {
    if (!report.open || Dialog) return;
    import('./ReportDialog.svelte').then(
      (m) => (Dialog = m.default),
      // Closed again, so the next press tries again.
      () => closeReport()
    );
  });

  $effect(() => {
    if (!report.picking || Picker) return;
    import('./ReportPicker.svelte').then(
      (m) => (Picker = m.default),
      () => stopPicking()
    );
  });
</script>

{#if report.open && Dialog}
  <Dialog {signedIn} {contentReports} />
{/if}
{#if report.picking && Picker}
  <Picker />
{/if}
