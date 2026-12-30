<script lang="ts">
  import { locale, t } from '$lib/translations';

  let { data } = $props();
  const when = (at: string) => new Date(at).toLocaleString($locale, { dateStyle: 'short', timeStyle: 'short' });
</script>

<svelte:head><title>{$t('reportDesk.title')}</title></svelte:head>

<section class="desk">
  <h1>{$t('reportDesk.title')}</h1>
  {#if data.cases.length}
    <h2>{$t('reportDesk.content.title')}</h2>
    <ul>
      {#each data.cases as c (c.id)}
        <li>
          <a href="/reports/content/{c.id}">
            <strong dir="auto">{c.name}</strong>
            <span>
              #{c.id} · {$t(`report.content.reason.${c.reason}`)} · {$t(`reportDesk.content.status.${c.outcome ?? c.status}`)} · {when(c.at)}
              {#if c.scan}· {$t('reportDesk.content.byScan')}{/if}
              {#if c.held && c.status !== 'closed'}· {$t(c.waits ? 'reportDesk.content.aiWaits' : 'reportDesk.content.heldNow')}{/if}
            </span>
          </a>
        </li>
      {/each}
    </ul>
    <h2>{$t('reportDesk.site')}</h2>
  {/if}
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
  h2 {
    margin: 1.5rem 0 0.75rem;
    color: var(--gold);
    font-size: 1.2rem;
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
