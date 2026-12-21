<!-- One press copies a whole brief for the developer's own agent. It can be read here first. -->
<script lang="ts">
  import { t } from '$lib/translations';

  let { title, text, prompt }: { title: string; text: string; prompt: string } = $props();
  let copied = $state(false);
  let shown = $state(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      copied = true;
      setTimeout(() => (copied = false), 2500);
    } catch {
      shown = true; // no clipboard here: open it, to select by hand
    }
  }
</script>

<article class="flex flex-col items-start gap-3 rounded-2xl p-5 text-start ring-1 ring-inset ring-surfaceMuted/40">
  <h3 class="text-xl font-extrabold">{title}</h3>
  <p class="text-surfaceMuted">{text}</p>
  <button
    type="button"
    class="mt-auto min-h-[2.75rem] rounded-full bg-gold px-6 py-2.5 font-bold text-[#1a1408] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-goldink [.business_&]:bg-barbi [.business_&]:text-gold"
    onclick={copy}><span aria-live="polite">{copied ? $t('store.dev.prompt.copied') : $t('store.dev.prompt.copy')}</span></button
  >
  <details class="w-full" bind:open={shown}>
    <summary class="cursor-pointer text-start font-bold text-surfaceMuted">{$t('store.dev.prompt.read')}</summary>
    <pre
      dir="ltr"
      class="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-surface p-4 text-start text-sm ring-1 ring-inset ring-surfaceMuted/40">{prompt}</pre>
  </details>
</article>
