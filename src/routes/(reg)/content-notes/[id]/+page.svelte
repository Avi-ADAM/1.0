<script lang="ts">
  import { enhance } from '$app/forms';
  import { locale, t } from '$lib/translations';

  let { data, form } = $props();
  const n = $derived(data.note);
  let busy = $state(false);
  const day = (at: string) => new Date(at).toLocaleDateString($locale, { dateStyle: 'long' });
</script>

<svelte:head><title>{$t('contentNote.title')}</title></svelte:head>

<section class="note">
  <h1>{$t('contentNote.title')}</h1>
  <p>
    {#if n.status === 'closed' && n.outcome !== 'hidden'}
      {$t('contentNote.state.over')}
    {:else if n.held && n.heldUntil}
      {$t('contentNote.state.held', { date: day(n.heldUntil) })}
    {:else if n.checked && n.scanned}
      {$t('contentNote.state.scanned')} <strong>{$t(`report.content.found.${n.checked}`)}</strong>
    {:else if n.checked}
      {$t('contentNote.state.checked')} {$t(`report.content.found.${n.checked}`)}
    {:else if n.held}
      {$t('contentNote.state.hidden')}
    {:else}
      {$t('contentNote.state.shown')}
    {/if}
  </p>

  <article>
    <h2 dir="auto">{n.name}</h2>
    {#if n.text}<p class="words" dir="auto">{n.text}</p>{/if}
    {#if n.page}<p><a href={n.page}>{$t('contentNote.toPage')}</a></p>{/if}
  </article>
  {#if n.why}<p>{$t('contentNote.why')} <strong dir="auto">{n.why}</strong></p>{/if}
  {#if !n.scanned}<p>{$t('contentNote.reason')} <strong>{$t(`report.content.reason.${n.reason}`)}</strong></p>{/if}

  {#each n.talk as said, i (i)}
    <blockquote class:mine={said.mine}>
      <cite>{said.mine ? $t('contentNote.youSaid') : $t('contentNote.weSaid')} · {day(said.at)}</cite>
      <p class="words" dir="auto">{said.words}</p>
    </blockquote>
  {/each}

  {#if form?.sent}
    <p role="status"><strong>{$t('contentNote.sent')}</strong></p>
  {:else if n.mayAnswer}
    {#if n.answerUntil}<p>{$t('contentNote.until', { date: day(n.answerUntil) })}</p>{/if}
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
      <label>
        <span>{$t('contentNote.label')}</span>
        <small>{$t('contentNote.hint')}</small>
        <textarea name="words" rows="5" maxlength="3000" value={form && 'words' in form ? String(form.words) : ''}></textarea>
      </label>
      <p class="problem" role="alert">{form?.problem ? $t(`contentNote.problem.${form.problem}`) : ''}</p>
      <button disabled={busy}>{$t('contentNote.send')}</button>
    </form>
  {/if}
  <p class="small">{$t('contentNote.private')}</p>
</section>

<style>
  .note {
    display: grid;
    gap: 1rem;
    max-width: 44rem;
    margin: 0 auto;
    padding: 2rem 1rem 8rem;
    color: var(--text);
  }
  h1,
  h2 {
    margin: 0;
    color: var(--gold);
    font-weight: 700;
  }
  h1 {
    font-size: 1.6rem;
  }
  h2 {
    font-size: 1.2rem;
  }
  a {
    text-decoration: underline;
  }
  article,
  blockquote {
    margin: 0;
    padding: 0.9rem 1rem;
    border: 1px solid var(--gold);
    border-radius: 0.75rem;
  }
  blockquote.mine {
    margin-inline-start: 2rem;
  }
  cite,
  small,
  .small {
    font-size: 0.85rem;
    font-style: normal;
  }
  .words {
    margin: 0.5rem 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  form,
  label {
    display: grid;
    gap: 0.5rem;
  }
  textarea {
    width: 100%;
    padding: 0.6rem 0.75rem;
    color: inherit;
    background: transparent;
    border: 1px solid var(--gold);
    border-radius: 0.6rem;
  }
  button {
    justify-self: start;
    min-height: 2.75rem;
    padding: 0.5rem 1.4rem;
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
