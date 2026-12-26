<script lang="ts">
  import { locale, t } from '$lib/translations';

  let { data } = $props();
  const when = (at: string) => new Date(at).toLocaleString($locale, { dateStyle: 'short', timeStyle: 'short' });
</script>

<svelte:head><title>{$t('reportDesk.title')}</title></svelte:head>

<section class="desk">
  <h1>{$t('reportDesk.title')}</h1>
  {#if data.reports.length}
    <ul>
      {#each data.reports as r (r.id)}
        <li>
          <a href="/reports/{r.id}">
            <strong dir="auto">{r.text}</strong>
            <span>
              #{r.id} · {$t(`reportDesk.type.${r.type}`)} · {$t(`reportDesk.status.${r.status}`)} · {when(r.at)}
              {#if r.page}· <bdi dir="ltr">{r.page}</bdi>{/if}
            </span>
          </a>
        </li>
      {/each}
    </ul>
  {:else}
    <p>{$t('reportDesk.none')}</p>
  {/if}
</section>

<style>
  .desk {
    max-width: 52rem;
    margin: 0 auto;
    padding: 2rem 1rem 8rem;
    color: var(--text);
  }
  h1 {
    margin-bottom: 1.5rem;
    color: var(--gold);
    font-size: 1.6rem;
    font-weight: 700;
  }
  ul {
    display: grid;
    gap: 0.75rem;
  }
  a {
    display: grid;
    gap: 0.25rem;
    padding: 0.9rem 1rem;
    border: 1px solid var(--gold);
    border-radius: 0.75rem;
    overflow-wrap: anywhere;
  }
  span {
    font-size: 0.85rem;
  }
</style>
