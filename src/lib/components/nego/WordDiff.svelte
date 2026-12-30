<script lang="ts">
  /** Two versions of a text as one: what was taken out is struck, what came in is lit. */
  import { t } from '$lib/translations';
  import { aroundChanges, diffWords, readableText } from '$lib/nego/textDiff';

  type Props = {
    from: unknown;
    to: unknown;
    /** Only the changes, with a few words around each. */
    brief?: boolean;
  };
  let { from, to, brief = false }: Props = $props();

  const parts = $derived.by(() => {
    const all = diffWords(readableText(from), readableText(to));
    return brief ? aroundChanges(all) : all;
  });
  const wordsChanged = $derived(parts.some((p) => p.op !== 'same'));
</script>

{#if wordsChanged}
  <p class="diff" dir="auto">{#each parts as p, i (i)}{#if p.op === 'del'}<del>{p.text.trimEnd()}</del>{' '}{:else if p.op === 'add'}<ins>{p.text.trimEnd()}</ins>{' '}{:else}{p.text}{/if}{/each}</p>
{:else}
  <p class="diff" dir="auto">{readableText(to)}</p>
  <p class="format">{$t('nego.v.formatOnly')}</p>
{/if}

<style>
  .diff {
    width: fit-content;
    max-width: 100%;
    margin: 0;
    line-height: 1.65;
    white-space: pre-line;
    overflow-wrap: anywhere;
    color: var(--surface-ink, #2b2620);
  }
  del {
    color: var(--surface-muted, #6b6156);
    text-decoration-thickness: 1px;
  }
  ins {
    text-decoration: none;
    background: var(--nego-add);
    color: var(--nego-add-ink);
    border-radius: 4px;
    padding: 1px 4px;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
  }
  .format {
    margin: 4px 0 0;
    font-size: 0.8rem;
    color: var(--surface-muted, #6b6156);
  }
</style>
