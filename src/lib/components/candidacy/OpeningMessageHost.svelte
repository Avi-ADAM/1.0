<script>
  /**
   * The one opening-message dialog of the app, opened by `promptOpening`
   * ($lib/candidacy/openingPrompt) right after a candidacy is sent. It is
   * mounted only while a prompt stands, and clearing the prompt closes it.
   */
  import { openingPrompt } from '$lib/candidacy/openingPrompt';
  import OpeningMessageDialog from './OpeningMessageDialog.svelte';
</script>

{#if $openingPrompt}
  {#key $openingPrompt.id}
    <OpeningMessageDialog
      open={true}
      kind={$openingPrompt.kind}
      id={$openingPrompt.id}
      name={$openingPrompt.name ?? ''}
      projectName={$openingPrompt.projectName ?? ''}
      onDone={() => openingPrompt.set(null)}
    />
  {/key}
{/if}
