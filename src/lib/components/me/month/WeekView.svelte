<script>
  /**
   * WeekView — the week by the hour: each stretch of work where it really was,
   * and the resources out that week as bars above it.
   *
   * It brings the calendar library with it, so the page imports it only when the
   * week is asked for.
   */
  import { untrack } from 'svelte';
  import { Calendar, DayGrid, Interaction, TimeGrid } from '@event-calendar/core';
  import '@event-calendar/core/index.css';
  import { dayKey, dayStart, monthKey, monthStart } from '$lib/me/activity.js';
  import { isBlocked } from '$lib/resources/ledgerView.js';

  /**
   * @typedef {Object} Props
   * @property {string} month
   * @property {string} day - the day whose week opens first
   * @property {import('$lib/me/activity.js').WorkPiece[]} pieces - the whole of them: a week crosses months
   * @property {import('$lib/resources/bookingView.js').BookingView[]} bookings
   * @property {{ shift: import('$lib/server/shifts/mine').MyShift, day: string }[]} ahead - shifts not worked yet
   * @property {import('$lib/me/activity.js').Work} work
   * @property {(rikmaId: string) => string} colorOf
   * @property {string} locale
   * @property {number} opensOn
   * @property {(day: string) => void} onPick
   * @property {(month: string) => void} onMonth - turning the week may turn the month
   * @property {{ today: string, prev: string, next: string, resources: string, blocked: string }} words
   */

  /** @type {Props} */
  let { month, day, pieces, bookings, ahead, work, colorOf, locale, opensOn, onPick, onMonth, words } = $props();

  let date = $state.raw(untrack(() => dayStart(day)));
  /** The month most of the shown week is in. */
  let shown = untrack(() => month);

  // The month was turned from outside: its first week.
  $effect(() => {
    if (month === shown) return;
    shown = month;
    date = monthStart(month);
  });

  let events = $derived([
    ...pieces.map((p) => ({
      id: `${p.session.key}-${p.day}`,
      start: new Date(p.startMs),
      end: new Date(p.stopMs),
      title: work.missions[p.session.missionId]?.name ?? '',
      backgroundColor: colorOf(p.session.rikmaId),
      textColor: '#fff',
      extendedProps: { day: p.day }
    })),
    ...ahead.map(({ shift, day: on }) => ({
      id: `s-${shift.id}`,
      start: new Date(shift.start),
      end: new Date(shift.end),
      title: [shift.projectName, shift.planName].filter(Boolean).join(' · '),
      backgroundColor: 'transparent',
      textColor: 'var(--surface-ink)',
      classNames: ['planned'],
      extendedProps: { day: on }
    })),
    ...bookings.map((b) => ({
      id: `r-${b.id}`,
      allDay: true,
      start: dayStart(dayKey(new Date(b.start))),
      // The end of a bar is the first day it is not on.
      end: b.end ? dayAfter(b.handedOver ? b.start : b.end, !b.handedOver) : new Date(new Date().getFullYear() + 2, 0, 1),
      title: isBlocked(b) ? `${b.spName} · ${words.blocked}` : b.spName,
      backgroundColor: 'transparent',
      textColor: 'var(--surface-ink)',
      classNames: isBlocked(b) ? ['thread-bar', 'blocked'] : ['thread-bar'],
      extendedProps: { day: dayKey(new Date(b.start)) }
    }))
  ]);

  /**
   * @param {string} iso
   * @param {boolean} exclusive - the instant itself is no longer included
   */
  function dayAfter(iso, exclusive) {
    const d = new Date(new Date(iso).getTime() - (exclusive ? 1 : 0));
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  }

  const CLOCK = /** @type {const} */ ({ hour: '2-digit', minute: '2-digit', hour12: false });

  let options = $derived({
    view: 'timeGridWeek',
    date,
    locale,
    firstDay: /** @type {0 | 1 | 2 | 3 | 4 | 5 | 6} */ (opensOn),
    height: '34rem',
    scrollTime: '07:00:00',
    nowIndicator: true,
    // The bars at the top are the resources; the library calls them "All-day".
    allDayContent: words.resources,
    headerToolbar: { start: 'title', center: '', end: 'today prev,next' },
    buttonText: (/** @type {Record<string, string>} */ text) => ({ ...text, today: words.today, prev: words.prev, next: words.next }),
    slotLabelFormat: CLOCK,
    eventTimeFormat: CLOCK,
    events,
    eventClick: (/** @type {any} */ info) => onPick(info.event.extendedProps.day),
    dateClick: (/** @type {any} */ info) => onPick(dayKey(info.date)),
    datesSet: (/** @type {any} */ info) => {
      const middle = new Date(info.start);
      middle.setDate(middle.getDate() + 3);
      const now = monthKey(middle);
      if (now === shown) return;
      shown = now;
      onMonth(now);
    }
  });
</script>

<div class="week-host">
  <Calendar plugins={[DayGrid, TimeGrid, Interaction]} {options} />
</div>

<style>
  .week-host :global(.ec) {
    --ec-border-color: var(--surface-line);
    --ec-bg-color: var(--surface);
    --ec-text-color: var(--surface-ink);
    --ec-today-bg-color: var(--surface-2);
    --ec-button-bg-color: var(--surface);
    --ec-button-border-color: var(--surface-line);
    --ec-button-text-color: var(--surface-ink);
    --ec-button-active-bg-color: var(--surface-2);
    color: var(--surface-ink);
  }
  .week-host :global(:is(.ec-header, .ec-all-day, .ec-body, .ec-days, .ec-day)) {
    border-color: var(--surface-line);
  }
  .week-host :global(.ec-main) {
    scrollbar-color: var(--surface-line) transparent;
  }
  .week-host :global(.ec-event-title) {
    font-family: inherit;
    font-size: inherit;
  }
  .week-host :global(.ec-title) {
    font-size: 1rem;
    font-weight: 600;
  }
  .week-host :global(.planned) {
    border: 1.5px dashed var(--surface-muted);
  }
  .week-host :global(.thread-bar) {
    border-radius: 0;
    border-bottom: 3px dashed var(--thread);
  }
  .week-host :global(.thread-bar.blocked) {
    border-bottom: 3px dotted var(--surface-muted);
  }
</style>
