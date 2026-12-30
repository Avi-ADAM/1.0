<script lang="ts">
  /**
   * The room a version is written in. The fields are the caller's; around them: what
   * is negotiated and until when, every version so far, and one bar that says what
   * is about to be sent. Lives in a `.nego-studio` dialog (app.postcss).
   */
  import type { Snippet } from 'svelte';
  import { locale, t } from '$lib/translations';
  import { intlOf } from '$lib/i18n/locales.js';
  import { secondsLeft } from '$lib/stores/clock.svelte';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import type { NegoVersion, TermField, Terms } from '$lib/nego/versions';
  import VersionThread from './VersionThread.svelte';

  type Props = {
    kicker: string;
    title: string;
    /** When the version on the table is accepted by silence, if it is. */
    deadline?: string | null;
    versions: NegoVersion[];
    fields: TermField[];
    draft: Terms;
    projectId?: string | number | null;
    /** How many terms differ from the version on the table. */
    changes: number;
    /** What happens once it is sent. */
    note: string;
    sendLabel: string;
    /** A version that changes nothing is not a version, where the caller says so. */
    needsChange?: boolean;
    sending?: boolean;
    /** Null where another version cannot be written here. */
    onsend: (() => void) | null;
    onadopt: (terms: Terms) => void;
    ontalk?: (() => void) | null;
    onDismiss?: (() => void) | null;
    /** Another answer, beside sending. */
    other?: { label: string; onclick: () => void } | null;
    children: Snippet;
  };
  let {
    kicker,
    title,
    deadline = null,
    versions,
    fields,
    draft,
    projectId = null,
    changes,
    note,
    sendLabel,
    needsChange = false,
    sending = false,
    onsend,
    onadopt,
    ontalk = null,
    onDismiss = null,
    other = null,
    children
  }: Props = $props();

  let view = $state<'write' | 'versions'>('write');
  let form: HTMLElement | undefined = $state();

  const closes = $derived.by(() => {
    const left = secondsLeft(deadline);
    if (!left) return '';
    const rtf = new Intl.RelativeTimeFormat(intlOf($locale), { numeric: 'auto' });
    const hours = left / 3600;
    const when =
      hours >= 36
        ? rtf.format(Math.round(hours / 24), 'day')
        : hours >= 1
          ? rtf.format(Math.round(hours), 'hour')
          : rtf.format(Math.max(1, Math.round(left / 60)), 'minute');
    return $t('nego.v.closes', { when });
  });

  function adopt(terms: Terms) {
    onadopt(terms);
    view = 'write';
    form?.scrollTo?.({ top: 0 });
  }
</script>

<div class="nego-ui studio" data-view={view}>
  <header>
    <div class="titles">
      <p class="kicker" dir="auto">{kicker}</p>
      <h2 dir="auto">{title}</h2>
      {#if closes}<p class="closes"><EntityIcon kind="waiting" size={14} />{closes}</p>{/if}
    </div>
    {#if onDismiss}
      <button type="button" class="close" onclick={onDismiss} aria-label={$t('common.close')}>✕</button>
    {/if}
  </header>

  <div class="tabs" role="group" aria-label={$t('nego.v.compare')}>
    <button type="button" aria-pressed={view === 'write'} onclick={() => (view = 'write')}>{$t('nego.v.yours')}</button>
    <button type="button" aria-pressed={view === 'versions'} onclick={() => (view = 'versions')}>
      {$t('nego.v.versions', { count: versions.length })}
    </button>
  </div>

  <div class="columns">
    <div class="form" bind:this={form}>{@render children()}</div>
    <aside>
      <h3>{$t('nego.v.thread')}</h3>
      <VersionThread {versions} {fields} {draft} {projectId} onadopt={adopt} />
    </aside>
  </div>

  <footer>
    <p class="sum" aria-live="polite">
      <strong>{changes ? $t('nego.v.changes', { count: changes }) : $t('nego.v.noChanges')}</strong>
      {#if changes || !needsChange}<span>{note}</span>{/if}
    </p>
    {#if ontalk}
      <button type="button" class="talk" onclick={ontalk}>
        <EntityIcon kind="chat" size={17} />{$t('nego.v.talk')}
      </button>
    {/if}
    {#if other}<button type="button" class="talk" disabled={sending} onclick={other.onclick}>{other.label}</button>{/if}
    {#if onsend}
      <button type="button" class="send" disabled={sending || (needsChange && !changes)} onclick={onsend}>
        {sending ? $t('nego.v.sending') : sendLabel}
      </button>
    {/if}
  </footer>
</div>

<style>
  .studio {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: var(--surface, #fff);
  }
  header {
    flex: none;
    display: flex;
    align-items: flex-start;
    gap: 16px;
    padding: 20px 24px 16px;
    border-bottom: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
  }
  .titles {
    flex: 1;
    min-width: 0;
  }
  /* As wide as its words, so a name in another direction still starts where the page does. */
  .kicker,
  h2 {
    width: fit-content;
    max-width: 100%;
  }
  .kicker {
    margin: 0;
    font-size: 0.9rem;
    color: var(--surface-muted, #6b6156);
  }
  h2 {
    margin: 2px 0 0;
    font-size: 1.6rem;
    font-weight: 700;
    line-height: 1.2;
    text-wrap: balance;
    overflow-wrap: anywhere;
    color: var(--surface-ink, #2b2620);
  }
  .closes {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 8px 0 0;
    font-size: 0.9rem;
    color: var(--surface-muted, #6b6156);
  }
  .close {
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    font-size: 1.05rem;
    line-height: 1;
    color: var(--surface-ink, #2b2620);
    background: var(--surface-2, #f7f5ef);
  }
  .close:hover {
    color: var(--surface-accent, #b80069);
  }
  .tabs {
    display: none;
  }
  .columns {
    flex: 1 1 auto;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(300px, 380px);
  }
  .form,
  aside {
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--nego-stitch) transparent;
    padding: 20px 24px 28px;
  }
  .form {
    display: flex;
    flex-direction: column;
    gap: 26px;
  }
  .form > :global(*) {
    flex: none;
  }
  aside {
    border-inline-start: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
  }
  aside h3 {
    margin: 0 0 16px;
    font-size: 1.05rem;
    font-weight: 700;
    color: var(--surface-ink, #2b2620);
  }
  footer {
    flex: none;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 24px;
    border-top: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
  }
  .sum {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.4;
    color: var(--surface-muted, #6b6156);
  }
  .sum strong {
    font-size: 1rem;
    font-weight: 700;
    color: var(--surface-ink, #2b2620);
  }
  .talk,
  .send {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 48px;
    padding: 0 20px;
    border-radius: 14px;
    font-size: 1rem;
    font-weight: 600;
  }
  .talk {
    border: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
    color: var(--surface-ink, #2b2620);
  }
  .talk:hover {
    border-color: var(--surface-accent, #b80069);
  }
  .send {
    background: var(--barbi-pink);
    color: #fff;
  }
  .send:hover:not(:disabled) {
    filter: brightness(1.12);
  }
  .send:disabled {
    background: var(--surface-2, #f7f5ef);
    color: var(--surface-muted, #6b6156);
    cursor: default;
  }
  button:focus-visible {
    outline: 2px solid var(--surface-accent, #b80069);
    outline-offset: 2px;
  }
  @media (max-width: 860px) {
    header {
      padding: 16px 16px 12px;
      border-bottom: 0;
    }
    h2 {
      font-size: 1.35rem;
    }
    .tabs {
      flex: none;
      display: flex;
      gap: 4px;
      margin: 0 16px 8px;
      padding: 4px;
      border-radius: 14px;
      background: var(--surface-2, #f7f5ef);
    }
    .tabs button {
      flex: 1;
      min-height: 42px;
      border-radius: 11px;
      font-size: 0.98rem;
      font-weight: 500;
      color: var(--surface-ink, #2b2620);
    }
    .tabs button[aria-pressed='true'] {
      background: var(--surface, #fff);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);
    }
    .columns {
      grid-template-columns: minmax(0, 1fr);
    }
    .form,
    aside {
      padding: 12px 16px 24px;
    }
    aside {
      border: 0;
    }
    aside h3 {
      display: none;
    }
    [data-view='write'] aside,
    [data-view='versions'] .form {
      display: none;
    }
    footer {
      flex-wrap: wrap;
      gap: 10px;
      padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
    }
    .sum {
      flex-basis: 100%;
    }
    .talk,
    .send {
      flex: 1 1 0;
      padding: 0 12px;
    }
    .send {
      flex-grow: 1.6;
    }
  }
</style>
