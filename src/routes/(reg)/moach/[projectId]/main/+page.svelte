<!--
  The Pulse — the rikma's home page (moach redesign step 2). First what waits
  for the member here and their own open work, then who is working right now,
  then what the rikma is about. The waiting list is streamed from the server
  (+page.server.ts), so the page paints at once.
-->
<script>
  import { t, locale } from '$lib/translations';
  import { lang } from '$lib/stores/lang.js';
  import { nameOf } from '$lib/translation/memberName';
  import { projectTimersStore } from '$lib/stores/projectTimers.js';
  import RichText from '$lib/celim/ui/richText.svelte';
  import Tile from '$lib/celim/tile.svelte';

  let { data } = $props();

  let projectBase = $derived(data.projectBase);
  let projectId = $derived(data.projectId);
  let vallues = $derived(projectBase?.vallues?.data || []);
  let members = $derived(projectBase?.user_1s?.data ?? []);

  // Who is working right now: the running timers the layout already loads.
  let running = $derived.by(() => {
    const timers = $projectTimersStore[projectId]?.data?.timers?.data ?? [];
    return timers
      .filter((tm) => tm.attributes?.isActive)
      .map((tm) => {
        const mission = tm.attributes?.mesimabetahalich?.data;
        const uid = mission?.attributes?.users_permissions_user?.data?.id;
        return {
          id: tm.id,
          member: members.find((m) => String(m.id) === String(uid)) ?? null,
          mission: mission?.attributes?.name ?? ''
        };
      })
      .filter((r) => r.member);
  });

  function when(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat($locale || undefined, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    }).format(d);
  }

  function day(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat($locale || undefined, { day: 'numeric', month: 'short' }).format(d);
  }

  let innerWidth = $state(0);
</script>

<svelte:head>
  <title>{projectBase?.projectName ? `${projectBase.projectName} · ` : ''}{$t('moach.nav.door.pulse')} · 1lev1</title>
</svelte:head>

<svelte:window bind:innerWidth />

{#if projectBase}
  <div class="mx-auto max-w-4xl space-y-6 text-start">
    <!-- What waits for me here -->
    <section class="rounded-2xl border border-barbi/40 bg-slate-950/70 p-4 shadow-lg sm:p-5" aria-labelledby="pulse-waiting">
      <h2 id="pulse-waiting" class="mb-3 flex items-center gap-2 bg-transparent text-lg font-black text-gold">
        {$t('moach.pulse.waitingTitle')}
      </h2>
      {#await data.pulse}
        <div class="space-y-2" aria-busy="true">
          <div class="h-16 animate-pulse rounded-xl bg-white/5"></div>
          <div class="h-16 animate-pulse rounded-xl bg-white/5"></div>
          <p class="text-xs text-slate-400">{$t('moach.pulse.loading')}</p>
        </div>
      {:then pulse}
        {#if !pulse}
          <p class="text-sm text-red-300">{$t('moach.pulse.failed')}</p>
        {:else}
          {#if pulse.waiting.length === 0}
            <p class="rounded-xl bg-white/5 p-3 text-sm text-slate-300">{$t('moach.pulse.nothingWaiting')}</p>
          {:else}
            <ul class="space-y-2">
              {#each pulse.waiting as row, i (i)}
                <li class="rounded-xl border p-3 {row.urgent ? 'border-barbi/60 bg-barbi/10' : 'border-white/10 bg-white/5'}">
                  <div class="flex flex-wrap items-start gap-3">
                    <div class="min-w-0 flex-1">
                      <p class="text-sm font-bold text-white sm:text-base" dir="auto">
                        {row.sentence}{#if row.count > 1}<span class="ms-1 text-xs text-slate-400">×{row.count}</span>{/if}
                      </p>
                      {#if row.details}
                        <p class="mt-0.5 text-xs text-slate-300" dir="auto">{row.details}</p>
                      {/if}
                      {#if row.figures.length}
                        <div class="mt-1.5 flex flex-wrap gap-1.5">
                          {#each row.figures as fig}
                            <span class="rounded-full border border-gold/30 px-2 py-0.5 text-xs text-gold">{fig}</span>
                          {/each}
                        </div>
                      {/if}
                      {#if row.deadline}
                        <p class="mt-1.5 text-xs {row.silenceApproves ? 'text-mturk' : 'text-slate-400'}">
                          {#if row.silenceApproves}
                            {$t('moach.pulse.silenceApproves', { when: when(row.deadline) })}
                          {:else if row.waitsForSignature}
                            {$t('moach.pulse.waitsForSignature')}
                          {:else}
                            {$t('moach.pulse.deadline', { when: when(row.deadline) })}
                          {/if}
                        </p>
                      {/if}
                    </div>
                    <a
                      href={row.link}
                      class="shrink-0 rounded-full bg-barbi px-4 py-1.5 text-sm font-bold text-gold transition-colors hover:bg-gold hover:text-barbi"
                    >
                      {$t('moach.pulse.answer')}
                    </a>
                  </div>
                </li>
              {/each}
            </ul>
            {#if pulse.totalWaiting > pulse.waiting.length}
              <a href="/moach/{projectId}/votes" class="mt-2 inline-block text-sm font-bold text-gold hover:underline">
                {$t('moach.pulse.more', { count: pulse.totalWaiting - pulse.waiting.length })}
              </a>
            {/if}
          {/if}
          {#if pulse.unavailable.length}
            <p class="mt-2 text-xs text-slate-400">{$t('moach.pulse.partial')}</p>
          {/if}
        {/if}
      {/await}
    </section>

    <div class="grid gap-6 md:grid-cols-2">
      <!-- My own open work here -->
      <section class="rounded-2xl border border-white/10 bg-slate-950/60 p-4 sm:p-5" aria-labelledby="pulse-mine">
        <h2 id="pulse-mine" class="mb-3 bg-transparent text-lg font-black text-gold">{$t('moach.pulse.mineTitle')}</h2>
        {#await data.pulse}
          <div class="h-12 animate-pulse rounded-xl bg-white/5"></div>
        {:then pulse}
          {#if pulse && (pulse.tasks.length || pulse.dormantSoon.length)}
            <ul class="space-y-1.5">
              {#each pulse.dormantSoon as m (m.id)}
                <li>
                  <a href="/moach/{projectId}/progress" class="block rounded-xl border border-amber-400/40 bg-amber-400/10 p-2.5 text-sm text-amber-100 hover:bg-amber-400/20">
                    {m.daysLeft <= 1
                      ? $t('moach.pulse.dormantTomorrow', { title: m.title })
                      : $t('moach.pulse.dormantSoon', { title: m.title, days: m.daysLeft })}
                  </a>
                </li>
              {/each}
              {#each pulse.tasks as task (task.id)}
                <li>
                  <a href="/moach/{projectId}/acts" class="flex items-center gap-2 rounded-xl p-2.5 text-sm hover:bg-white/10">
                    <span class="min-w-0 flex-1">
                      <span class="block truncate font-bold text-white" dir="auto">{task.title}</span>
                      <span class="block truncate text-xs text-slate-400" dir="auto">{task.missionName}</span>
                    </span>
                    {#if task.overdue}
                      <span class="shrink-0 rounded-full bg-red-500/20 px-2 py-0.5 text-xs font-bold text-red-300">{$t('moach.pulse.overdue')}</span>
                    {:else if task.due}
                      <span class="shrink-0 text-xs text-slate-400">{$t('moach.pulse.due', { when: day(task.due) })}</span>
                    {/if}
                  </a>
                </li>
              {/each}
            </ul>
          {:else if pulse}
            <p class="text-sm text-slate-400">{$t('moach.pulse.noWork')}</p>
          {/if}
        {/await}
      </section>

      <!-- Who is working right now -->
      <section class="rounded-2xl border border-white/10 bg-slate-950/60 p-4 sm:p-5" aria-labelledby="pulse-running">
        <h2 id="pulse-running" class="mb-3 bg-transparent text-lg font-black text-gold">{$t('moach.pulse.runningTitle')}</h2>
        {#if running.length}
          <ul class="space-y-1.5">
            {#each running as r (r.id)}
              <li class="flex items-center gap-2 text-sm">
                <span class="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-green-400" aria-hidden="true"></span>
                <span class="font-bold text-white">{$nameOf(r.member.attributes)}</span>
                {#if r.mission}<span class="truncate text-slate-400" dir="auto">· {r.mission}</span>{/if}
              </li>
            {/each}
          </ul>
        {:else}
          <p class="text-sm text-slate-400">{$t('moach.pulse.noneRunning')}</p>
        {/if}
      </section>
    </div>

    <!-- What the rikma is about -->
    {#if projectBase.publicDescription || projectBase.descripFor || vallues.length}
      <details class="group rounded-2xl border border-white/10 bg-slate-950/60 p-4 sm:p-5" open={!projectBase.publicDescription}>
        <summary class="cursor-pointer list-none text-lg font-black text-gold">
          <span class="me-1 inline-block transition-transform group-open:rotate-90 rtl:-scale-x-100" aria-hidden="true">▸</span>
          {$t('moach.pulse.aboutTitle')}
        </summary>
        <div class="mt-4 space-y-6">
          {#if projectBase.publicDescription}
            <section id="description" class="rounded-xl bg-surface p-6 text-surfaceInk shadow-sm">
              <RichText editable={false} outpot={projectBase.publicDescription} />
            </section>
          {/if}
          {#if projectBase.descripFor}
            <section class="rounded-xl border-t-4 border-primary bg-surface p-6 text-surfaceInk shadow-sm">
              <RichText editable={false} outpot={projectBase.descripFor} />
            </section>
          {/if}
          {#if vallues.length > 0}
            <section class="rounded-xl bg-surface p-6 text-surfaceInk shadow-sm">
              <h3 class="mb-4 text-xl font-bold text-primary">{$t('moach.main.vap')}</h3>
              <div class="flex flex-wrap justify-center gap-2 rounded-lg border border-gold bg-surface2 p-4">
                {#each vallues as vallue}
                  <Tile
                    bg="gold"
                    sm={innerWidth > 500}
                    big={innerWidth > 500}
                    word={vallue.attributes.localizations?.data?.find((l) => l.attributes?.locale == $lang)?.attributes
                      ?.valueName ?? vallue.attributes.valueName}
                  />
                {/each}
              </div>
            </section>
          {/if}
        </div>
      </details>
    {/if}
  </div>
{/if}
