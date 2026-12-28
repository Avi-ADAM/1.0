<script lang="ts">
  /**
   * A report about content: what, why, and words if there are any (PLAN_REPORTS §5.1). The
   * thing was pointed at, or is chosen here from the list of what is on the page.
   */
  import { page } from '$app/state';
  import { locale, t } from '$lib/translations';
  import { pathPattern } from '$lib/report/scrub';
  import { sendContentReport } from '$lib/report/send';
  import { report, startPicking, type PickedTarget } from '$lib/report/state.svelte';
  import { targetsOnPage } from '$lib/report/onPage';
  import { REASONS, type ReportReason } from '$lib/report/targets';

  let { signedIn = false, onsent }: { signedIn?: boolean; onsent: (number: string) => void } = $props();

  const list = targetsOnPage();
  const key = (p: PickedTarget) => `${p.type}:${p.id}`;
  let chosen = $state<string>('');
  let reason = $state<ReportReason | ''>('');
  let words = $state('');
  let inImage = $state(false);
  let replyMe = $state(false);
  let sending = $state(false);
  let problem = $state<'' | 'needItem' | 'needReason' | 'needWords' | 'tooMany' | 'notThere' | 'failed'>('');

  const target = $derived(report.picked ?? list.find((p) => key(p) === chosen) ?? null);
  /** Chosen as "not in the list", or there was no list. */
  const elsewhere = $derived(!report.picked && (chosen === 'elsewhere' || !list.length));

  async function send(e: SubmitEvent) {
    e.preventDefault();
    problem = '';
    if (!target && !elsewhere) return void (problem = 'needItem');
    if (!reason) return void (problem = 'needReason');
    if (elsewhere && !words.trim()) return void (problem = 'needWords');
    sending = true;
    const answer = await sendContentReport({
      ...(target ? { type: target.type, id: target.id } : {}),
      reason,
      words: words.trim(),
      inImage,
      page: pathPattern(page.url.pathname),
      lang: $locale,
      ...(signedIn ? { reply: replyMe } : {})
    });
    sending = false;
    if (answer.ok === true) onsent(answer.number);
    else problem = answer.why;
  }
</script>

<form onsubmit={send} novalidate>
  {#if report.picked}
    <div class="item">
      <strong dir="auto">{report.picked.name || `#${report.picked.id}`}</strong>
      <small>{$t(`report.content.type.${report.picked.type}`)}</small>
      {#if list.length > 1}
        <button type="button" class="link" onclick={startPicking}>{$t('report.content.other')}</button>
      {/if}
    </div>
  {:else if list.length}
    <fieldset>
      <legend>{$t('report.content.which')}</legend>
      <div class="options">
        {#each list as p (key(p))}
          <label class="check">
            <input type="radio" name="report-item" value={key(p)} bind:group={chosen} />
            <span><bdi>{p.name || `#${p.id}`}</bdi> <small>{$t(`report.content.type.${p.type}`)}</small></span>
          </label>
        {/each}
        <label class="check">
          <input type="radio" name="report-item" value="elsewhere" bind:group={chosen} />
          <span>{$t('report.content.notListed')}</span>
        </label>
      </div>
    </fieldset>
  {/if}

  <fieldset>
    <legend>{$t('report.content.why')}</legend>
    {#each REASONS as r (r)}
      <label class="check">
        <input type="radio" name="report-reason" value={r} bind:group={reason} />
        <span>{$t(`report.content.reason.${r}`)}</span>
      </label>
    {/each}
  </fieldset>
  {#if reason === 'danger'}<p class="now" role="status">{$t('report.content.dangerNote')}</p>{/if}

  <label class="check">
    <input type="checkbox" bind:checked={inImage} />
    <span>{$t('report.content.inImage')}</span>
  </label>
  <label>
    <span>
      {elsewhere ? $t('report.content.whereLabel') : $t('report.content.wordsLabel')}
      {#if !elsewhere}<small>{$t('report.dialog.optional')}</small>{/if}
    </span>
    <textarea bind:value={words} rows="3" maxlength="4000"></textarea>
  </label>
  {#if signedIn}
    <label class="check">
      <input type="checkbox" bind:checked={replyMe} />
      <span>{$t('report.content.replyMe')}</span>
    </label>
  {/if}

  <p class="note">{$t('report.content.note')}</p>
  <p class="problem" role="alert">
    {#if problem}{problem === 'tooMany' || problem === 'failed' ? $t(`report.dialog.${problem}`) : $t(`report.content.${problem}`)}{/if}
  </p>
  <button type="submit" class="primary" disabled={sending}>
    {sending ? $t('report.dialog.sending') : $t('report.dialog.send')}
  </button>
</form>

<style>
  form,
  fieldset,
  label {
    display: grid;
    gap: 0.35rem;
    min-width: 0;
  }
  form {
    gap: 1rem;
  }
  fieldset {
    padding: 0;
    border: 0;
  }
  legend {
    margin-bottom: 0.25rem;
    font-weight: 700;
  }
  .options {
    max-height: 14rem;
    padding-inline: 0.75rem;
    overflow: auto;
    border: 1px solid var(--surface-line, rgb(255 255 255 / 12%));
    border-radius: 0.6rem;
  }
  .item {
    display: grid;
    gap: 0.2rem;
    padding: 0.6rem 0.9rem;
    border-inline-start: 3px solid #68b7ff;
    overflow-wrap: anywhere;
  }
  .link {
    justify-self: start;
    min-height: 2.75rem;
    text-decoration: underline;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 2.75rem;
  }
  .check span {
    overflow-wrap: anywhere;
  }
  .check input {
    width: 1.2rem;
    height: 1.2rem;
    flex: none;
  }
  small,
  .note {
    color: var(--surface-muted, #a89a86);
    font-size: 0.82rem;
  }
  .now,
  .problem {
    font-weight: 700;
  }
  textarea {
    width: 100%;
    padding: 0.6rem 0.75rem;
    color: inherit;
    background: transparent;
    border: 1px solid var(--surface-muted, #a89a86);
    border-radius: 0.6rem;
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
  textarea:focus-visible,
  input:focus-visible {
    outline: 3px solid #68b7ff;
    outline-offset: 2px;
  }
</style>
