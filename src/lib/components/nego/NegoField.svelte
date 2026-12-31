<script lang="ts">
  /** One term of the version being written: its name, whether it was changed, and the way back. */
  import type { Snippet } from 'svelte';
  import { t } from '$lib/translations';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';

  type Props = {
    label: string;
    /** The id of the one input inside, when there is one. */
    inputId?: string;
    changed?: boolean;
    onundo?: () => void;
    children: Snippet;
  };
  let { label, inputId, changed = false, onundo, children }: Props = $props();
</script>

<div class={['field', { changed }]} role="group" aria-label={label}>
  <div class="head">
    {#if inputId}<label for={inputId}>{label}</label>{:else}<span class="term">{label}</span>{/if}
    {#if changed && onundo}
      <button type="button" class="undo" onclick={onundo}>
        <EntityIcon kind="reset" size={13} />{$t('nego.v.undo')}
      </button>
    {/if}
  </div>
  {@render children()}
</div>

<style>
  .field {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 14px 16px;
    border-radius: 14px;
    background: var(--surface-2, #f7f5ef);
    box-shadow: inset 0 0 0 1px transparent;
    transition: box-shadow 0.18s ease;
  }
  .changed {
    box-shadow: inset 0 0 0 2px var(--surface-accent, #b80069);
  }
  .head {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 28px;
  }
  label,
  .term {
    flex: 1;
    font-size: 0.95rem;
    font-weight: 500;
    line-height: 1.3;
    color: var(--surface-muted, #6b6156);
  }
  /* Labels come from many places, in lower case and in upper. */
  :is(label, .term)::first-letter {
    text-transform: uppercase;
  }
  .undo {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-height: 28px;
    padding: 0 10px;
    border-radius: 999px;
    font-size: 0.82rem;
    font-weight: 500;
    color: var(--surface-accent, #b80069);
    background: var(--surface, #fff);
  }
  .undo:hover {
    text-decoration: underline;
  }
  .undo:focus-visible {
    outline: 2px solid var(--surface-accent, #b80069);
    outline-offset: 2px;
  }
  /* What the fields share: a plain input on the card's own surface. */
  .field :global(.nego-input) {
    width: 100%;
    min-height: 44px;
    padding: 9px 12px;
    border: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
    border-radius: 11px;
    background: var(--surface, #fff);
    color: var(--surface-ink, #2b2620);
    font-size: 1rem;
    line-height: 1.4;
    text-align: start;
  }
  .field :global(.nego-input:focus) {
    outline: 2px solid var(--surface-accent, #b80069);
    outline-offset: 0;
    border-color: transparent;
  }
  .field :global(.nego-soft) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 14px;
    border-radius: 11px;
    border: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
    background: var(--surface, #fff);
    color: var(--surface-ink, #2b2620);
    font-size: 0.92rem;
    font-weight: 500;
  }
  .field :global(.nego-soft:hover) {
    border-color: var(--surface-accent, #b80069);
  }
  .field :global(.nego-soft:focus-visible) {
    outline: 2px solid var(--surface-accent, #b80069);
    outline-offset: 2px;
  }
  @media (prefers-reduced-motion: reduce) {
    .field {
      transition: none;
    }
  }
</style>
