<script lang="ts">
  /** What one version did to one term: what it was, and what it is now. */
  import { locale } from '$lib/translations';
  import { vocabLabel } from '$lib/translation/vocab.svelte';
  import type { TermField } from '$lib/nego/versions';
  import TermValue from './TermValue.svelte';
  import WordDiff from './WordDiff.svelte';

  type Props = {
    field: TermField;
    from: unknown;
    to: unknown;
    projectId?: string | number | null;
    /** In a list there is room for the change only, not for the whole text. */
    brief?: boolean;
  };
  let { field, from, to, projectId = null, brief = false }: Props = $props();

  const isList = $derived(field.kind === 'names' || field.kind === 'acts');
  /** The rows of both, once each, with what became of them. */
  const rows = $derived.by(() => {
    if (!isList) return [];
    const read = (v: unknown): { key: string; text: string }[] =>
      (Array.isArray(v) ? v : ((v as any)?.data ?? [])).map((r: any) => {
        const text = field.kind === 'acts' ? (r.attributes?.shem ?? '') : vocabLabel(r, field.nameField ?? '', $locale);
        // A task that was rewritten is another task, even under the same id.
        return { key: field.kind === 'acts' ? `${r.id}|${text}` : String(r.id), text };
      });
    const [a, b] = [read(from), read(to)];
    const [had, has] = [new Set(a.map((r) => r.key)), new Set(b.map((r) => r.key))];
    return [
      ...a.filter((r) => !has.has(r.key)).map((r) => ({ ...r, op: 'del' })),
      ...b.map((r) => ({ ...r, op: had.has(r.key) ? 'same' : 'add' }))
    ].filter((r) => !brief || r.op !== 'same');
  });
</script>

{#if isList}
  <span class="rows">
    {#each rows as r (r.op + r.key)}
      {#if r.op === 'del'}<del dir="auto">{r.text}</del>
      {:else if r.op === 'add'}<ins dir="auto">{r.text}</ins>
      {:else}<span class="kept" dir="auto">{r.text}</span>{/if}
    {/each}
  </span>
{:else if field.kind === 'long' || field.kind === 'text'}
  <WordDiff {from} {to} {brief} />
{:else}
  <span class="pair">
    <del><TermValue {field} value={from} {projectId} /></del>
    <span class="arrow ltr:-scale-x-100" aria-hidden="true">←</span>
    <ins><TermValue {field} value={to} {projectId} /></ins>
  </span>
{/if}

<style>
  .pair,
  .rows {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 8px;
  }
  del {
    color: var(--surface-muted, #6b6156);
    text-decoration-thickness: 1px;
  }
  .arrow {
    display: inline-block;
    color: var(--surface-muted, #6b6156);
  }
  ins {
    text-decoration: none;
    background: var(--nego-add);
    color: var(--nego-add-ink);
    border-radius: 6px;
    padding: 1px 7px;
    font-weight: 500;
  }
  .kept {
    padding: 1px 7px;
  }
</style>
