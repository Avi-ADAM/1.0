<script>
  /**
   * BlockDates — the holder closes days on their own resource: the van is in the
   * garage from the 15th to the 17th. Nobody is asked, so it takes effect at once.
   *
   * It ends no loan. When the days chosen fall on one, the form says who has the
   * resource then, before anything is saved.
   */
  import { untrack } from 'svelte';
  import { t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import { covers, dayStart } from '$lib/me/activity.js';
  import { isBlocked } from '$lib/resources/ledgerView.js';

  /**
   * @typedef {Object} Props
   * @property {{ id: string, name: string }[]} resources
   * @property {import('$lib/resources/bookingView.js').BookingView[]} bookings
   * @property {string} userId
   * @property {string} chosen - the resource the calendar is showing, or ''
   * @property {string} day - `YYYY-MM-DD`, the first day to offer
   * @property {(from: string) => void} onSaved
   * @property {() => void} onClose
   */

  /** @type {Props} */
  let { resources, bookings, userId, chosen, day, onSaved, onClose } = $props();

  const uid = $props.id();
  let spId = $state(untrack(() => chosen || (resources.length === 1 ? resources[0].id : '')));
  let from = $state(untrack(() => day));
  let until = $state('');
  let note = $state('');
  let saving = $state(false);
  let failed = $state(false);

  /** The day after the last one: a range stops where the next day begins. @param {string} d */
  function dayAfter(d) {
    const last = dayStart(d);
    return new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1);
  }

  let backwards = $derived(Boolean(from && until && until < from));
  let ready = $derived(Boolean(spId && from && !backwards && !saving));
  let loan = $derived.by(() => {
    if (!spId || !from || backwards) return null;
    const start = dayStart(from).getTime();
    const end = until ? dayAfter(until).getTime() : Infinity;
    return bookings.find(
      (b) =>
        b.spId === spId &&
        !isBlocked(b) &&
        (b.status === 'active' || b.status === 'confirmed') &&
        b.counterparty.name &&
        covers(b, start, end)
    );
  });

  /** @param {SubmitEvent} event */
  async function save(event) {
    event.preventDefault();
    if (!ready) return;
    saving = true;
    failed = false;
    // The member's own midnight, which only this browser knows.
    const result = await executeAction(
      'blockResourceDates',
      {
        spId,
        userId,
        start: dayStart(from).toISOString(),
        ...(until ? { end: dayAfter(until).toISOString() } : {}),
        ...(note.trim() ? { note: note.trim() } : {})
      },
      { showErrorToast: false, skipUpdateStrategy: true }
    ).catch(() => null);
    saving = false;
    if (result?.success && result.data?.blocked) onSaved(from);
    else failed = true;
  }
</script>

<form class="block" onsubmit={save}>
  {#if resources.length > 1}
    <div class="field">
      <label for="{uid}-sp">{$t('me.month.block.resource')}</label>
      <select id="{uid}-sp" bind:value={spId} required>
        <option value="" disabled></option>
        {#each resources as r (r.id)}<option value={r.id}>{r.name}</option>{/each}
      </select>
    </div>
  {/if}
  <div class="field">
    <label for="{uid}-from">{$t('me.month.block.from')}</label>
    <input id="{uid}-from" type="date" bind:value={from} required />
  </div>
  <div class="field">
    <label for="{uid}-until">{$t('me.month.block.until')}</label>
    <input
      id="{uid}-until"
      type="date"
      bind:value={until}
      min={from}
      aria-invalid={backwards}
      aria-describedby="{uid}-until-hint"
    />
    <small id="{uid}-until-hint" class={{ wrong: backwards }}>
      {backwards ? $t('me.month.block.backwards') : $t('me.month.block.untilHint')}
    </small>
  </div>
  <div class="field wide">
    <label for="{uid}-note">{$t('me.month.block.note')}</label>
    <input id="{uid}-note" type="text" maxlength="200" bind:value={note} aria-describedby="{uid}-note-hint" dir="auto" />
    <small id="{uid}-note-hint">{$t('me.month.block.noteHint')}</small>
  </div>

  {#if loan}
    <p class="wide" role="status">{$t('me.month.block.loaned', { name: loan.counterparty.name })}</p>
  {/if}
  {#if failed}
    <p class="wide wrong" role="alert">{$t('me.month.block.failed')}</p>
  {/if}

  <div class="wide buttons">
    <button type="submit" class="save" disabled={!ready}>
      {saving ? $t('me.month.block.saving') : $t('me.month.block.save')}
    </button>
    <button type="button" class="close" onclick={onClose}>{$t('me.month.block.close')}</button>
  </div>
</form>

<style>
  .block {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
    align-items: start;
    gap: 0.9rem 1rem;
    margin-bottom: 1rem;
    padding: 1rem;
    border-radius: 12px;
    background: var(--surface-2);
    color: var(--surface-ink);
  }
  .wide {
    grid-column: 1 / -1;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }
  label {
    font-size: 0.875rem;
    font-weight: 600;
  }
  input,
  select {
    width: 100%;
    min-height: 2.75rem;
    padding: 0 0.75rem;
    border: 1px solid var(--surface-muted);
    border-radius: 10px;
    background: var(--surface);
    color: var(--surface-ink);
    font: inherit;
    font-size: 1rem;
  }
  small {
    font-size: 0.8125rem;
    color: var(--surface-muted);
  }
  .wrong {
    font-weight: 600;
    color: var(--surface-ink);
  }
  [aria-invalid='true'] {
    border-width: 2px;
    border-color: var(--surface-accent);
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
  button {
    min-height: 2.75rem;
    padding: 0 1.1rem;
    border-radius: 12px;
    font-weight: 700;
  }
  .save {
    background: var(--barbi-pink);
    color: var(--gold);
  }
  .save:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .close {
    color: var(--surface-accent);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  :is(input, select, button):focus-visible {
    outline: 2px solid var(--surface-accent);
    outline-offset: 2px;
  }
</style>
