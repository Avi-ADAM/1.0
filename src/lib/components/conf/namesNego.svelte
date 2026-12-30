<script lang="ts">
  /** Skills, roles or ways of work: the catalog's own picker, with what was taken off in sight. */
  import type { Snippet } from 'svelte';
  import NegoField from '$lib/components/nego/NegoField.svelte';

  type Props = {
    lebel?: string;
    /** The names on the table, as the picker writes them. */
    names?: string[];
    namesb?: string[];
    /** The picker, bound to the same list by the form. */
    children: Snippet;
  };
  let { lebel = '', names = [], namesb = $bindable([]), children }: Props = $props();
  const gone = $derived(names.filter((n) => !namesb.includes(n)));
  const changed = $derived(gone.length > 0 || namesb.length !== names.length);
</script>

<NegoField label={lebel} {changed} onundo={() => (namesb = [...names])}>
  {@render children()}
  {#if gone.length}
    <p class="gone">
      {#each gone as n (n)}
        <button type="button" onclick={() => (namesb = [...namesb, n])}><del dir="auto">{n}</del> +</button>
      {/each}
    </p>
  {/if}
</NegoField>

<style>
  .gone {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
  }
  .gone button {
    min-height: 32px;
    padding: 0 10px;
    border-radius: 999px;
    border: 1px dashed var(--nego-stitch);
    font-size: 0.88rem;
    color: var(--surface-muted, #6b6156);
  }
  .gone button:hover {
    color: var(--surface-accent, #b80069);
  }
</style>
