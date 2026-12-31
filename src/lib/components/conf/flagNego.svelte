<script lang="ts">
  /** A yes-or-no term. */
  import type { Snippet } from 'svelte';
  import { t } from '$lib/translations';
  import NegoField from '$lib/components/nego/NegoField.svelte';

  type Props = {
    /** The version on the table. */
    flag?: any;
    flagb?: any;
    lebel?: string;
    children?: Snippet;
  };
  let { flag, flagb = $bindable(), lebel = '', children }: Props = $props();
  const on = $derived(flagb === true);
  // Turned back is the value it was, also when it was never set.
  const set = (v: boolean) => (flagb = v === (flag === true) ? flag : v);
</script>

<NegoField label={lebel} changed={on !== (flag === true)} onundo={() => (flagb = flag)}>
  <div class="two" role="group" aria-label={lebel}>
    <button type="button" class="nego-soft" aria-pressed={on} onclick={() => set(true)}>{$t('nego.v.yes')}</button>
    <button type="button" class="nego-soft" aria-pressed={!on} onclick={() => set(false)}>{$t('nego.v.no')}</button>
  </div>
  {@render children?.()}
</NegoField>

<style>
  .two {
    display: flex;
    gap: 8px;
  }
  .two .nego-soft {
    min-width: 72px;
  }
  .two .nego-soft[aria-pressed='true'] {
    background: var(--surface-accent, #b80069);
    border-color: transparent;
    color: var(--surface, #fff);
  }
</style>
