<script lang="ts">
  /** The description: read with its changes marked, opened to edit with its formatting. */
  import { tick } from 'svelte';
  import { t } from '$lib/translations';
  import RichText from '$lib/celim/ui/richText.svelte';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import NegoField from '$lib/components/nego/NegoField.svelte';
  import WordDiff from '$lib/components/nego/WordDiff.svelte';
  import { readableText } from '$lib/nego/textDiff';

  type Props = {
    /** The version on the table. */
    text?: any;
    textb?: any;
    lebel?: string;
  };
  let { text, textb = $bindable(), lebel = '' }: Props = $props();

  let editing = $state(false);
  let whole = $state(false);
  let draft = $state('');
  const changed = $derived((text ?? '') !== (textb ?? ''));
  const words = $derived(readableText(textb));

  function edit() {
    draft = textb ?? '';
    editing = true;
  }
  async function done() {
    await tick();
    // Opening the editor may rewrite the markup without touching a word.
    const same = readableText(draft) === readableText(text) && !formatted(draft, text);
    textb = same ? text : draft;
    editing = false;
  }
  /** The same words, but bold, a list or a heading came or went. */
  function formatted(a: unknown, b: unknown) {
    const tags = (v: unknown) =>
      (String(v ?? '').match(/<(?:strong|em|u|s|mark|a|h\d|ul|ol|li|blockquote)\b/gi) ?? []).join().toLowerCase();
    return tags(a) !== tags(b);
  }
  // What is typed counts at once: sending does not wait for "done".
  $effect(() => {
    if (editing && readableText(draft) !== readableText(textb)) textb = draft;
  });
</script>

<NegoField
  label={lebel}
  {changed}
  onundo={() => {
    textb = text;
    editing = false;
  }}
>
  {#if editing}
    <div class="editor"><RichText bind:outpot={draft} editable={true} sml={true} /></div>
    <button type="button" class="nego-soft" onclick={done}><EntityIcon kind="done" size={16} />{$t('nego.acts.done')}</button>
  {:else}
    {#if words || changed}
      <div class={{ clamped: !whole && !changed && words.length > 320 }}>
        {#if changed}<WordDiff from={text} to={textb} />{:else}<p dir="auto">{words}</p>{/if}
      </div>
    {:else}
      <p class="none">{$t('nego.conf.undefinedVal')}</p>
    {/if}
    <div class="acts">
      <button type="button" class="nego-soft" onclick={edit}><EntityIcon kind="edit" size={15} />{$t('nego.v.edit')}</button>
      {#if !changed && words.length > 320}
        <button type="button" class="nego-soft" onclick={() => (whole = !whole)}>{$t(whole ? 'nego.v.fold' : 'nego.v.readAll')}</button>
      {/if}
    </div>
  {/if}
</NegoField>

<style>
  .editor {
    padding: 8px 12px;
    border-radius: 11px;
    background: var(--surface, #fff);
    border: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
  }
  p {
    margin: 0;
    white-space: pre-line;
    overflow-wrap: anywhere;
    line-height: 1.65;
    color: var(--surface-ink, #2b2620);
  }
  .editor :global(.ProseMirror :is(p, li, h1, h2, h3, h4)) {
    unicode-bidi: plaintext;
    text-align: start;
  }
  .none {
    color: var(--surface-muted, #6b6156);
  }
  .clamped {
    max-height: 8.2em;
    overflow: hidden;
    -webkit-mask-image: linear-gradient(#000 65%, transparent);
    mask-image: linear-gradient(#000 65%, transparent);
  }
  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
</style>
