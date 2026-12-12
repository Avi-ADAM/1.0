<script>
  /**
   * The candidate's opening message on a member's candidacy card
   * (`$lib/candidacy/openingMessage`). It is the first message of the
   * candidacy's thread, so "reply" opens that same thread.
   */
  import { t } from '$lib/translations';

  /** @type {{ text: string | null | undefined, name?: string, onReply?: () => void }} */
  let { text, name = '', onReply } = $props();
</script>

{#if text}
  <div class="rounded-xl border border-barbi/30 bg-barbi/5 p-3 space-y-1">
    <p class="text-xs font-semibold text-barbi">
      💬 {name
        ? $t('common.candidacyOpening.wrote', { name })
        : $t('common.candidacyOpening.wroteAnon')}
    </p>
    <p dir="auto" class="text-sm text-gray-800 dark:text-gray-100 whitespace-pre-line break-words">
      {text}
    </p>
    {#if onReply}
      <button
        type="button"
        class="text-xs text-barbi underline underline-offset-2"
        onclick={(e) => {
          e.stopPropagation();
          onReply();
        }}
      >
        {$t('common.candidacyOpening.reply')}
      </button>
    {/if}
  </div>
{/if}
