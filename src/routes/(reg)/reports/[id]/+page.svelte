<script lang="ts">
  import { locale, t } from '$lib/translations';
  import { describeEvent } from '$lib/report/context';

  let { data } = $props();
  const r = $derived(data.report);
  const when = (at: string) => new Date(at).toLocaleString($locale, { dateStyle: 'medium', timeStyle: 'short' });
</script>

<svelte:head><title>{$t('reportDesk.one', { number: r.id })}</title></svelte:head>

<section class="desk">
  <p><a href="/reports">{$t('reportDesk.title')}</a></p>
  <h1>{$t('reportDesk.one', { number: r.id })}</h1>
  <p class="meta">
    {$t(`reportDesk.type.${r.type}`)} · {$t(`reportDesk.status.${r.status}`)} · {when(r.at)}
    {#if r.page}· <bdi dir="ltr">{r.page}</bdi>{/if}
    {#if r.lang}· <bdi dir="ltr">{r.lang}</bdi>{/if}
  </p>

  <p class="words" dir="auto">{r.text}</p>
  <p>
    {r.userId ? $t('reportDesk.member', { id: r.userId }) : $t('reportDesk.guest')}
    {#if r.email}· {$t('reportDesk.answerTo')} <a href="mailto:{r.email}" dir="ltr">{r.email}</a>{/if}
  </p>

  {#if data.context}
    <h2>{$t('reportDesk.browser')}</h2>
    <ol dir="ltr">
      {#each data.context.events as e, i (i)}
        <li class:failed={e.kind === 'error' || (e.kind === 'call' && (e.status === 0 || e.status >= 400))}>-{e.ago}s {describeEvent(e)}</li>
      {/each}
    </ol>
    <p class="meta" dir="ltr">{Object.entries(data.context.env).map(([k, v]) => `${k}: ${v}`).join(' · ')}</p>

    <h2>{$t('reportDesk.server')}</h2>
    {#if data.context.server?.length}
      <ol dir="ltr">
        {#each data.context.server as l, i (i)}
          <li class:failed={l.level === 'error' || (l.status ?? 0) >= 400}>
            {l.time.slice(11, 19)}
            {l.level}
            {l.msg}
            {[l.action, l.route, l.status, l.dur === undefined ? '' : `${l.dur}ms`, l.code, l.why].filter(Boolean).join(' · ')}
          </li>
        {/each}
      </ol>
    {:else}
      <p>{data.context.server ? $t('reportDesk.serverNone') : $t('reportDesk.serverNotYet')}</p>
    {/if}
    {#if r.until}<p class="meta">{$t('reportDesk.until', { date: new Date(r.until).toLocaleDateString($locale) })}</p>{/if}
  {/if}
</section>

<style>
  .desk {
    max-width: 60rem;
    margin: 0 auto;
    padding: 2rem 1rem 8rem;
    color: var(--text);
  }
  h1,
  h2 {
    margin: 1rem 0 0.5rem;
    color: var(--gold);
    font-weight: 700;
  }
  h1 {
    font-size: 1.6rem;
  }
  h2 {
    margin-top: 2rem;
    font-size: 1.2rem;
  }
  a {
    text-decoration: underline;
  }
  .meta {
    font-size: 0.85rem;
    overflow-wrap: anywhere;
  }
  .words {
    margin: 1rem 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  ol {
    padding: 0.75rem;
    border: 1px solid var(--gold);
    border-radius: 0.75rem;
    font:
      0.8rem/1.6 ui-monospace,
      monospace;
    text-align: start;
    overflow-wrap: anywhere;
  }
  .failed {
    font-weight: 700;
  }
</style>
