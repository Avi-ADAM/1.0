<!--
  What I am in the middle of: the clock that runs, with its stop; a mission about to be released
  for want of movement; the tasks of today and tomorrow; my next shift. With none of these, the
  missions I hold, in one row.
-->
<script lang="ts">
  import { page } from '$app/state';
  import { t, locale } from '$lib/translations';
  import NavIcon from '$lib/components/nav/NavIcon.svelte';
  import { clock } from '$lib/stores/clock.svelte';
  import { fetchTimers, listenForTimerChanges, timers } from '$lib/stores/timers';
  import { stopMissionTimer } from '$lib/timers/timerControls.js';
  import { elapsedMs, formatClock } from '$lib/timers/elapsed.js';
  import { dayLabel, localDateKey, timeRange } from '$lib/shifts/format';
  import type { DigestPayload } from '$lib/digest/compose';
  import type { MyShift } from '$lib/server/shifts/mine';
  import HomeRow from './HomeRow.svelte';
  import HomeSection from './HomeSection.svelte';

  interface Props {
    work: Pick<DigestPayload['sections'], 'missions' | 'tasks'>;
    shift?: MyShift | null;
  }

  let { work, shift = null }: Props = $props();

  const ROWS = 4;
  const missionHref = (m: { id: string; projectId: string }) =>
    m.projectId ? `/moach/${m.projectId}/progress/${m.id}` : '/me/offerings';

  const running = $derived(work.missions.runningItems);
  const dormant = $derived(work.missions.dormantSoon.slice(0, 2));
  const tasks = $derived(
    work.tasks.items.slice(0, Math.max(1, ROWS - running.length - dormant.length - (shift ? 1 : 0)))
  );
  const holds = $derived(!running.length && !dormant.length && !tasks.length && !shift ? work.missions.active : 0);

  // The clock itself lives in the timers' own store, read only when something runs.
  $effect(() => {
    if (!running.length || !page.data.uid) return;
    void fetchTimers(page.data.uid, fetch);
    return listenForTimerChanges(page.data.uid, fetch) as () => void;
  });
  const timerOf = (id: string) => $timers.find((x: any) => String(x.mId) === id) as any;

  let stopping = $state('');
  let notStopped = $state('');
  async function stop(id: string) {
    if (stopping) return;
    stopping = id;
    notStopped = '';
    if (!(await stopMissionTimer(timerOf(id), page.data.uid))) {
      notStopped = id;
      await fetchTimers(page.data.uid, fetch);
    }
    stopping = '';
  }

  /** "Today", "tomorrow": the list holds no later day. */
  function due(iso: string | null): string {
    if (!iso) return '';
    const day = (at: Date) => localDateKey(at.toISOString(), 'Asia/Jerusalem');
    return new Intl.RelativeTimeFormat($locale || 'he', { numeric: 'auto' }).format(
      day(new Date(iso)) === day(new Date()) ? 0 : 1,
      'day'
    );
  }
</script>

{#snippet face(name: 'task' | 'meet' | 'mission' | 'recent')}<span class="face"><NavIcon {name} size={21} /></span>{/snippet}

{#if running.length || dormant.length || tasks.length || shift || holds}
  <HomeSection title={$t('hub.home.doing')} all={{ href: '/timers', name: $t('hub.home.all.timers') }}>
    <ul class="rows">
      {#each running as m (m.id)}
        {@const timer = timerOf(m.id)}
        {@const on = timer?.running ?? true}
        <HomeRow
          href={missionHref(m)}
          title={m.title}
          rikma={m.projectName}
          note={notStopped === m.id ? $t('hub.home.notStopped') : on ? '' : $t('hub.home.stopped')}
          urgent={notStopped === m.id}
        >
          {#snippet picture()}<span class="face runs"><NavIcon name="recent" size={21} /></span>{/snippet}
          {#snippet action()}
            {#if on}
              <button
                type="button"
                class="pill"
                disabled={!timer || stopping === m.id}
                aria-label={`${$t('timers.proStop')}: ${m.title}`}
                onclick={() => stop(m.id)}
              >
                <span class="square"></span>
                <span class="clock">{timer ? formatClock(elapsedMs(timer, clock.seconds)) : '--:--:--'}</span>
              </button>
            {:else}
              <a class="pill" href="/timers">{$t('hub.home.save')}</a>
            {/if}
          {/snippet}
        </HomeRow>
      {/each}
      {#each dormant as m (m.id)}
        <HomeRow
          href={missionHref(m)}
          title={m.title}
          rikma={m.projectName}
          note={m.daysLeft <= 1 ? $t('hub.brief.dormantTomorrow') : $t('hub.brief.dormantSoon', { count: m.daysLeft })}
          kind={$t('hub.home.kind.mission')}
        >
          {#snippet picture()}{@render face('mission')}{/snippet}
        </HomeRow>
      {/each}
      {#each tasks as task (task.id)}
        <HomeRow
          href={task.url}
          title={task.title}
          sub={task.overdue ? $t('hub.brief.overdue') : due(task.due)}
          rikma={task.projectName}
          urgent={task.overdue}
          kind={$t('hub.home.kind.task')}
        >
          {#snippet picture()}{@render face('task')}{/snippet}
        </HomeRow>
      {/each}
      {#if shift}
        <HomeRow
          href="/me/calendar?show=shifts"
          title={shift.planName || $t('hub.home.kind.shift')}
          sub={`${dayLabel(localDateKey(shift.start, shift.timeZone), $locale || 'he')} ${timeRange(shift.start, shift.end, shift.timeZone, $locale || 'he')}`}
          rikma={shift.projectName}
          kind={$t('hub.home.kind.shift')}
        >
          {#snippet picture()}{@render face('meet')}{/snippet}
        </HomeRow>
      {/if}
      {#if holds}
        <HomeRow
          href="/me/offerings"
          title={$t('hub.home.missions', { count: holds })}
          sub={work.missions.notStarted ? `${work.missions.notStarted} ${$t('hub.brief.notStarted')}` : ''}
        >
          {#snippet picture()}{@render face('mission')}{/snippet}
        </HomeRow>
      {/if}
    </ul>
  </HomeSection>
{/if}

<style>
  .runs {
    --face: conic-gradient(from 40deg, #40e0d0, #ffd828, #ff8c00, #ff0080, #40e0d0);
  }
  .pill {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 16px;
    border: 0;
    border-radius: 22px;
    background: var(--h-fill);
    color: var(--h-fill-ink);
    font: inherit;
    font-size: 16px;
    font-weight: 700;
    text-decoration: none;
    cursor: pointer;
  }
  .pill:disabled {
    cursor: progress;
  }
  .pill:focus-visible {
    outline: 2px solid var(--h-accent);
    outline-offset: 2px;
  }
  .square {
    width: 11px;
    height: 11px;
    border-radius: 2px;
    background: currentColor;
  }
  .clock {
    direction: ltr;
    color: inherit;
    font-variant-numeric: tabular-nums;
  }
</style>
