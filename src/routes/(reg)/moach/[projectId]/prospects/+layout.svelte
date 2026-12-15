<script lang="ts">
  import '$lib/styles/shop.css';
  import '$lib/styles/growth.css';
  import { t } from '$lib/translations';

  let { data, children } = $props();
</script>

<svelte:head>
  <title>{$t('growth.customers.title')} · {data.projectBase?.projectName ?? '1lev1'}</title>
</svelte:head>

<div class="shop-ui gr-shell list">
  {#if data.access !== 'ok'}
    <div class="sh-card gr-card" role="alert">
      <h2>{$t(`growth.customers.access.${data.access}.title`)}</h2>
      <p>{$t(`growth.customers.access.${data.access}.body`)}</p>
    </div>
  {:else}
    {@render children()}
  {/if}
</div>

<style>
  /* The shell fills the screen; its sections keep their own height. */
  .list {
    align-content: start;
  }
</style>
