<script lang="ts">
  import { enhance } from '$app/forms';
  import { locale, t } from '$lib/translations';

  let { data, form } = $props();
  const r = $derived(data.report);
  let busy = $state(false);
  const when = (at: string) => new Date(at).toLocaleString($locale, { dateStyle: 'medium', timeStyle: 'short' });
  const day = (at: string) => new Date(at).toLocaleDateString($locale, { dateStyle: 'long' });
</script>

<svelte:head><title>{$t('reportDesk.one', { number: r.id })}</title></svelte:head>

<section class="desk">
  <p><a href="/reports">{$t('reportDesk.title')}</a></p>
  <h1>{$t('reportDesk.one', { number: r.id })}</h1>
  <p class="meta">
    {$t(`reportDesk.content.status.${r.outcome ?? r.status}`)}
    {#if r.held}· {r.heldUntil ? $t('reportDesk.content.heldUntil', { date: day(r.heldUntil) }) : $t('reportDesk.content.heldNow')}{/if}
    {#if r.answerUntil}· {$t('reportDesk.content.answerUntil', { date: day(r.answerUntil) })}{/if}
  </p>

  {#if r.waits}<p><strong>{$t('reportDesk.content.aiWaits')}</strong></p>{/if}

  {#if r.copy}
    <article>
      <h2 dir="auto">{r.copy.name}</h2>
      <p class="meta">{$t(`report.content.type.${r.type}`)} · {$t('reportDesk.content.copyFrom', { date: when(r.copy.at) })}</p>
      {#if r.copy.image}
        <details>
          <summary>{$t('reportDesk.content.showImage')}</summary>
          <img src={r.copy.image} alt={$t('reportDesk.content.imageAlt')} loading="lazy" />
        </details>
      {/if}
      <p class="words" dir="auto">{r.copy.text || $t('reportDesk.content.noText')}</p>
    </article>
  {/if}
  {#if r.page}<p>{$t('reportDesk.content.at')} <a href={r.page} dir="ltr">{r.page}</a></p>{/if}

  <h2>{$t('reportDesk.content.reports', { count: data.reports.length })}</h2>
  <ul>
    {#each data.reports as one (one.id)}
      <li>
        <strong>{$t(`report.content.reason.${one.reason}`)}</strong>
        <span class="meta">
          #{one.id} · {when(one.at)} · {one.scan ? $t('reportDesk.content.byScan') : one.by ? $t('reportDesk.member', { id: one.by }) : $t('reportDesk.guest')}
          {#if one.inImage}· {$t('report.content.inImage')}{/if}
        </span>
        {#if one.words}<p class="words" dir="auto">{one.words}</p>{/if}
        {#if one.changed}
          <details>
            <summary>{$t('reportDesk.content.changedSince')}</summary>
            <p class="words" dir="auto">{one.changed}</p>
          </details>
        {/if}
      </li>
    {/each}
  </ul>

  {#if r.log.length}
    <h2>{$t('reportDesk.content.history')}</h2>
    <ol>
      {#each r.log as line, i (i)}
        <li>
          <span class="meta">{when(line.at)}{#if line.by !== 'clock' && line.by !== 'ai'}&nbsp;· {$t('reportDesk.member', { id: line.by })}{/if}</span>
          {$t(`reportDesk.content.did.${line.did}`)}
          {#if line.found}{$t(`report.content.found.${line.found}`)}{/if}
          {#if line.why}<p class="words" dir="auto">{line.why}</p>{/if}
          {#if line.words}<p class="words" dir="auto">{line.words}</p>{/if}
        </li>
      {/each}
    </ol>
  {/if}

  <p class="problem" role="alert">{form?.problem ? $t(`reportDesk.content.problem.${form.problem}`) : ''}</p>
  <p role="status">{form?.done ? $t('reportDesk.content.saved') : ''}</p>

  {#if !data.mayAct}
    <p>{$t('reportDesk.content.problem.own')}</p>
  {:else}
    <form
      method="POST"
      use:enhance={() => {
        busy = true;
        return async ({ update }) => {
          await update();
          busy = false;
        };
      }}
    >
      {#if r.canTalk}
        <label>
          <span>{$t('reportDesk.content.wordsLabel')}</span>
          <small>{$t('reportDesk.content.wordsNote')}</small>
          <textarea name="words" rows="4" maxlength="3000"></textarea>
        </label>
      {/if}
      <div class="choices">
        {#if r.canTalk}<button name="did" value="talk" disabled={busy}>{$t('reportDesk.content.do.talk')}</button>{/if}
        {#if r.canHide && !r.held}<button name="did" value="hold" disabled={busy}>{$t('reportDesk.content.do.hold')}</button>{/if}
        {#if r.outcome !== 'fine'}<button name="did" value="fine" disabled={busy}>{$t('reportDesk.content.do.fine')}</button>{/if}
        {#if r.outcome !== 'changed'}<button name="did" value="changed" disabled={busy}>{$t('reportDesk.content.do.changed')}</button>{/if}
        {#if r.canKeepHidden}<button name="did" value="hide" disabled={busy}>{$t('reportDesk.content.do.hide')}</button>{/if}
      </div>
      <p class="meta">{$t('reportDesk.content.clocks')}</p>
    </form>
  {/if}
</section>

<style>
  .desk {
    max-width: 52rem;
    margin: 0 auto;
    padding: 2rem 1rem 8rem;
    color: var(--text);
  }
  h1,
  h2 {
    margin: 1.5rem 0 0.5rem;
    color: var(--gold);
    font-weight: 700;
  }
  h1 {
    font-size: 1.6rem;
  }
  h2 {
    font-size: 1.2rem;
  }
  a,
  summary {
    text-decoration: underline;
  }
  summary {
    min-height: 2rem;
    cursor: pointer;
  }
  article,
  li {
    padding: 0.9rem 1rem;
    border: 1px solid var(--gold);
    border-radius: 0.75rem;
  }
  article h2 {
    margin-top: 0;
  }
  ul,
  ol,
  form,
  label {
    display: grid;
    gap: 0.75rem;
  }
  form {
    margin-top: 2rem;
  }
  .meta,
  small {
    font-size: 0.85rem;
  }
  .words {
    margin-top: 0.5rem;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  img {
    max-width: 100%;
    max-height: 24rem;
  }
  textarea {
    width: 100%;
    padding: 0.6rem 0.75rem;
    color: inherit;
    background: transparent;
    border: 1px solid var(--gold);
    border-radius: 0.6rem;
  }
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
  button {
    min-height: 2.75rem;
    padding: 0.5rem 1.1rem;
    border: 1px solid var(--gold);
    border-radius: 0.75rem;
    font-weight: 700;
  }
  button:disabled {
    opacity: 0.6;
  }
  button:focus-visible,
  textarea:focus-visible {
    outline: 3px solid #68b7ff;
    outline-offset: 2px;
  }
  .problem {
    font-weight: 700;
  }
</style>
