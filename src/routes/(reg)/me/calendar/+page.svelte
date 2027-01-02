<script>
  /**
   * /me/calendar — "my month" (docs/inprogress/PLAN_MY_MONTH.md): what the member
   * accrued this month, and the calendar it came from. The timers' calendar, the
   * resources' and the coming shifts are one here.
   *
   * Which day an hour belongs to depends on the timezone, so nothing is counted
   * before the page is up: until then `now` is 0 and the layout stands empty.
   *
   * The address says what is open — `month`, `show`, `sp` (one resource) — so a
   * link from a resource on the profile lands on that resource.
   */
  import { onMount, tick } from 'svelte';
  import { invalidateAll, replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { t, locale } from '$lib/translations';
  import { intlOf } from '$lib/i18n/locales.js';
  import {
    addMonths,
    comparedTo,
    covers,
    dayKey,
    dayStart,
    isMonthKey,
    monthKey,
    monthOf,
    monthStart,
    piecesOf,
    rikmaOrder,
    trendOf,
    weekOpensOn,
    weeksOf
  } from '$lib/me/activity.js';
  import { monthFormat } from '$lib/components/me/month/format.js';
  import { isBlocked } from '$lib/resources/ledgerView.js';
  import BlockDates from '$lib/components/me/month/BlockDates.svelte';
  import ComingShifts from '$lib/components/me/month/ComingShifts.svelte';
  import MonthTrend from '$lib/components/me/month/MonthTrend.svelte';
  import MonthWeave from '$lib/components/me/month/MonthWeave.svelte';
  import ShiftRow from '$lib/components/me/month/ShiftRow.svelte';
  import ThreadRow from '$lib/components/me/month/ThreadRow.svelte';
  import WorkRow from '$lib/components/me/month/WorkRow.svelte';

  let { data } = $props();

  /** How many rikmas get a colour of their own; the rest share a quiet one. */
  const COLORS = 5;
  const VIEWS = /** @type {const} */ (['month', 'week', 'list']);
  const SHOWS = /** @type {const} */ (['all', 'work', 'resources', 'shifts']);

  let now = $state(0);
  onMount(() => {
    now = Date.now();
    // Once a minute is enough for a figure that counts minutes.
    const clock = setInterval(() => (now = Date.now()), 60_000);
    return () => clearInterval(clock);
  });

  let fmt = $derived(monthFormat($locale));
  let opensOn = $derived(weekOpensOn(intlOf($locale), $locale));

  // ── what is open ──────────────────────────────────────────────────────────
  let asked = $derived(page.url.searchParams);
  let thisMonth = $derived(monthKey(now));
  /** '' is the running month, so the page left open overnight turns by itself. */
  let picked = $derived(isMonthKey(asked.get('month')) ? asked.get('month') : '');
  let month = $derived(picked || thisMonth);
  let show = $derived(SHOWS.find((s) => s === asked.get('show')) ?? (asked.get('sp') ? 'resources' : 'all'));
  let sp = $derived(asked.get('sp') ?? '');
  /** Where nobody works in shifts yet, only someone who asked for them by address is told so. */
  let shows = $derived(data.shifts.mode === 'off' && show !== 'shifts' ? SHOWS.slice(0, 3) : SHOWS);
  let view = $state(/** @type {(typeof VIEWS)[number]} */ ('month'));
  let today = $derived(dayKey(now));
  /** The day that was pressed; before that, today when it is on screen. */
  let pressed = $state('');
  let day = $derived(pressed.startsWith(month) ? pressed : today.startsWith(month) ? today : '');

  /** @type {HTMLElement | undefined} */
  let panel = $state();
  /** On a phone what a day holds opens under the grid, out of sight. @param {string} d */
  async function pickDay(d) {
    pressed = d;
    await tick();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    panel?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }

  function remember() {
    const url = new URL(page.url.href);
    const set = (/** @type {string} */ k, /** @type {string} */ v) =>
      v ? url.searchParams.set(k, v) : url.searchParams.delete(k);
    set('month', month === thisMonth ? '' : month);
    set('show', show === 'all' ? '' : show);
    set('sp', sp);
    replaceState(url, page.state);
  }
  /** @param {string} to */
  function turnTo(to) {
    picked = to === thisMonth ? '' : to;
    remember();
  }
  /** @param {(typeof SHOWS)[number]} to */
  function showOnly(to) {
    show = to;
    if (to !== 'resources') sp = '';
    remember();
  }
  /** @param {string} id */
  function onlyResource(id) {
    sp = id;
    remember();
  }

  // ── the month ─────────────────────────────────────────────────────────────
  let pieces = $derived(now ? piecesOf(data.work.sessions, now) : []);
  let full = $derived(monthOf(month, data.work, pieces, data.entries));
  let before = $derived(comparedTo(month, now));
  let previous = $derived(monthOf(before.month, data.work, pieces, data.entries, before.untilMs));
  let order = $derived(rikmaOrder(data.work, pieces));
  let trend = $derived(trendOf(month, pieces));

  let monthFrom = $derived(monthStart(month).getTime());
  let monthTo = $derived(monthStart(addMonths(month, 1)).getTime());
  let threads = $derived(
    data.bookings.filter((b) => b.status !== 'cancelled' && (!sp || b.spId === sp))
  );
  let monthThreads = $derived(threads.filter((b) => covers(b, monthFrom, monthTo)));
  let out = $derived(
    data.bookings.filter(
      (b) => b.status !== 'cancelled' && !b.handedOver && !isBlocked(b) && covers(b, monthFrom, monthTo)
    ).length
  );

  let withWork = $derived(show !== 'resources');
  let withThreads = $derived(show !== 'work');
  let gridDays = $derived(withWork ? full.days : new Map());
  let gridThreads = $derived(withThreads ? monthThreads : []);
  let weeks = $derived(weeksOf(month, opensOn));

  /** The shifts ahead, each on the day it opens for the member. */
  let ahead = $derived(
    show === 'all' ? data.shifts.rows.map((shift) => ({ shift, day: dayKey(new Date(shift.start)) })) : []
  );
  let monthAhead = $derived(ahead.filter((a) => a.day.startsWith(month)));
  let planned = $derived.by(() => {
    /** @type {Map<string, number>} */
    const hours = new Map();
    for (const { shift, day } of monthAhead) {
      const long = (new Date(shift.end).getTime() - new Date(shift.start).getTime()) / 3_600_000;
      hours.set(day, (hours.get(day) ?? 0) + long);
    }
    return hours;
  });

  let main = $derived(full.accrued[0] ?? null);
  /** Against the same currency of the month before, and never against nothing. */
  let change = $derived.by(() => {
    if (!main) return '';
    const was = previous.accrued.find((a) => a.currency === main.currency)?.total ?? 0;
    if (!was) return '';
    const by = Math.round(main.total) - Math.round(was);
    const key = by === 0 ? 'same' : by > 0 ? 'more' : 'less';
    return $t(`me.month.${month === thisMonth ? 'soFar' : 'whole'}.${key}`, {
      amount: fmt.money(Math.abs(by), main.currency),
      month: fmt.monthOnly(before.month)
    });
  });

  let received = $derived(
    data.received.map((r) => ({ currency: r.currency, amount: r.months[month] ?? 0 })).filter((r) => r.amount > 0)
  );
  const missing = (/** @type {string} */ part) => data.failed.includes(part);

  let tiles = $derived([
    {
      key: 'hours',
      value: missing('work') ? '' : fmt.hours(full.hours),
      note: full.busiest
        ? $t('me.month.note.hours', { day: fmt.date(dayStart(full.busiest.day).getTime(), now), hours: fmt.hours(full.busiest.hours) })
        : '',
      href: '/timers'
    },
    {
      key: 'days',
      value: missing('work') ? '' : fmt.count(full.days.size),
      note: full.days.size ? $t('me.month.note.days', { hours: fmt.hours(full.hours / full.days.size) }) : '',
      href: null
    },
    {
      key: 'missions',
      value: missing('work') ? '' : fmt.count(full.missions.length),
      note: full.missions.length
        ? $t('me.month.note.missions', { count: fmt.count(full.rikmas.filter((r) => r.hours > 0).length) })
        : '',
      href: null
    },
    {
      key: 'resources',
      value: missing('resources') ? '' : fmt.count(out),
      note: '',
      href: null
    },
    {
      key: 'received',
      value: missing('received') ? '' : received.length ? received.map((r) => fmt.money(r.amount, r.currency)).join(' + ') : fmt.count(0),
      note: '',
      href: '/me/income'
    }
  ]);

  const colorOf = (/** @type {string} */ id) => {
    const i = order.indexOf(id);
    return i >= 0 && i < COLORS ? `var(--r${i + 1})` : 'var(--r-rest)';
  };
  const nameOf = (/** @type {string} */ id) => data.work.rikmas[id]?.name ?? '';

  let dayPieces = $derived(day && withWork ? (full.days.get(day)?.pieces ?? []) : []);
  let dayThreads = $derived(day && withThreads ? onDay(day) : []);
  let dayEntries = $derived(
    day && withThreads && !sp ? full.entries.filter((e) => dayKey(e.atMs) === day && e.value > 0) : []
  );
  let dayAhead = $derived(ahead.filter((a) => a.day === day));

  /** @param {string} d */
  function onDay(d) {
    const from = dayStart(d);
    const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1);
    return monthThreads.filter((b) => covers(b, from.getTime(), to.getTime()));
  }
  /** A square of the calendar, in words. @param {string} d */
  function dayLabel(d) {
    const work = gridDays.get(d);
    const lines = [fmt.day(d)];
    if (work) {
      lines.push($t('me.month.hoursLong', { hours: fmt.hours(work.hours) }));
      for (const part of work.byRikma) lines.push(`${nameOf(part.rikmaId)}: ${fmt.hours(part.hours)}`);
    }
    if (planned.has(d)) lines.push(`${$t('me.month.show.shifts')}: ${$t('me.month.hoursLong', { hours: fmt.hours(planned.get(d) ?? 0) })}`);
    const held = withThreads ? onDay(d) : [];
    if (held.length) lines.push(`${$t('me.month.show.resources')}: ${held.map((b) => (isBlocked(b) ? `${b.spName} (${$t('resources.source.blackout')})` : b.spName)).join(', ')}`);
    return lines.join('\n');
  }

  let listDays = $derived([...gridDays.values()].sort((a, b) => b.day.localeCompare(a.day)));
  let focused = $derived(data.resources.find((r) => r.id === sp)?.name ?? '');
  /** No hours ever, no resources ever: the page says how it starts instead of a grid of nothing. */
  let nothing = $derived(
    !data.failed.length &&
      !data.work.sessions.length &&
      !data.bookings.length &&
      !data.entries.length &&
      !data.shifts.rows.length &&
      show !== 'shifts' &&
      !(data.canBlock && data.resources.length)
  );

  // ── days the member closes on their own resource ──────────────────────────
  let blocking = $state(false);
  /** @param {string} from - the first day closed: what the calendar turns to */
  async function blocked(from) {
    blocking = false;
    turnTo(from.slice(0, 7));
    pressed = from;
    await invalidateAll();
  }

  let allMissions = $state(false);
  const MISSIONS = 6;
  let missions = $derived(allMissions ? full.missions : full.missions.slice(0, MISSIONS));
</script>

<svelte:head>
  <title>{$t('me.month.title')} · 1lev1</title>
</svelte:head>

<div class="my-month mx-auto flex max-w-5xl flex-col gap-4 px-3 py-4 pb-28">
  <header class="on-page flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
    <div>
      <a class="inline-flex items-center gap-1 text-sm opacity-80 hover:underline" href="/me">
        <ArrowLeft size="14" class="rtl:-scale-x-100" aria-hidden="true" />
        {$t('me.month.back')}
      </a>
      <h1 class="text-2xl font-extrabold">{$t('me.month.title')}</h1>
    </div>
    {#if now}
      <nav class="flex items-center gap-1" aria-label={$t('me.month.choose')}>
        <button type="button" class="turn" aria-label={$t('me.month.prev')} onclick={() => turnTo(addMonths(month, -1))}>
          <ChevronLeft size="20" class="rtl:-scale-x-100" aria-hidden="true" />
        </button>
        <span class="min-w-32 text-center font-bold" aria-live="polite">{fmt.month(month)}</span>
        <button type="button" class="turn" aria-label={$t('me.month.next')} onclick={() => turnTo(addMonths(month, 1))}>
          <ChevronRight size="20" class="rtl:-scale-x-100" aria-hidden="true" />
        </button>
        {#if month !== thisMonth}
          <button type="button" class="ms-1 text-sm underline" onclick={() => turnTo(thisMonth)}>
            {$t('me.month.now')}
          </button>
        {/if}
      </nav>
    {/if}
  </header>

  {#if data.failed.length}
    <div class="card flex flex-wrap items-center justify-between gap-3 p-4" role="alert">
      <p class="text-surfaceInk">
        {$t('me.month.failed', { parts: data.failed.map((p) => $t(`me.month.part.${p}`)).join(', ') })}
      </p>
      <button type="button" class="action" onclick={() => invalidateAll()}>{$t('me.month.retry')}</button>
    </div>
  {/if}

  {#if !now}
    <!-- The server does not know the member's timezone, so it draws the frame only. -->
    <div class="card h-56 animate-pulse" aria-busy="true"></div>
    <div class="card h-96 animate-pulse"></div>
  {:else if nothing}
    <section class="card p-6 text-center">
      <h2 class="text-lg font-bold text-surfaceInk">{$t('me.month.start.title')}</h2>
      <p class="mx-auto mt-2 max-w-md text-surfaceMuted">{$t('me.month.start.body')}</p>
      <div class="mt-4 flex flex-wrap justify-center gap-3">
        <a class="action" href="/timers">{$t('me.month.toTimers')}</a>
        <a class="action quiet" href="/availableMission">{$t('me.month.start.missions')}</a>
      </div>
    </section>
  {:else}
    <section class="card hero grid gap-5 p-5 md:grid-cols-[1fr_1.35fr] md:items-center">
      <div>
        <h2 class="font-semibold text-surfaceMuted">
          {month === thisMonth ? $t('me.month.accrued') : $t('me.month.accruedIn', { month: fmt.month(month) })}
        </h2>
        {#if main}
          <p class="figure">{fmt.money(main.total, main.currency)}</p>
          {#each full.accrued.slice(1) as other (other.currency)}
            <p class="text-xl font-bold tabular-nums text-surfaceInk">+ {fmt.money(other.total, other.currency)}</p>
          {/each}
          {#if main.resources > 0 && main.work > 0}
            <div class="split" aria-hidden="true">
              <span class="from-work" style:flex-grow={main.work}></span>
              <span class="from-resources" style:flex-grow={main.resources}></span>
            </div>
          {/if}
          <ul class="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-surfaceMuted">
            {#if main.work > 0}
              <li><span class="key from-work" aria-hidden="true"></span>{$t('me.month.fromWork')} <bdi class="tabular-nums text-surfaceInk">{fmt.money(main.work, main.currency)}</bdi></li>
            {/if}
            {#if main.resources > 0}
              <li><span class="key from-resources" aria-hidden="true"></span>{$t('me.month.fromResources')} <bdi class="tabular-nums text-surfaceInk">{fmt.money(main.resources, main.currency)}</bdi></li>
            {/if}
          </ul>
          {#if change}<p class="mt-2 text-sm text-surfaceInk">{change}</p>{/if}
        {:else}
          <p class="mt-1 text-lg text-surfaceInk">{$t('me.month.nothingYet')}</p>
        {/if}
        {#if full.unpriced > 0}
          <p class="mt-2 text-sm text-surfaceMuted">{$t('me.month.unpriced', { hours: fmt.hours(full.unpriced) })}</p>
        {/if}
      </div>

      <dl class="tiles">
        {#each tiles as tile (tile.key)}
          <div>
            <dt>{$t(`me.month.tile.${tile.key}`)}</dt>
            <dd>
              {#if !tile.value}
                <span class="value">–</span>
              {:else if tile.href}
                <a class="value" href={tile.href} data-sveltekit-preload-data>{tile.value}</a>
              {:else}
                <span class="value">{tile.value}</span>
              {/if}
              {#if tile.note}<span class="note">{tile.note}</span>{/if}
            </dd>
          </div>
        {/each}
      </dl>
    </section>

    <section class="card p-3 sm:p-4" aria-label={$t('me.month.calendar')}>
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        {#if show !== 'shifts'}
          <div class="segments" role="group" aria-label={$t('me.month.viewLabel')}>
            {#each VIEWS as v (v)}
              <button type="button" aria-pressed={view === v} onclick={() => (view = v)}>{$t(`me.month.view.${v}`)}</button>
            {/each}
          </div>
        {/if}
        <div class="segments" role="group" aria-label={$t('me.month.showLabel')}>
          {#each shows as s (s)}
            <button type="button" aria-pressed={show === s} onclick={() => showOnly(s)}>{$t(`me.month.show.${s}`)}</button>
          {/each}
        </div>
      </div>

      {#if show === 'resources' && data.resources.length > 1}
        <div class="mb-3 flex flex-wrap gap-2" role="group" aria-label={$t('me.month.whichResource')}>
          <button type="button" class="chip" aria-pressed={!sp} onclick={() => onlyResource('')}>{$t('me.month.allResources')}</button>
          {#each data.resources as r (r.id)}
            <button type="button" class="chip" aria-pressed={sp === r.id} dir="auto" onclick={() => onlyResource(sp === r.id ? '' : r.id)}>{r.name}</button>
          {/each}
        </div>
      {/if}
      {#if show === 'resources' && data.canBlock && data.resources.length}
        {#if blocking}
          <BlockDates
            resources={data.resources}
            bookings={data.bookings}
            userId={data.uid}
            chosen={sp}
            day={day || today}
            onSaved={blocked}
            onClose={() => (blocking = false)}
          />
        {:else}
          <button type="button" class="action quiet mb-3" onclick={() => (blocking = true)}>{$t('me.month.block.open')}</button>
        {/if}
      {/if}
      {#if sp && !threads.length && !missing('resources')}
        <p class="mb-3 text-surfaceInk">{$t('me.month.free', { name: focused || $t('me.month.thisResource') })}</p>
      {/if}

      {#if show === 'shifts'}
        <ComingShifts shifts={data.shifts} failed={missing('shifts')} />
      {:else if view === 'month'}
        <div class="grid gap-4 lg:grid-cols-[1.9fr_1fr]">
          <div>
            <MonthWeave
              {weeks}
              {month}
              days={gridDays}
              {planned}
              bookings={gridThreads}
              {today}
              selected={day || null}
              onPick={pickDay}
              {order}
              {colorOf}
              hours={fmt.hours}
              {dayLabel}
              weekdays={fmt.weekdays(opensOn)}
              moreLabel={(count) => (count ? $t('me.month.moreThreads', { count: fmt.count(count) }) : $t('me.month.fewerThreads'))}
            />
            <ul class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-surfaceMuted">
              {#if withWork}
                {#each full.rikmas.filter((r) => r.hours > 0) as r (r.id)}
                  <li><span class="key" style:background={colorOf(r.id)} aria-hidden="true"></span><bdi>{r.name}</bdi></li>
                {/each}
              {/if}
              {#if planned.size}
                <li><span class="key planned" aria-hidden="true"></span>{$t('shifts.me.title')}</li>
              {/if}
              {#if gridThreads.some((b) => !isBlocked(b))}
                <li><span class="key stitch" aria-hidden="true"></span>{$t('me.month.threadKey')}</li>
              {/if}
              {#if gridThreads.some(isBlocked)}
                <li><span class="key stitch dotted" aria-hidden="true"></span>{$t('me.month.block.key')}</li>
              {/if}
            </ul>
          </div>

          <aside class="day-panel" aria-live="polite" bind:this={panel}>
            {#if !day}
              <p class="text-surfaceMuted">{$t('me.month.pickDay')}</p>
            {:else}
              <h3 class="font-bold text-surfaceInk">{fmt.day(day)}</h3>
              {#if !dayPieces.length && !dayThreads.length && !dayEntries.length && !dayAhead.length}
                <p class="mt-2 text-surfaceMuted">{$t('me.month.emptyDay')}</p>
              {/if}
              <ul class="rows">
                {#each dayAhead as { shift } (shift.id)}<ShiftRow {shift} />{/each}
                {#each dayPieces as piece (piece.session.key)}
                  <WorkRow {piece} work={data.work} color={colorOf(piece.session.rikmaId)} {fmt} />
                {/each}
                {#each dayThreads as booking (booking.id)}
                  <ThreadRow {booking} {now} {fmt} onChanged={invalidateAll} />
                {/each}
              </ul>
              {#each dayEntries as entry (entry.id)}
                <p class="mt-2 text-sm text-surfaceMuted">
                  {$t('me.month.recorded', { name: entry.name, amount: fmt.money(entry.value, entry.rikma.currency), rikma: entry.rikma.name })}
                </p>
              {/each}
            {/if}
          </aside>
        </div>
      {:else if view === 'week'}
        {#await import('$lib/components/me/month/WeekView.svelte')}
          <p class="py-10 text-center text-surfaceMuted">{$t('me.month.loading')}</p>
        {:then { default: WeekView }}
          <WeekView
            {month}
            day={day || `${month}-01`}
            pieces={withWork ? pieces : []}
            bookings={withThreads ? threads : []}
            {ahead}
            work={data.work}
            {colorOf}
            locale={intlOf($locale)}
            {opensOn}
            onPick={(d) => {
              pressed = d;
              turnTo(d.slice(0, 7));
              view = 'month';
            }}
            onMonth={turnTo}
            words={{ today: $t('me.month.today'), prev: $t('me.month.prevWeek'), next: $t('me.month.nextWeek'), resources: $t('me.month.show.resources'), blocked: $t('resources.source.blackout') }}
          />
        {:catch}
          <p class="py-10 text-center text-surfaceInk">{$t('me.month.weekFailed')}</p>
        {/await}
      {:else}
        {#if monthAhead.length}
          <h3 class="font-bold text-surfaceInk">{$t('shifts.me.title')}</h3>
          <ul class="rows mb-4">
            {#each monthAhead as { shift, day: on } (shift.id)}
              <ShiftRow {shift} day={fmt.day(on)} />
            {/each}
          </ul>
        {/if}
        {#if gridThreads.length}
          <h3 class="font-bold text-surfaceInk">{$t('me.month.show.resources')}</h3>
          <ul class="rows mb-4">
            {#each gridThreads as booking (booking.id)}
              <ThreadRow {booking} {now} {fmt} onChanged={invalidateAll} />
            {/each}
          </ul>
        {/if}
        {#each listDays as d (d.day)}
          <section class="mb-4">
            <h3 class="flex items-baseline justify-between gap-3 border-b border-surfaceLine pb-1 font-bold text-surfaceInk">
              {fmt.day(d.day)}
              <span class="tabular-nums">{$t('me.month.hoursShort', { hours: fmt.hours(d.hours) })}</span>
            </h3>
            <ul class="rows">
              {#each d.pieces as piece (piece.session.key)}
                <WorkRow {piece} work={data.work} color={colorOf(piece.session.rikmaId)} {fmt} />
              {/each}
            </ul>
          </section>
        {/each}
        {#if !listDays.length && !gridThreads.length && !monthAhead.length}
          <p class="py-10 text-center text-surfaceMuted">{$t('me.month.emptyMonth')}</p>
        {/if}
      {/if}
    </section>

    {#if full.rikmas.length}
      <div class="grid gap-4 md:grid-cols-2">
        <section class="card p-4">
          <h2 class="mb-2 font-bold text-surfaceInk">{$t('me.month.byRikma')}</h2>
          <ul class="flex flex-col gap-3">
            {#each full.rikmas as r (r.id)}
              <li>
                <div class="flex items-baseline justify-between gap-3">
                  <a class="min-w-0 truncate font-semibold text-surfaceInk hover:underline" href="/moach/{r.id}" dir="auto">{r.name}</a>
                  <span class="shrink-0 tabular-nums text-surfaceInk">{r.total ? fmt.money(r.total, r.currency) : ''}</span>
                </div>
                <div class="mt-1 flex items-center gap-3">
                  <span class="track" aria-hidden="true">
                    <span style:width="{full.hours ? (r.hours / full.hours) * 100 : 0}%" style:background={colorOf(r.id)}></span>
                  </span>
                  <span class="w-16 shrink-0 text-end text-sm tabular-nums text-surfaceMuted">{$t('me.month.hoursShort', { hours: fmt.hours(r.hours) })}</span>
                </div>
              </li>
            {/each}
          </ul>
        </section>

        {#if full.missions.length}
          <section class="card p-4">
            <h2 class="mb-2 font-bold text-surfaceInk">{$t('me.month.byMission')}</h2>
            <table class="w-full text-sm">
              <thead class="sr-only">
                <tr>
                  <th>{$t('me.month.tile.missions')}</th>
                  <th>{$t('me.month.tile.hours')}</th>
                  <th>{$t('me.month.value')}</th>
                </tr>
              </thead>
              <tbody>
                {#each missions as m (m.id)}
                  <tr class="border-b border-surfaceLine last:border-0">
                    <td class="py-2 pe-3 text-surfaceInk">
                      <span class="key" style:background={colorOf(m.rikmaId)} aria-hidden="true"></span>
                      <bdi>{m.name || $t('me.month.noMission')}</bdi>
                    </td>
                    <td class="whitespace-nowrap py-2 pe-3 text-end tabular-nums text-surfaceMuted">{$t('me.month.hoursShort', { hours: fmt.hours(m.hours) })}</td>
                    <td class="whitespace-nowrap py-2 text-end tabular-nums text-surfaceInk">{m.value === null ? '–' : fmt.money(m.value, m.currency)}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
            {#if full.missions.length > MISSIONS}
              <button type="button" class="mt-2 text-sm text-[color:var(--surface-accent)] underline" aria-expanded={allMissions} onclick={() => (allMissions = !allMissions)}>
                {allMissions ? $t('me.month.fewerMissions') : $t('me.month.allMissions', { count: fmt.count(full.missions.length) })}
              </button>
            {/if}
          </section>
        {/if}
      </div>
    {/if}

    {#if data.work.sessions.length}
      <div class="grid gap-4 md:grid-cols-[1.9fr_1fr]">
        <section class="card p-4">
          <h2 class="mb-2 font-bold text-surfaceInk">{$t('me.month.trend')}</h2>
          <MonthTrend {trend} {month} {order} {colorOf} {nameOf} {fmt} onMonth={turnTo} />
        </section>
        {#if full.hours > 0}
          <section class="card p-4">
            <h2 class="mb-2 font-bold text-surfaceInk">{$t('me.month.standing')}</h2>
            <dl class="flex flex-col gap-2">
              {#each /** @type {const} */ (['running', 'open', 'waiting', 'filed']) as s (s)}
                {#if full.states[s] > 0}
                  <div class="flex items-baseline justify-between gap-3">
                    <dt class="text-surfaceInk">{$t(`me.month.state.${s}`)}</dt>
                    <dd class="shrink-0 font-semibold tabular-nums text-surfaceInk">{$t('me.month.hoursShort', { hours: fmt.hours(full.states[s]) })}</dd>
                  </div>
                {/if}
              {/each}
            </dl>
            {#if full.states.open > 0 || full.states.running > 0}
              <a class="action quiet mt-4" href="/timers">{$t('me.month.toTimers')}</a>
            {/if}
          </section>
        {/if}
      </div>
    {/if}

    <p class="on-page text-sm">{$t('me.month.method')}</p>
  {/if}
</div>

<style>
  /* Five colours for the rikmas, checked for colour blindness and contrast on
     each of the four surfaces; the sixth rikma and on share the quiet one. */
  .my-month {
    --r1: #d6247f;
    --r2: #2370cd;
    --r3: #c97a00;
    --r4: #6a4ce2;
    --r5: #008f76;
    --r-rest: var(--surface-muted);
    /* A resource is a thread and not another colour in the row. */
    --thread: var(--goldink);
  }
  :global(html.personal.dark) .my-month {
    --r1: #e24d8b;
    --r2: #338ced;
    --r3: #d28e05;
    --r4: #9887ef;
    --r5: #00a888;
  }
  :global(html.business) .my-month {
    --r1: #2370cd;
    --r2: #c97a00;
    --r3: #6a4ce2;
    --r4: #008f76;
    --r5: #ec4647;
  }
  :global(html.business.dark) .my-month {
    --r1: #338ced;
    --r2: #d28e05;
    --r3: #9887ef;
    --r4: #00a888;
    --r5: #e76624;
  }

  /* What stands on the page itself and not on a card: the personal theme's page
     is dark in its light mode too, so the cards' ink would vanish on it. */
  .on-page,
  .on-page :is(h1, a, button, span) {
    color: var(--text);
  }
  h3 {
    font-family: inherit;
  }
  .card {
    border: 1px solid var(--surface-line);
    border-radius: 18px;
    background: var(--surface);
  }
  /* The cloth the page is named after, showing at the edge of the card. */
  .hero {
    position: relative;
    overflow: hidden;
    border-top: 4px solid var(--barbi-pink);
  }
  .figure {
    margin: 0.1em 0 0.15em;
    font-size: clamp(2.5rem, 9vw, 3.75rem);
    font-weight: 800;
    line-height: 1.05;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    color: var(--surface-ink);
  }
  .split {
    display: flex;
    gap: 2px;
    height: 10px;
    margin-top: 0.5rem;
    border-radius: 4px;
    overflow: hidden;
  }
  .split > span {
    flex: 1 1 0;
    min-width: 4px;
  }
  .from-work {
    background: var(--barbi-pink);
  }
  .from-resources {
    background: var(--thread);
  }
  .key {
    display: inline-block;
    width: 10px;
    height: 10px;
    margin-inline-end: 0.4em;
    border-radius: 3px;
  }
  .stitch {
    width: 20px;
    height: 4px;
    vertical-align: middle;
    background: repeating-linear-gradient(90deg, var(--thread) 0 6px, transparent 6px 9px);
  }
  .stitch.dotted {
    background: repeating-linear-gradient(90deg, var(--surface-muted) 0 3px, transparent 3px 7px);
  }
  .key.planned {
    border: 1.5px dashed var(--surface-muted);
  }

  .tiles {
    margin: 0;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1px;
    border-radius: 12px;
    overflow: hidden;
    background: var(--surface-line);
  }
  .tiles > div {
    padding: 0.7rem 0.9rem;
    background: var(--surface-2);
  }
  /* Five in rows of two: the last, which is money, takes a whole one. */
  .tiles > div:last-child {
    grid-column: 1 / -1;
  }
  @media (min-width: 640px) {
    .tiles {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }
  @media (min-width: 768px) {
    .tiles {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  dt {
    font-size: 0.875rem;
    color: var(--surface-muted);
  }
  dd {
    margin: 0;
  }
  .value {
    display: block;
    font-size: 1.5rem;
    font-weight: 700;
    line-height: 1.3;
    font-variant-numeric: tabular-nums;
    color: var(--surface-ink);
  }
  a.value {
    text-decoration: underline;
    text-decoration-color: var(--surface-line);
    text-underline-offset: 0.2em;
  }
  a.value:hover {
    text-decoration-color: var(--surface-accent);
  }
  .note {
    display: block;
    font-size: 0.8125rem;
    color: var(--surface-muted);
  }

  .segments {
    display: inline-flex;
    padding: 3px;
    border-radius: 12px;
    background: var(--surface-2);
  }
  .segments button {
    min-height: 2.25rem;
    padding: 0 0.85rem;
    border-radius: 9px;
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--surface-muted);
  }
  .segments button[aria-pressed='true'] {
    background: var(--surface);
    color: var(--surface-ink);
    box-shadow: 0 0 0 1px var(--surface-line);
  }
  .chip {
    min-height: 2.25rem;
    padding: 0 0.85rem;
    border-radius: 999px;
    border: 1px solid var(--surface-line);
    font-size: 0.875rem;
    color: var(--surface-ink);
  }
  .chip[aria-pressed='true'] {
    border-color: var(--surface-accent);
    box-shadow: inset 0 0 0 1px var(--surface-accent);
  }
  .turn {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border-radius: 999px;
  }
  .turn:hover {
    background: color-mix(in srgb, currentColor 14%, transparent);
  }
  .action {
    display: inline-flex;
    align-items: center;
    min-height: 2.5rem;
    padding: 0 1.1rem;
    border-radius: 12px;
    background: var(--barbi-pink);
    color: var(--gold);
    font-weight: 700;
  }
  .action.quiet {
    background: none;
    border: 1px solid var(--surface-accent);
    color: var(--surface-accent);
  }
  button:focus-visible,
  a:focus-visible {
    outline: 2px solid var(--surface-accent);
    outline-offset: 2px;
  }

  .day-panel {
    /* Clear of the bar at the bottom of the screen. */
    scroll-margin-bottom: 7rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--surface-line);
  }
  @media (min-width: 1024px) {
    .day-panel {
      padding: 0 1rem;
      border-top: 0;
      border-inline-start: 1px solid var(--surface-line);
    }
  }
  .rows > :global(li + li) {
    border-top: 1px solid var(--surface-line);
  }
  .track {
    flex: 1;
    height: 8px;
    border-radius: 4px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .track > span {
    display: block;
    height: 100%;
    border-radius: 4px;
  }
</style>
