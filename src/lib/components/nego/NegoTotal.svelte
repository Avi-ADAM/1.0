<script lang="ts">
  /** What the version comes to, and what the one on the table came to. */
  import type { Snippet } from 'svelte';
  import { t } from '$lib/translations';
  import Money from '$lib/components/money/Money.svelte';

  type Props = {
    label: string;
    was: number;
    now: number;
    projectId?: string | number | null;
    children?: Snippet;
  };
  let { label, was, now, projectId = null, children }: Props = $props();
  const moved = $derived(Math.abs(was - now) >= 0.005);
</script>

<div class="total">
  <span class="term">{label}</span>
  <strong><Money amount={now} {projectId} /></strong>
  {#if moved}<span class="was">{$t('nego.v.wasOnTable')} <Money amount={was} {projectId} /></span>{/if}
  {@render children?.()}
</div>

<style>
  .total {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 14px;
    padding: 14px 16px;
    border-radius: 14px;
    border: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
  }
  .term {
    flex-basis: 100%;
    font-size: 0.95rem;
    font-weight: 500;
    color: var(--surface-muted, #6b6156);
  }
  .term::first-letter {
    text-transform: uppercase;
  }
  strong {
    font-size: 1.7rem;
    font-weight: 700;
    line-height: 1.25;
    color: var(--surface-ink, #2b2620);
  }
  .was {
    font-size: 0.92rem;
    color: var(--surface-muted, #6b6156);
  }
</style>
