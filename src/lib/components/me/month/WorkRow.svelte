<script>
  /**
   * WorkRow — one stretch of work: when, on what, how long, what it is worth and
   * where it stands. The day under the calendar and the list both read as rows of it.
   */
  import { t } from '$lib/translations';
  import { missionHref } from '$lib/notices/links';

  /**
   * @typedef {Object} Props
   * @property {import('$lib/me/activity.js').WorkPiece} piece
   * @property {import('$lib/me/activity.js').Work} work
   * @property {string} color - the rikma's
   * @property {import('./format.js').MonthFormat} fmt
   */

  /** @type {Props} */
  let { piece, work, color, fmt } = $props();

  let session = $derived(piece.session);
  let mission = $derived(work.missions[session.missionId]);
  let rikma = $derived(work.rikmas[session.rikmaId]);
</script>

<li class="flex gap-3 py-2.5">
  <span class="mt-1 w-1 shrink-0 rounded-full" style:background={color} aria-hidden="true"></span>
  <div class="min-w-0 flex-1">
    <div class="flex items-baseline justify-between gap-3">
      <p class="min-w-0 font-semibold text-surfaceInk" dir="auto">
        {#if mission?.name && rikma?.id}
          <a class="name-link" href={missionHref(rikma.id, mission.id)}>{mission.name}</a>
        {:else}
          {mission?.name || $t('me.month.noMission')}
        {/if}
      </p>
      <p class="shrink-0 font-semibold tabular-nums text-surfaceInk">
        {$t('me.month.hoursShort', { hours: fmt.hours(piece.hours) })}
      </p>
    </div>
    <div class="flex items-baseline justify-between gap-3 text-sm text-surfaceMuted">
      <p class="min-w-0">
        <bdi>{fmt.time(piece.startMs)}–{fmt.time(piece.stopMs)}</bdi>
        {#if rikma?.name}
          · <a class="name-link" href="/moach/{rikma.id}" dir="auto">{rikma.name}</a>
        {/if}
      </p>
      <p class="shrink-0 tabular-nums">
        {#if session.rate === null}
          {$t('me.month.noRate')}
        {:else}
          {fmt.money(piece.hours * session.rate, rikma?.currency)}
        {/if}
      </p>
    </div>
    {#if session.state !== 'filed'}
      <p class="text-xs text-surfaceMuted">{$t(`me.month.state.${session.state}`)}</p>
    {/if}
    {#if session.acts.length}
      <p class="mt-1 text-sm text-surfaceMuted" dir="auto">{session.acts.join(' · ')}</p>
    {/if}
    {#if session.note}
      <p class="mt-1 whitespace-pre-line text-sm text-surfaceInk" dir="auto">{session.note}</p>
    {/if}
    {#each session.links as link (link)}
      <p class="mt-1 truncate text-sm">
        <a
          class="text-[color:var(--surface-accent)] underline"
          dir="ltr"
          href={link}
          target="_blank"
          rel="noopener noreferrer">{link.replace(/^https?:\/\//, '')}</a
        >
      </p>
    {/each}
  </div>
</li>
