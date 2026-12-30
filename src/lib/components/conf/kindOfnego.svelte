<script lang="ts">
  /** How the resource is priced: one of a few, all of them in sight. */
  import { t } from '$lib/translations';
  import { kindChoices } from '$lib/resources/kinds';
  import NegoField from '$lib/components/nego/NegoField.svelte';

  type Props = {
    /** The version on the table. */
    kindOf?: any;
    kindOfb?: any;
    lebel?: string;
  };
  let { kindOf, kindOfb = $bindable(), lebel = '' }: Props = $props();
</script>

<NegoField label={lebel} changed={kindOf !== kindOfb} onundo={() => (kindOfb = kindOf)}>
  <div class="kinds">
    {#each kindChoices(kindOf) as k (k)}
      <button type="button" class={['nego-soft', { table: k === kindOf && k !== kindOfb }]} aria-pressed={k === kindOfb} onclick={() => (kindOfb = k)}>
        {$t(`mash.${k}`)}
      </button>
    {/each}
  </div>
</NegoField>

<style>
  .kinds {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .nego-soft[aria-pressed='true'] {
    background: var(--surface-accent, #b80069);
    border-color: transparent;
    color: var(--surface, #fff);
  }
  /* The one on the table, once you moved off it. */
  .table {
    background: var(--nego-table);
    color: var(--nego-table-ink);
  }
</style>
