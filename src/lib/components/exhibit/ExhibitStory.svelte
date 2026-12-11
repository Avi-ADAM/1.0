<!--
  The five steps of the 1💗1 story inside their shell — shared by the fair
  kiosk (/exhibit) and the public page of the same story (/play).

  `mode` is the only difference between them:
   - kiosk  full screen, the idle reset, the keys hint, he/en, and a QR on the
            last screen for the visitor's phone;
   - play   a page in the visitor's own browser (often a phone): no full
            screen, no idle reset, and the last screen opens the signup with
            the rikma they built attached, instead of a QR.
-->
<script>
  import { fade } from 'svelte/transition';
  import ExhibitShell from './ExhibitShell.svelte';
  import StepWelcome from './StepWelcome.svelte';
  import StepIdea from './StepIdea.svelte';
  import StepConnection from './StepConnection.svelte';
  import StepPartnership from './StepPartnership.svelte';
  import StepCreation from './StepCreation.svelte';

  /**
   * @type {{
   *   sandbox: import('$lib/exhibit/sandbox.svelte').ExhibitSandbox,
   *   mode?: import('$lib/exhibit/types').StoryMode,
   *   pass?: boolean,
   *   idleSeconds?: number,
   *   fullscreen?: boolean
   * }}
   */
  let { sandbox, mode = 'kiosk', pass = false, idleSeconds = 75, fullscreen = true } = $props();
</script>

<ExhibitShell {sandbox} {mode} {idleSeconds} {fullscreen}>
  {#key `${sandbox.round}:${sandbox.step}`}
    <div class="step" in:fade={{ duration: 450, delay: 150 }} out:fade={{ duration: 200 }}>
      {#if sandbox.step === 'welcome'}
        <StepWelcome {sandbox} {mode} />
      {:else if sandbox.step === 'idea'}
        <StepIdea {sandbox} {mode} aiPass={pass} />
      {:else if sandbox.step === 'connection'}
        <StepConnection {sandbox} />
      {:else if sandbox.step === 'partnership'}
        <StepPartnership {sandbox} />
      {:else}
        <StepCreation {sandbox} {mode} {pass} />
      {/if}
    </div>
  {/key}
</ExhibitShell>

<style>
  .step {
    grid-area: 1 / 1;
    display: grid;
    min-height: 0;
  }
</style>
