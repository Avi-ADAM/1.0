<script lang="ts">
  /**
   * Who is answering this chat: the site's models, or the member's own provider
   * (docs/inprogress/PLAN_OWN_AI_KEY.md). Empty where connecting a key is not
   * available, so the chat looks as it always did.
   */
  import { t } from '$lib/translations';
  import { chatAi } from '$lib/stores/chatStore';

  let { class: cls = '' }: { class?: string } = $props();

  const text = $derived(
    !$chatAi
      ? ''
      : $chatAi.source === 'own'
        ? $chatAi.provider
          ? $t('bot.ownKey.answeredByOwn', { provider: $chatAi.provider })
          : $t('bot.ownKey.answeredByOwnUnknown')
        : $chatAi.provider
          ? $t('bot.ownKey.answeredBySiteNamed', { provider: $chatAi.provider })
          : $t('bot.ownKey.answeredBySite')
  );
</script>

{#if text}
  <p class={cls}>
    {text}
    <a href="/me/settings/ai" class="underline">{$t('bot.ownKey.change')}</a>
  </p>
{/if}
