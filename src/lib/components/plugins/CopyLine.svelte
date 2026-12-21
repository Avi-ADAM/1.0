<!-- A sentence to give an agent, with one button that copies it. -->
<script lang="ts">
  import { t } from '$lib/translations';

  let { text, ltr = false }: { text: string; ltr?: boolean } = $props();
  let copied = $state(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      /* no clipboard here: the sentence is on the screen to select */
    }
  }
</script>

<div class="flex flex-col gap-3 rounded-2xl bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
  <p class={ltr ? '' : 'text-lg'} dir={ltr ? 'ltr' : undefined}>{text}</p>
  <button
    type="button"
    class="min-h-[2.75rem] flex-none self-start rounded-full px-5 font-bold ring-1 ring-inset ring-surfaceMuted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-goldink sm:self-center"
    onclick={copy}><span aria-live="polite">{copied ? $t('store.copied') : $t('store.copy')}</span></button
  >
</div>
