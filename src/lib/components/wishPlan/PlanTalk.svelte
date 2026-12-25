<script lang="ts">
  /**
   * The conversation beside one row. Unlike an offer it needs nobody's yes, so the form
   * says who reads it before anything is written.
   */
  import { untrack } from 'svelte';
  import { t, locale } from '$lib/translations';
  import { intlLocale } from '$lib/money/format.js';
  import type { TalkView } from '$lib/wishPlan/view.js';

  interface Props {
    talk: TalkView[];
    me: string;
    draft?: string;
    busy: boolean;
    /** Resolves to an error key, or null when it was sent. */
    onsay: (m: { text: string; name: string; website: string }) => Promise<string | null>;
    /** The owner may take a message off the page. */
    onremove?: (id: string) => void;
    onclose: () => void;
  }
  let { talk, me, draft = '', busy, onsay, onremove, onclose }: Props = $props();

  let text = $state(untrack(() => draft));
  let name = $state(untrack(() => me));
  let website = $state('');
  let error = $state('');

  const when = (iso: string) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleString(intlLocale($locale), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  async function send(e: SubmitEvent) {
    e.preventDefault();
    const failed = await onsay({ text, name, website });
    error = failed ? $t(`wishPlan.err.${failed}`) : '';
    if (!failed) text = '';
  }
</script>

<div class="talk">
  {#if talk.length}
    <ol aria-live="polite">
      {#each talk as m (m.id)}
        <li>
          <p class="who">
            <strong dir="auto">{m.name}</strong>
            {#if m.by}<span>{$t(`wishPlan.talk.${m.by}`)}</span>{/if}
            <time datetime={m.at}>{when(m.at)}</time>
            {#if onremove}<button type="button" class="link-btn" disabled={busy} onclick={() => onremove(m.id)}>{$t('wishPlan.talk.remove')}</button>{/if}
          </p>
          <p class="words" dir="auto">{m.text}</p>
        </li>
      {/each}
    </ol>
  {/if}
  <form onsubmit={send}>
    <label><span>{$t('wishPlan.talk.label')}</span><textarea rows="2" dir="auto" maxlength="500" required bind:value={text}></textarea></label>
    <label><span>{$t('wishPlan.form.name')}</span><input dir="auto" autocomplete="given-name" maxlength="40" required bind:value={name} /></label>
    <p class="who">{$t('wishPlan.talk.public')}</p>
    <!-- Left empty by people; filled by the scripts that fill everything. -->
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" bind:value={website} />
    {#if error}<p class="warn" role="alert">{error}</p>{/if}
    <div class="row">
      <button class="btn small" disabled={busy}>{$t('wishPlan.talk.send')}</button>
      <button type="button" class="link-btn" onclick={onclose}>{$t('wishPlan.ask.close')}</button>
    </div>
  </form>
</div>

<style>
  .talk {
    margin-top: 0.9rem;
    padding: 0.9rem 1rem 1rem;
    border-radius: 14px;
    background: var(--wash);
  }
  ol {
    display: grid;
    gap: 0.8rem;
    margin: 0 0 1rem;
    padding: 0;
    list-style: none;
  }
  p {
    margin: 0;
  }
  .who {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 0.7rem;
    font-size: 0.92rem;
    color: var(--ink-soft);
  }
  .who strong {
    color: var(--ink);
  }
  .words {
    overflow-wrap: anywhere;
  }
  .warn {
    margin: 0.3rem 0 0.5rem;
    color: var(--rose);
    font-weight: 600;
  }
  .hp {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }
</style>
