<script>
  /**
   * MonthWeave — a month of work and resources in one picture.
   *
   * The two calendars this page used to be, woven: hours stand up from the
   * bottom of each day, a colour per rikma, and every resource out in a rikma
   * is a running stitch across the days it is out. One given for good is a knot
   * on the day it was given. Days the member closed are a quieter, dotted line.
   * A shift ahead is the outline of the column it will be.
   *
   * The day is the only thing to press; what it holds is said in its label, so
   * the picture itself is decoration to a screen reader.
   */
  import { covers, dayStart, lanesOf } from '$lib/me/activity.js';
  import { isBlocked } from '$lib/resources/ledgerView.js';

  /**
   * @typedef {import('$lib/resources/bookingView.js').BookingView} BookingView
   * @typedef {Object} Props
   * @property {string[][]} weeks - whole weeks of `YYYY-MM-DD`
   * @property {string} month - `YYYY-MM`
   * @property {Map<string, import('$lib/me/activity.js').DayWork>} days
   * @property {Map<string, number>} [planned] - hours of the shifts ahead, by day
   * @property {BookingView[]} bookings - the ones this month has any part of
   * @property {string} today
   * @property {string | null} selected
   * @property {(day: string) => void} onPick
   * @property {string[]} order - rikmas in the order of their colours, so one is always at the same height
   * @property {(rikmaId: string) => string} colorOf
   * @property {(hours: number) => string} hours
   * @property {(day: string) => string} dayLabel - everything a day holds, in words
   * @property {(count: number) => string} moreLabel
   * @property {string[]} weekdays - seven names, from the day the week opens on
   */

  /** @type {Props} */
  let { weeks, month, days, planned, bookings, today, selected, onPick, order, colorOf, hours, dayLabel, moreLabel, weekdays } =
    $props();

  /** More threads than this and a square is all thread. */
  const LINES = 3;
  let all = $state(false);

  /**
   * What came or went this month takes the top lines; what was out all along,
   * and will be next month too, waits under them.
   */
  let lanes = $derived.by(() => {
    const [y, m] = month.split('-').map(Number);
    const from = new Date(y, m - 1, 1).getTime();
    const to = new Date(y, m, 1).getTime();
    /** @param {string | null} iso */
    const within = (iso) => iso !== null && new Date(iso).getTime() >= from && new Date(iso).getTime() < to;
    const moved = bookings.filter((b) => within(b.start) || within(b.end));
    const top = lanesOf(moved);
    const under = Math.max(-1, ...top.values()) + 1;
    for (const [id, lane] of lanesOf(bookings.filter((b) => !moved.includes(b)))) top.set(id, under + lane);
    return top;
  });
  let deepest = $derived(Math.max(-1, ...lanes.values()));
  let lines = $derived(all ? deepest + 1 : Math.min(LINES, deepest + 1));
  let hidden = $derived(bookings.filter((b) => (lanes.get(b.id) ?? 0) >= lines).length);

  /** A full day's work fills the square; a longer day sets the scale for the month. */
  let scale = $derived(Math.max(8, ...[...days.values()].map((d) => d.hours), ...(planned?.values() ?? [])));

  /** @param {string} day */
  const stacked = (day) =>
    [...(days.get(day)?.byRikma ?? [])].sort((a, b) => order.indexOf(a.rikmaId) - order.indexOf(b.rikmaId));

  /** @param {string} day */
  const nextDay = (day) => {
    const d = dayStart(day);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
  };

  let rows = $derived(
    weeks.map((week) => {
      const threads = [];
      for (const booking of bookings) {
        const lane = lanes.get(booking.id) ?? 0;
        if (lane >= lines) continue;
        const on = week.map(
          (day) => day.startsWith(month) && covers(booking, dayStart(day).getTime(), nextDay(day))
        );
        const from = on.indexOf(true);
        if (from === -1) continue;
        const to = on.lastIndexOf(true);
        const start = new Date(booking.start).getTime();
        const end = booking.end === null ? Infinity : new Date(booking.end).getTime();
        threads.push({
          booking,
          lane,
          from,
          span: to - from + 1,
          opens: start >= dayStart(week[from]).getTime(),
          closes: end <= nextDay(week[to])
        });
      }
      return { key: week[0], week, threads };
    })
  );
</script>

<div class="weave" style:--lines={lines}>
  <div class="names" aria-hidden="true">
    {#each weekdays as name, i (i)}<span>{name}</span>{/each}
  </div>

  {#each rows as { key, week, threads }, w (key)}
    <div class="week" style:--w={w}>
      {#each week as day, i (day)}
        {#if day.startsWith(month)}
          <button
            type="button"
            class={['day', { today: day === today, picked: day === selected, ahead: day > today }]}
            style:grid-column={i + 1}
            style:--i={i}
            aria-label={dayLabel(day)}
            aria-pressed={day === selected}
            aria-current={day === today ? 'date' : undefined}
            title={dayLabel(day)}
            onclick={() => onPick(day)}
          >
            <span class="num">{Number(day.slice(8))}</span>
            <span class="warp">
              {#if days.get(day)}
                <span class="hours">{hours(days.get(day)?.hours ?? 0)}</span>
                <span class="column" style:height="{Math.max(6, ((days.get(day)?.hours ?? 0) / scale) * 100)}%">
                  {#each stacked(day) as part (part.rikmaId)}
                    <span style:flex-grow={part.hours} style:background={colorOf(part.rikmaId)}></span>
                  {/each}
                </span>
              {:else if planned?.has(day)}
                <span class="column planned" style:height="{Math.max(12, ((planned.get(day) ?? 0) / scale) * 100)}%"></span>
              {/if}
            </span>
          </button>
        {:else}
          <span class="blank" style:grid-column={i + 1}></span>
        {/if}
      {/each}
      {#each threads as t (t.booking.id)}
        <span
          aria-hidden="true"
          class={['thread', { opens: t.opens, closes: t.closes, hold: t.booking.status === 'hold', knot: t.booking.handedOver, blocked: isBlocked(t.booking) }]}
          style:grid-column="{t.from + 1} / span {t.span}"
          style:--lane={t.lane}
        >
          {#if t.opens || w === 0}<span class="on-thread"><bdi>{t.booking.spName}</bdi></span>{/if}
        </span>
      {/each}
    </div>
  {/each}

  {#if hidden > 0 || all}
    <button type="button" class="more" aria-expanded={all} onclick={() => (all = !all)}>
      {moreLabel(all ? 0 : hidden)}
    </button>
  {/if}
</div>

<style>
  .weave {
    --num: 1.5rem;
    --line: 9px;
    --warp: 46px;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  @media (min-width: 640px) {
    .weave {
      --num: 1.75rem;
      --line: 19px;
      --warp: 64px;
      gap: 5px;
    }
  }
  .names,
  .week {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    column-gap: 3px;
  }
  .names {
    font-size: 0.75rem;
    font-weight: 600;
    text-align: center;
    color: var(--surface-muted);
  }
  .day,
  .blank {
    grid-row: 1;
    border-radius: 8px;
  }
  .day {
    display: flex;
    flex-direction: column;
    min-width: 0;
    height: calc(var(--num) + var(--lines) * var(--line) + var(--warp) + 4px);
    padding: 0;
    overflow: hidden;
    background: var(--surface-2);
    color: var(--surface-ink);
    text-align: center;
    box-shadow: inset 0 0 0 1px transparent;
    transition:
      box-shadow 0.15s,
      background 0.15s;
  }
  .day:hover {
    box-shadow: inset 0 0 0 1px var(--surface-accent);
  }
  .day:focus-visible {
    outline: 2px solid var(--surface-accent);
    outline-offset: 1px;
  }
  .day.ahead {
    background: color-mix(in srgb, var(--surface-2) 45%, transparent);
  }
  .day.picked {
    box-shadow: inset 0 0 0 2px var(--surface-accent);
  }
  .blank {
    background: none;
  }
  .num {
    flex: none;
    height: var(--num);
    line-height: var(--num);
    font-size: 0.8125rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .ahead .num {
    color: var(--surface-muted);
  }
  .today .num {
    align-self: center;
    min-width: calc(var(--num) - 4px);
    height: calc(var(--num) - 4px);
    line-height: calc(var(--num) - 4px);
    margin: 2px 0;
    padding: 0 0.3em;
    border-radius: 999px;
    background: var(--barbi-pink);
    color: var(--gold);
  }
  .warp {
    flex: 1;
    min-height: 0;
    margin-top: calc(var(--lines) * var(--line));
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
  }
  .hours {
    flex: none;
    font-size: 0.6875rem;
    line-height: 1.3;
    font-variant-numeric: tabular-nums;
    color: var(--surface-muted);
  }
  .column {
    /* The rest of the square, less the figure above it. */
    flex: 0 1 auto;
    width: min(62%, 30px);
    max-height: calc(100% - 1rem);
    display: flex;
    flex-direction: column-reverse;
    gap: 2px;
    border-radius: 4px 4px 0 0;
    overflow: hidden;
    transform-origin: bottom;
    animation: rise 0.45s calc((var(--w) * 5 + var(--i)) * 14ms) both cubic-bezier(0.2, 0.8, 0.3, 1);
  }
  .column > span {
    flex: 1 1 0;
    min-height: 2px;
  }
  .planned {
    border: 1.5px dashed var(--surface-muted);
    border-bottom: 0;
  }

  /* A running stitch, over the days and never in the way of pressing one. */
  .thread {
    grid-row: 1;
    align-self: start;
    position: relative;
    height: var(--line);
    margin-top: calc(var(--num) + var(--lane) * var(--line));
    pointer-events: none;
    animation: draw 0.6s calc(var(--w) * 90ms) both ease-out;
  }
  .thread::after {
    content: '';
    position: absolute;
    inset-inline: 0;
    bottom: 2px;
    height: 4px;
    border-radius: 2px;
    background: repeating-linear-gradient(90deg, var(--thread) 0 9px, transparent 9px 13px);
  }
  .opens::after {
    inset-inline-start: 4px;
  }
  .closes::after {
    inset-inline-end: 4px;
  }
  .hold {
    opacity: 0.55;
  }
  .blocked::after {
    background: repeating-linear-gradient(90deg, var(--surface-muted) 0 3px, transparent 3px 7px);
  }
  .knot::after {
    inset-inline: calc(50% - 4px) auto;
    width: 8px;
    height: 8px;
    bottom: 0;
    border-radius: 1px;
    background: var(--thread);
    transform: rotate(45deg) scale(0.8);
  }
  .on-thread {
    display: none;
  }
  @media (min-width: 640px) {
    .on-thread {
      display: block;
      padding-inline: 5px;
      font-size: 0.6875rem;
      line-height: 12px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-align: start;
      color: var(--surface-ink);
    }
    .knot .on-thread {
      text-align: center;
    }
  }
  .more {
    align-self: center;
    padding: 0.35rem 0.75rem;
    font-size: 0.8125rem;
    color: var(--surface-accent);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  @keyframes rise {
    from {
      transform: scaleY(0);
    }
  }
  @keyframes draw {
    from {
      opacity: 0;
      transform: scaleX(0.6);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .column,
    .thread {
      animation: none;
    }
  }
</style>
