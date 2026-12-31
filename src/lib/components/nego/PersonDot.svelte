<script lang="ts">
  /** Whoever spoke, as a circle: their picture, else the first letter of their name. */
  import type { Person } from '$lib/nego/people';

  type Props = {
    person: Person;
    size?: number;
    /** The version on the table is the gold one. */
    gold?: boolean;
    picked?: boolean;
  };
  let { person, size = 36, gold = false, picked = false }: Props = $props();
  const letter = $derived([...person.name.trim()][0] ?? '·');
</script>

<span class={['dot', { gold, picked }]} style="--dot:{size}px" aria-hidden="true">
  {#if person.pic}<img src={person.pic} alt="" loading="lazy" />{:else}{letter}{/if}
</span>

<style>
  .dot {
    flex: none;
    width: var(--dot);
    height: var(--dot);
    display: grid;
    place-items: center;
    overflow: hidden;
    border-radius: 50%;
    font-size: calc(var(--dot) * 0.42);
    font-weight: 700;
    line-height: 1;
    background: var(--surface, #fff);
    color: var(--surface-ink, #2b2620);
    box-shadow: 0 0 0 1px var(--nego-stitch);
  }
  .dot img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .gold {
    background: var(--nego-table);
    color: var(--nego-table-ink);
    box-shadow: 0 0 0 3px var(--nego-table);
  }
  .picked {
    box-shadow:
      0 0 0 2px var(--surface, #fff),
      0 0 0 5px var(--surface-accent, #b80069);
  }
</style>
