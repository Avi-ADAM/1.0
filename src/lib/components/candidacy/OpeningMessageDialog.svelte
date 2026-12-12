<script>
  /**
   * Right after a candidacy is sent: an optional few words to the rikma.
   *
   * The message is the first one in the candidacy's thread — the Ask's forum
   * for a mission, the Askm's chat for a resource — so it is also what the
   * members read on the card (`$lib/candidacy/openingMessage`). Skipping sends
   * nothing; the candidacy already stands either way.
   */
  import { DialogOverlay, DialogContent } from 'svelte-accessible-dialog';
  import { t } from '$lib/translations';
  import { toast } from 'svelte-sonner';
  import { executeAction } from '$lib/client/actionClient';
  import { cleanOpening } from '$lib/candidacy/openingMessage';

  /**
   * @typedef {Object} Props
   * @property {boolean} open
   * @property {'ask' | 'askm'} kind - mission candidacy (Ask) or resource candidacy (Askm)
   * @property {string | number | null} id - the Ask / Askm id
   * @property {string} [name] - what was applied for, for the heading
   * @property {string} [projectName]
   * @property {(sent: boolean) => void} [onDone]
   */

  /** @type {Props} */
  let { open = $bindable(false), kind, id, name = '', projectName = '', onDone } = $props();

  let text = $state('');
  let sending = $state(false);

  function close(sent = false) {
    open = false;
    text = '';
    onDone?.(sent);
  }

  async function send() {
    const content = cleanOpening(text);
    if (!content || !id || sending) return;
    sending = true;
    try {
      const res =
        kind === 'ask'
          ? await executeAction('sendAskMessage', { askId: String(id), content })
          : await executeAction('addAskmChatEntry', { askId: String(id), why: content });
      if (res?.success) {
        toast.success($t('common.candidacyOpening.sent'));
        close(true);
      }
    } finally {
      sending = false;
    }
  }
</script>

<DialogOverlay isOpen={open} onDismiss={() => close(false)} class="overlay">
  <DialogContent aria-label={$t('common.candidacyOpening.title')} class="surface-dialog opening-dialog">
    <div class="flex flex-col gap-3 p-5">
      <h2 class="text-lg font-bold text-gray-900 dark:text-white">
        {$t('common.candidacyOpening.title')}
      </h2>
      {#if name}
        <p class="text-sm text-gray-600 dark:text-gray-300">
          {projectName
            ? $t('common.candidacyOpening.forWithRikma', { name, projectName })
            : $t('common.candidacyOpening.for', { name })}
        </p>
      {/if}
      <p class="text-sm text-gray-700 dark:text-gray-200">
        {$t('common.candidacyOpening.explain')}
      </p>
      <textarea
        bind:value={text}
        rows="5"
        maxlength="2000"
        dir="auto"
        class="w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 p-3 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-barbi"
        placeholder={$t('common.candidacyOpening.placeholder')}
      ></textarea>
      <p class="text-xs text-gray-500 dark:text-gray-400">
        {$t('common.candidacyOpening.optional')}
      </p>
      <div class="flex gap-2 justify-end">
        <button
          type="button"
          class="px-4 py-2 rounded-xl text-sm text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700"
          onclick={() => close(false)}
          disabled={sending}
        >
          {$t('common.candidacyOpening.skip')}
        </button>
        <button
          type="button"
          class="px-4 py-2 rounded-xl text-sm font-bold text-white bg-barbi disabled:opacity-50"
          onclick={send}
          disabled={sending || !cleanOpening(text)}
        >
          {sending ? $t('common.candidacyOpening.sending') : $t('common.candidacyOpening.send')}
        </button>
      </div>
    </div>
  </DialogContent>
</DialogOverlay>

<style>
  :global([data-svelte-dialog-content].opening-dialog) {
    width: min(92vw, 32rem);
    padding: 0;
    border-radius: 1rem;
  }
</style>
