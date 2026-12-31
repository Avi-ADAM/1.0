<script lang="ts">
  /** One of a few answers, or several of them, each in full on a row of its own. */
  import { t } from '$lib/translations';
  import NegoField from '$lib/components/nego/NegoField.svelte';

  type Props = {
    options: { value: string; label: string }[];
    /** What the version on the table chose. */
    table?: string[];
    picked: string[];
    many?: boolean;
    lebel?: string;
  };
  let { options, table = [], picked = $bindable(), many = false, lebel = '' }: Props = $props();

  const id = $props.id();
  const same = (a: string[], b: string[]) => [...a].sort().join('|') === [...b].sort().join('|');
  const pick = (value: string) =>
    (picked = !many ? [value] : picked.includes(value) ? picked.filter((v) => v !== value) : [...picked, value]);
</script>

<NegoField label={lebel} changed={!same(picked, table)} onundo={() => (picked = [...table])}>
  <div class="options">
    {#each options as o (o.value)}
      <label class={{ on: picked.includes(o.value) }}>
        <input type={many ? 'checkbox' : 'radio'} name={id} checked={picked.includes(o.value)} onchange={() => pick(o.value)} />
        <span dir="auto">{o.label}</span>
        {#if table.includes(o.value)}<small>{$t('nego.v.onTable')}</small>{/if}
      </label>
    {/each}
  </div>
</NegoField>

<style>
  .options {
    display: grid;
    gap: 6px;
  }
  label {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 46px;
    padding: 8px 14px;
    border-radius: 12px;
    border: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
    background: var(--surface, #fff);
    color: var(--surface-ink, #2b2620);
    font-size: 1rem;
    line-height: 1.4;
    cursor: pointer;
  }
  label.on {
    border-color: var(--surface-accent, #b80069);
    box-shadow: inset 0 0 0 1px var(--surface-accent, #b80069);
  }
  label:focus-within {
    outline: 2px solid var(--surface-accent, #b80069);
    outline-offset: 2px;
  }
  input {
    flex: none;
    width: 18px;
    height: 18px;
    margin: 0;
    accent-color: var(--surface-accent, #b80069);
  }
  span {
    flex: 1;
    min-width: 0;
  }
  small {
    flex: none;
    padding: 1px 8px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 500;
    background: var(--nego-table);
    color: var(--nego-table-ink);
  }
</style>
