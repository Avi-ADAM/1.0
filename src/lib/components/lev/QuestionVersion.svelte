<!--
  A question a member, a tool or a site put to the rikma, and the version on the table
  ($lib/decision/question). What the asker wrote is shown as text, never as HTML.
-->
<script lang="ts">
  import { t, locale } from '$lib/translations';
  import { intlOf } from '$lib/i18n/locales.js';
  import { builtinPlugin } from '$lib/plugins/builtin';
  import { valueText } from '$lib/decision/questionText';
  import { linkHost } from '$lib/rikmaLinks/rikmaLinks';
  import { mediaUrl } from '$lib/utils/processLifecycle';
  import LinkPicture from '$lib/components/rikmaLinks/LinkPicture.svelte';
  import type { Answer, Question } from '$lib/decision/question';

  let { question, answer = question.answer }: { question: Question; answer?: Answer } = $props();

  let intl = $derived(intlOf($locale));
  let asker = $derived.by(() => {
    if (question.source.kind !== 'plugin') return question.source.name;
    const plugin = builtinPlugin(question.source.key);
    return plugin ? $t(`moach.layout.${plugin.tools[0]}`) : question.source.key;
  });
</script>

<div class="flex flex-col gap-3 text-sm">
  {#if asker}
    <p class="text-xs opacity-75">{$t(question.source.kind === 'member' ? 'lev.question.broughtBy' : 'lev.question.askedBy', { name: asker })}</p>
  {/if}
  {#if question.text}<p dir="auto" class="max-h-48 overflow-y-auto whitespace-pre-line break-words">{question.text}</p>{/if}

  {#if !answer.go}
    <p class="font-semibold">{$t('lev.question.leaveOnTable')}</p>
  {:else if question.fields.length}
    <dl class="flex flex-col gap-2">
      {#each question.fields as f (f.key)}
        {@const value = answer.values[f.key]}
        {@const now = valueText($t, f, value, intl)}
        {@const before = f.today === undefined ? null : valueText($t, f, f.today, intl)}
        <div class="rounded-lg border border-gray-400/40 px-3 py-2">
          <dt dir="auto" class="text-xs opacity-75">{f.label}</dt>
          <dd dir="auto" class="max-h-56 overflow-y-auto whitespace-pre-line break-words font-semibold">
            {#if f.type === 'url' && typeof value === 'string'}
              <a href={value} target="_blank" rel="noopener noreferrer nofollow" class="underline">{value}</a>
            {:else}{now}{/if}
          </dd>
          {#if before !== null && before !== now}<dd dir="auto" class="mt-1 text-xs opacity-75">{$t('lev.question.today', { value: before })}</dd>{/if}
        </div>
      {/each}
    </dl>
  {/if}

  <!-- Last: the members agree to what will change, not to the page behind the link. -->
  {#if question.link && question.preview}
    <a
      href={question.link}
      target="_blank"
      rel="noopener noreferrer nofollow"
      class="flex items-center gap-3 rounded-lg border border-gray-400/40 p-2 hover:border-gold"
    >
      <LinkPicture src={mediaUrl(question.preview.picture)} name={question.preview.name} class="h-14 w-auto min-w-14 max-w-28" />
      <span class="min-w-0">
        <span dir="auto" class="block truncate font-semibold">{question.preview.name}</span>
        <span dir="ltr" class="block truncate text-start text-xs opacity-75">{linkHost(question.link)}</span>
      </span>
    </a>
  {:else if question.link}
    <a href={question.link} target="_blank" rel="noopener noreferrer nofollow" class="w-fit font-semibold underline">
      {question.source.kind === 'plugin' ? $t('lev.question.seeItem') : $t('lev.question.see', { host: new URL(question.link).hostname })}
    </a>
  {/if}
</div>
