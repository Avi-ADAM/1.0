<script lang="ts">
  /**
   * The report window (docs/inprogress/PLAN_REPORTS.md §3, §4.4). What is attached is built once,
   * when it opens, and the same object is shown and sent.
   */
  import { onMount } from 'svelte';
  import { Bug, Flag, Lightbulb, X } from '@lucide/svelte';
  import { locale, t } from '$lib/translations';
  import { page } from '$app/state';
  import { closeReport, report } from '$lib/report/state.svelte';
  import { snapshot } from '$lib/report/trail';
  import { describeEvent } from '$lib/report/context';
  import { pathPattern } from '$lib/report/scrub';
  import { sendReport } from '$lib/report/send';
  import { startContentReport } from '$lib/report/onPage';
  import ContentForm from './ContentForm.svelte';

  let { signedIn = false, contentReports = false }: { signedIn?: boolean; contentReports?: boolean } = $props();

  let dialog = $state<HTMLDialogElement>();
  let words = $state('');
  let attach = $state(true);
  let replyMe = $state(false);
  let email = $state('');
  let sending = $state(false);
  let problem = $state<'' | 'emailInvalid' | 'needWords' | 'tooMany' | 'failed'>('');
  let sent = $state<{ number: string | null } | null>(null);

  const context = snapshot({ lang: $locale, app: import.meta.env.VITE_TAURI ? 'app' : 'web' });
  const kind = $derived(
    report.open === 'idea' || report.open === 'bug' || (report.open === 'content' && contentReports) ? report.open : 'menu'
  );
  const attached = $derived(kind === 'bug' && attach && context ? context : null);

  onMount(() => dialog?.showModal());

  async function send(e: SubmitEvent) {
    e.preventDefault();
    const reply = email.trim();
    problem = '';
    if (!signedIn && reply && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reply)) return void (problem = 'emailInvalid');
    if (!words.trim() && !attached) return void (problem = 'needWords');
    sending = true;
    const answer = await sendReport({
      type: kind === 'idea' ? 'feature' : 'bug',
      description: words.trim(),
      // The address without its query; a page whose address is a key is sent as its pattern.
      page: pathPattern(page.url.pathname),
      lang: $locale,
      ...(attached ? { context: attached } : {}),
      ...(signedIn ? { reply: replyMe } : reply ? { userEmail: reply } : {})
    });
    sending = false;
    if (answer.ok === true) sent = { number: answer.number };
    else problem = answer.tooMany ? 'tooMany' : 'failed';
  }
</script>

<dialog
  bind:this={dialog}
  class="report"
  aria-labelledby="report-title"
  onclose={closeReport}
  onclick={(e) => e.target === dialog && !words && dialog?.close()}
>
  <div class="panel">
    <header>
      <h2 id="report-title">
        {sent ? $t('report.dialog.sentTitle') : kind === 'content' ? $t('report.content.title') : $t(`report.dialog.${kind}Title`)}
      </h2>
      <button type="button" class="icon" aria-label={$t('report.dialog.close')} onclick={() => dialog?.close()}>
        <X size={20} aria-hidden="true" />
      </button>
    </header>

    {#if sent}
      <div role="status">
        {#if sent.number}<p class="number">{$t('report.dialog.sentNumber', { number: sent.number })}</p>{/if}
        <p>{kind === 'content' ? $t('report.content.sentBody') : $t('report.dialog.sentBody')}</p>
      </div>
      <button type="button" class="primary" onclick={() => dialog?.close()}>{$t('report.dialog.done')}</button>
    {:else if kind === 'menu'}
      <div class="choices">
        <button type="button" onclick={() => (report.open = 'bug')}>
          <Bug size={22} aria-hidden="true" />{$t('report.bot.bug')}
        </button>
        <button type="button" onclick={() => (report.open = 'idea')}>
          <Lightbulb size={22} aria-hidden="true" />{$t('report.bot.idea')}
        </button>
        {#if contentReports}
          <button type="button" onclick={startContentReport}>
            <Flag size={22} aria-hidden="true" />{$t('report.bot.content')}
          </button>
        {/if}
      </div>
    {:else if kind === 'content'}
      <ContentForm {signedIn} onsent={(number) => (sent = { number })} />
    {:else}
      <form onsubmit={send} novalidate>
        <label>
          <span>
            {kind === 'bug' ? $t('report.dialog.whatLabel') : $t('report.dialog.ideaLabel')}
            {#if attached}<small>{$t('report.dialog.optional')}</small>{/if}
          </span>
          <textarea bind:value={words} rows="4" maxlength="4000"></textarea>
        </label>

        {#if kind === 'bug' && context}
          <label class="check">
            <input type="checkbox" bind:checked={attach} />
            <span>{$t('report.dialog.attach')}</span>
          </label>
          {#if attach}
            <details>
              <summary>{$t('report.dialog.preview', { count: context.events.length })}</summary>
              {#if context.events.length}
                <ol dir="ltr">
                  {#each context.events as e, i (i)}
                    <li><time>-{e.ago}s</time> {describeEvent(e)}</li>
                  {/each}
                </ol>
              {:else}
                <p>{$t('report.dialog.empty')}</p>
              {/if}
              <p class="env" dir="ltr">{Object.entries(context.env).map(([k, v]) => `${k}: ${v}`).join(' · ')}</p>
            </details>
            <p class="note">{$t('report.dialog.attachNote')}</p>
          {/if}
        {/if}

        {#if signedIn}
          <label class="check">
            <input type="checkbox" bind:checked={replyMe} />
            <span>{$t('report.dialog.replyMe')}</span>
          </label>
        {:else}
          <label>
            <span>{$t('report.dialog.replyGuest')}</span>
            <input
              type="email"
              dir="ltr"
              autocomplete="email"
              bind:value={email}
              aria-label={$t('report.dialog.emailLabel')}
              aria-invalid={problem === 'emailInvalid'}
            />
          </label>
        {/if}

        <p class="problem" role="alert">{problem ? $t(`report.dialog.${problem}`) : ''}</p>
        <button type="submit" class="primary" disabled={sending}>
          {sending ? $t('report.dialog.sending') : $t('report.dialog.send')}
        </button>
      </form>
    {/if}
  </div>
</dialog>

<style>
  .report {
    position: fixed;
    inset: 0;
    width: min(30rem, calc(100vw - 2rem));
    max-height: min(90dvh, 46rem);
    margin: auto;
    padding: 0;
    overflow: auto;
    color: var(--surface-ink, #f4ecd6);
    background: var(--surface, #171512);
    border: 1px solid var(--surface-line, rgb(255 255 255 / 12%));
    border-radius: 1.25rem;
    text-align: start;
  }
  .report::backdrop {
    background: rgb(7 8 14 / 60%);
  }
  .panel,
  form {
    display: grid;
    gap: 1rem;
  }
  .panel {
    padding: 1.25rem;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
  h2 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 700;
  }
  .number {
    font-weight: 700;
  }
  .icon {
    display: inline-grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border-radius: 50%;
  }
  .choices {
    display: grid;
    gap: 0.75rem;
  }
  .choices button {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 3.25rem;
    padding: 0.75rem 1rem;
    border: 1px solid var(--surface-line, rgb(255 255 255 / 12%));
    border-radius: 0.9rem;
    text-align: start;
  }
  label {
    display: grid;
    gap: 0.35rem;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 2.75rem;
  }
  .check input {
    width: 1.2rem;
    height: 1.2rem;
    flex: none;
  }
  small,
  .note,
  .env,
  summary,
  time {
    color: var(--surface-muted, #a89a86);
    font-size: 0.82rem;
  }
  textarea,
  input[type='email'] {
    width: 100%;
    padding: 0.6rem 0.75rem;
    color: inherit;
    background: transparent;
    border: 1px solid var(--surface-muted, #a89a86);
    border-radius: 0.6rem;
  }
  summary {
    min-height: 2rem;
    cursor: pointer;
  }
  ol {
    max-height: 12rem;
    margin: 0.5rem 0;
    padding: 0.5rem;
    overflow: auto;
    border: 1px solid var(--surface-line, rgb(255 255 255 / 12%));
    border-radius: 0.6rem;
    font:
      0.75rem/1.5 ui-monospace,
      monospace;
    text-align: start;
    overflow-wrap: anywhere;
  }
  .problem:empty {
    display: none;
  }
  .problem {
    font-weight: 700;
  }
  .primary {
    min-height: 2.75rem;
    padding: 0.6rem 1.25rem;
    color: var(--gold, #ffffff);
    background: var(--barbi-pink, #b80069);
    border-radius: 0.75rem;
    font-weight: 700;
  }
  .primary:disabled {
    opacity: 0.6;
  }
  button:focus-visible,
  summary:focus-visible,
  textarea:focus-visible,
  input:focus-visible {
    outline: 3px solid #68b7ff;
    outline-offset: 2px;
  }
</style>
