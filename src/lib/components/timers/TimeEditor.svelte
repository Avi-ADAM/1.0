<script lang="ts">
  /**
   * The one time editor.
   *
   * Every surface that lets a member correct logged hours renders this: the
   * timer dialog, the global editor opened from anywhere via `openTimeEditor`,
   * and the card the chat bot promises. Before this there were two separate
   * implementations that disagreed about what a valid interval is, and the
   * chat's one was never actually rendered.
   *
   * It owns the list it shows, writes through `updateTimer` and pushes the
   * result into the `timers` store so every open view of the same mission
   * follows along.
   */
  import { untrack } from 'svelte';
  import { toast } from 'svelte-sonner';
  import { t, isRtl, locale } from '$lib/translations';
  import { page } from '$app/state';
  import { updateTimer } from '$lib/func/timers.js';
  import {
    timers as timersStore,
    updateTimers,
    lockTimerForEdit,
    unlockTimerForEdit
  } from '$lib/stores/timers';
  import {
    formatDuration,
    intervalMs,
    isRunning,
    sortIntervals,
    suggestNewInterval,
    toPersistable,
    totalHours,
    validateInterval,
    type Interval
  } from '$lib/timers/intervals';
  import { stopMissionTimer } from '$lib/timers/timerControls.js';
  import { clockOf, wasAutoStopped } from '$lib/timers/forgotten';
  import ForgottenTimerNote from './ForgottenTimerNote.svelte';

  let {
    missionId,
    missionName = '',
    timerId,
    projectId = '',
    intervals: seed = [],
    /** Called after every successful write with the new list. */
    onChanged = undefined,
    /** Chat/card context: tighter spacing, no page-level chrome. */
    compact = false
  }: {
    missionId: string | number;
    missionName?: string;
    timerId: string | number;
    projectId?: string | number;
    intervals?: Interval[];
    onChanged?: (intervals: Interval[]) => void;
    compact?: boolean;
  } = $props();

  // ── The list being edited ────────────────────────────────────────────────
  // Seeded from the caller. While a row is being edited only a different timer
  // re-seeds it — a socket refresh would yank the row out from under the member.
  // Otherwise the list follows the store: a timer that stopped by itself while
  // the editor was open must not be written back as still running.
  let rows = $state<Interval[]>([]);
  let seededFor = $state<string | null>(null);

  $effect(() => {
    const id = String(timerId ?? '');
    const incoming = seed ?? [];
    untrack(() => {
      if (id !== seededFor) {
        rows = sortIntervals(incoming);
        seededFor = id;
        editingIdx = -1;
      } else if (editingIdx === -1 && !saving) {
        const next = sortIntervals(incoming);
        if (JSON.stringify(toPersistable(next)) === JSON.stringify(toPersistable(rows))) return;
        rows = next;
        confirmDeleteIdx = -1;
      }
    });
  });

  let editingIdx = $state(-1);
  let editStart = $state('');
  let editStop = $state('');
  let errorKey = $state('');
  let saving = $state(false);
  let savedIdx = $state(-1);
  let confirmDeleteIdx = $state(-1);

  const total = $derived(totalHours(rows));
  /** The live store row — absent when the editor was opened from a chat card alone. */
  const entry = $derived($timersStore.find((x: any) => String(x.mId) === String(missionId)) ?? null);
  const clock = $derived(clockOf(entry?.attributes?.activeTimer?.data?.attributes));
  const dateLocale = $derived($locale === 'he' ? 'he-IL' : $locale || 'en');

  function toInput(iso: string) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }

  function display(iso: string) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '-';
    return d.toLocaleString(dateLocale, {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }

  function startEdit(i: number) {
    if (isRunning(rows[i])) return;
    errorKey = '';
    confirmDeleteIdx = -1;
    editingIdx = i;
    editStart = toInput(rows[i].start);
    editStop = rows[i].stop ? toInput(rows[i].stop as string) : '';
    lockTimerForEdit(missionId);
  }

  /**
   * "I finished a while ago": stop the timer and go straight to its end time.
   * After a timer stopped by itself there is nothing to stop, only to correct.
   */
  async function fixEnd() {
    errorKey = '';
    if (rows.some(isRunning)) {
      if (!entry || saving) return;
      saving = true;
      try {
        if (!(await stopMissionTimer(entry, page.data?.uid ?? ''))) {
          errorKey = 'editorError';
          return;
        }
        rows = sortIntervals(entry?.attributes?.activeTimer?.data?.attributes?.timers ?? []);
      } finally {
        saving = false;
      }
      startEdit(rows.length - 1);
      return;
    }
    const i = rows.findIndex((r) => wasAutoStopped(r, clock));
    if (i > -1) startEdit(i);
  }

  function cancelEdit() {
    // A row added but never saved leaves nothing behind.
    if (editingIdx > -1 && rows[editingIdx]?.isNew) {
      rows = rows.filter((_, i) => i !== editingIdx);
    }
    editingIdx = -1;
    errorKey = '';
    unlockTimerForEdit(missionId, { refresh: true });
  }

  /**
   * A row still open here may have been closed since, while another row was being
   * edited: an editor left open all night outlives the timer it was opened on.
   */
  function withStoredEnds(list: Interval[]): Interval[] {
    const stored: Interval[] = entry?.attributes?.activeTimer?.data?.attributes?.timers ?? [];
    const at = (iso: string) => new Date(iso).getTime();
    return list.map((r) =>
      isRunning(r) ? { ...r, stop: stored.find((s) => s.stop && at(s.start) === at(r.start))?.stop ?? r.stop } : r
    );
  }

  /** Writes the whole list; returns true when the server took it. */
  async function persist(list: Interval[]): Promise<boolean> {
    const next = withStoredEnds(list);
    saving = true;
    try {
      const result = await updateTimer(
        { id: timerId, attributes: { timers: toPersistable(next) } },
        'intervals',
        { intervals: next },
        fetch,
        String(projectId ?? ''),
        page.data?.uid ?? ''
      );
      if (!result) {
        errorKey = 'editorError';
        return false;
      }

      rows = sortIntervals(next);
      // Keep every other view of this mission in step.
      updateTimers(
        $timersStore.map((entry: any) =>
          String(entry.mId) === String(missionId) && entry?.attributes?.activeTimer?.data
            ? {
                ...entry,
                attributes: {
                  ...entry.attributes,
                  activeTimer: {
                    ...entry.attributes.activeTimer,
                    data: {
                      ...entry.attributes.activeTimer.data,
                      attributes: {
                        ...entry.attributes.activeTimer.data.attributes,
                        timers: toPersistable(rows),
                        totalHours: totalHours(rows)
                      }
                    }
                  }
                }
              }
            : entry
        )
      );
      onChanged?.(rows);
      return true;
    } catch (e) {
      console.error('[TimeEditor] update failed', e);
      errorKey = 'editorError';
      return false;
    } finally {
      saving = false;
    }
  }

  async function saveEdit(i: number) {
    errorKey = '';
    const start = editStart ? new Date(editStart).toISOString() : '';
    const stop = editStop ? new Date(editStop).toISOString() : null;
    if (!start) {
      errorKey = 'editorEndBeforeStart';
      return;
    }

    const next = rows.map((row, idx) => (idx === i ? { start, stop } : row));
    const problem = validateInterval({ start, stop }, next, i);
    if (problem) {
      errorKey = problem;
      return;
    }

    if (await persist(next)) {
      editingIdx = -1;
      savedIdx = rows.findIndex((r) => r.start === start);
      setTimeout(() => (savedIdx = -1), 2000);
      unlockTimerForEdit(missionId, { refresh: true });
      toast.success($t('timers.editorSaved'));
    }
  }

  async function deleteRow(i: number) {
    errorKey = '';
    confirmDeleteIdx = -1;
    lockTimerForEdit(missionId);
    const next = rows.filter((_, idx) => idx !== i);
    if (await persist(next)) {
      toast.success($t('timers.editorSaved'));
    }
    unlockTimerForEdit(missionId, { refresh: true });
  }

  /** Adds a row prefilled with a free hour and drops straight into editing it. */
  function addRow() {
    errorKey = '';
    const slot = suggestNewInterval(rows);
    rows = [...rows, { ...slot, isNew: true }];
    editingIdx = rows.length - 1;
    editStart = toInput(slot.start);
    editStop = toInput(slot.stop);
    lockTimerForEdit(missionId);
  }
</script>

<div class="te" class:te-compact={compact} dir={$isRtl ? 'rtl' : 'ltr'}>
  <header class="te-head">
    <div class="te-titles">
      <span class="te-title">{$t('timers.editorTitle')}</span>
      {#if missionName}
        <span class="te-mission">{missionName}</span>
      {/if}
    </div>
    <span class="te-total" title={$t('timers.editorTotal')}>
      {$t('timers.editorTotal')}: <strong>{formatDuration(total * 3_600_000)}</strong>
    </span>
  </header>

  <p class="te-hint">{$t('timers.editorHint')}</p>

  {#if editingIdx === -1}
    <ForgottenTimerNote timer={entry} onFix={fixEnd} />
  {/if}

  {#if rows.length === 0}
    <p class="te-empty">{$t('timers.editorEmpty')}</p>
  {:else}
    <ul class="te-list">
      {#each rows as row, i (row.start + '|' + (row.stop ?? 'run') + '|' + i)}
        {@const running = isRunning(row)}
        <li class="te-row" class:editing={editingIdx === i} class:saved={savedIdx === i}>
          {#if editingIdx === i}
            <div class="te-form">
              <label class="te-field">
                <span>{$t('timers.editorStart')}</span>
                <input type="datetime-local" bind:value={editStart} />
              </label>
              <label class="te-field">
                <span>{$t('timers.editorEnd')}</span>
                <input type="datetime-local" bind:value={editStop} min={editStart} />
              </label>
              {#if errorKey}
                <p class="te-error" role="alert">{$t(`timers.${errorKey}`)}</p>
              {/if}
              <div class="te-form-actions">
                <button type="button" class="te-btn te-primary" onclick={() => saveEdit(i)} disabled={saving}>
                  {saving ? '…' : $t('timers.editorSave')}
                </button>
                <button type="button" class="te-btn te-ghost" onclick={cancelEdit} disabled={saving}>
                  {$t('timers.editorCancel')}
                </button>
              </div>
            </div>
          {:else}
            <div class="te-when">
              <span class="te-time">{display(row.start)}</span>
              <span class="te-arrow" aria-hidden="true">→</span>
              <span class="te-time">
                {row.stop ? display(row.stop as string) : $t('timers.editorRunning')}
              </span>
              <span class="te-dur" class:running>{formatDuration(intervalMs(row))}</span>
            </div>

            <div class="te-row-actions">
              {#if running}
                {#if entry}
                  <button type="button" class="te-btn te-ghost" onclick={fixEnd} disabled={saving}>
                    {$t('timers.editorStopToFix')}
                  </button>
                {:else}
                  <span class="te-running-note">{$t('timers.editorRunningNote')}</span>
                {/if}
              {:else if confirmDeleteIdx === i}
                <span class="te-confirm">{$t('timers.editorDeleteConfirm')}</span>
                <button type="button" class="te-btn te-danger" onclick={() => deleteRow(i)} disabled={saving}>
                  {$t('timers.editorDelete')}
                </button>
                <button type="button" class="te-btn te-ghost" onclick={() => (confirmDeleteIdx = -1)}>
                  {$t('timers.editorCancel')}
                </button>
              {:else}
                <button
                  type="button"
                  class="te-icon"
                  onclick={() => startEdit(i)}
                  aria-label="{$t('timers.editorEdit')} - {display(row.start)}"
                  title={$t('timers.editorEdit')}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                    <path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
                  </svg>
                </button>
                <button
                  type="button"
                  class="te-icon te-icon-danger"
                  onclick={() => (confirmDeleteIdx = i)}
                  aria-label="{$t('timers.editorDelete')} - {display(row.start)}"
                  title={$t('timers.editorDelete')}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                    <path fill="currentColor" d="M19 4h-3.5l-1-1h-5l-1 1H5v2h14M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12z"/>
                  </svg>
                </button>
              {/if}
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}

  {#if errorKey && editingIdx === -1}
    <p class="te-error" role="alert">{$t(`timers.${errorKey}`)}</p>
  {/if}

  <div class="te-foot">
    <button type="button" class="te-btn te-add" onclick={addRow} disabled={saving || editingIdx > -1}>
      <span aria-hidden="true">＋</span> {$t('timers.editorAdd')}
    </button>
    <span class="te-note">{$t('timers.editorUnsavedHint')}</span>
  </div>
</div>

<style>
  .te {
    /* Every surface in the editor is one of three fills over its host, and the
       host is a dark glass panel in the personal theme. Naming them means the
       business theme can hand the whole editor a light ground in one block
       instead of chasing thirteen `rgba(255,255,255,…)` literals. */
    --te-line: rgba(255, 255, 255, 0.14);
    --te-fill: rgba(255, 255, 255, 0.06);
    --te-fill-2: rgba(255, 255, 255, 0.1);
    --te-fill-3: rgba(255, 255, 255, 0.12);
    --te-scheme: dark;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    color: inherit;
    font-size: 0.9rem;
  }

  .te-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.75rem;
    flex-wrap: wrap;
  }

  .te-titles {
    display: flex;
    flex-direction: column;
  }

  .te-title {
    font-weight: 700;
    font-size: 1.05rem;
  }

  .te-mission {
    font-size: 0.8rem;
    opacity: 0.75;
  }

  .te-total {
    font-size: 0.8rem;
    white-space: nowrap;
    opacity: 0.9;
  }

  .te-hint,
  .te-note {
    margin: 0;
    font-size: 0.75rem;
    opacity: 0.7;
    line-height: 1.4;
  }

  .te-empty {
    margin: 0;
    padding: 0.75rem;
    border: 1px dashed var(--te-line);
    border-radius: 8px;
    font-size: 0.85rem;
    opacity: 0.85;
    text-align: center;
  }

  .te-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    max-height: 46vh;
    overflow-y: auto;
  }

  .te-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    flex-wrap: wrap;
    padding: 0.5rem 0.65rem;
    border: 1px solid var(--te-line);
    border-radius: 8px;
    background: var(--te-fill);
  }

  .te-row.editing {
    background: var(--te-fill-2);
    border-color: rgba(212, 175, 55, 0.55);
  }

  .te-row.saved {
    border-color: #4ade80;
  }

  .te-when {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    flex-wrap: wrap;
  }

  .te-time {
    font-variant-numeric: tabular-nums;
    font-size: 0.85rem;
  }

  .te-arrow {
    opacity: 0.55;
  }

  .te-dur {
    font-size: 0.75rem;
    padding: 0.05rem 0.4rem;
    border-radius: 999px;
    background: rgba(62, 207, 178, 0.18);
    white-space: nowrap;
  }

  .te-dur.running {
    background: rgba(255, 51, 102, 0.22);
  }

  .te-row-actions {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    flex-wrap: wrap;
  }

  .te-running-note {
    font-size: 0.7rem;
    opacity: 0.75;
    max-width: 22ch;
  }

  .te-confirm {
    font-size: 0.75rem;
  }

  .te-form {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    width: 100%;
  }

  .te-field {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    font-size: 0.72rem;
    opacity: 0.85;
  }

  .te-field input {
    background: var(--te-fill-3);
    border: 1px solid var(--te-line);
    border-radius: 6px;
    color: inherit;
    padding: 0.3rem 0.45rem;
    font-size: 0.85rem;
    /* The native picker's own glyphs stay legible on the dark surfaces the
       editor sits on. */
    color-scheme: var(--te-scheme);
  }

  .te-form-actions {
    display: flex;
    gap: 0.4rem;
  }

  .te-btn {
    border: 1px solid transparent;
    border-radius: 6px;
    padding: 0.35rem 0.8rem;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
  }

  .te-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .te-primary {
    background: linear-gradient(to right, #4ade80, #3b82f6);
    color: #06121f;
  }

  .te-ghost {
    background: var(--te-fill-3);
    color: inherit;
    border-color: var(--te-line);
  }

  .te-danger {
    background: linear-gradient(to right, #f43f5e, #ef4444);
    color: #fff;
  }

  .te-add {
    background: var(--te-fill-2);
    border-color: var(--te-line);
    color: inherit;
  }

  .te-icon {
    background: transparent;
    border: 1px solid var(--te-line);
    border-radius: 6px;
    color: inherit;
    padding: 0.25rem 0.35rem;
    cursor: pointer;
    display: grid;
    place-items: center;
  }

  .te-icon:hover {
    background: var(--te-fill-3);
  }

  .te-icon-danger:hover {
    background: rgba(244, 63, 94, 0.22);
  }

  .te-error {
    margin: 0;
    font-size: 0.75rem;
    color: #ff8fa3;
  }

  .te-foot {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    flex-wrap: wrap;
    justify-content: space-between;
    border-top: 1px solid var(--te-line);
    padding-top: 0.5rem;
  }

  .te-compact {
    font-size: 0.82rem;
  }

  .te-compact .te-list {
    max-height: 34vh;
  }

  /* ── Business skin ──────────────────────────────────────────────────────
     The editor is drawn as glass over a dark host. In the business theme the
     host is a plain card, so the same three fills become ink-on-paper values
     off the surface tokens; the two gradient buttons flatten to the theme's
     one accent, because a "professional" look is mostly the absence of a
     second one. */
  :global(html.business) .te {
    --te-line: var(--surface-line);
    --te-fill: var(--surface-2);
    --te-fill-2: var(--surface-2);
    --te-fill-3: var(--surface);
    --te-scheme: light dark;
    color: var(--surface-ink);
  }
  :global(html.business) .te-dur {
    background: var(--surface-2);
    border: 1px solid var(--surface-line);
  }
  :global(html.business) .te-dur.running {
    background: transparent;
    border-color: var(--destructive);
    color: var(--destructive);
  }
  :global(html.business) .te-field input,
  :global(html.business) .te-ghost,
  :global(html.business) .te-add,
  :global(html.business) .te-icon {
    border-color: var(--input, var(--surface-line));
    color: var(--surface-ink);
  }
  :global(html.business) .te-primary {
    background: var(--barbi-pink);
    color: var(--gold);
  }
  :global(html.business) .te-danger {
    background: transparent;
    border-color: var(--destructive);
    color: var(--destructive);
  }
  :global(html.business) .te-error {
    color: var(--destructive);
  }
</style>
