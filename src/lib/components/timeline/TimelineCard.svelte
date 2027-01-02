<script lang="ts">
  import {
    ArrowLeftRight,
    CalendarClock,
    CircleCheck,
    FilePenLine,
    Hourglass,
    ListChecks,
    Megaphone,
    Play,
    Signature,
    Sparkles,
    Timer,
    UserPlus
  } from '@lucide/svelte';
  import { t } from '$lib/translations';
  import Money from '$lib/components/money/Money.svelte';
  import { voteHref } from '$lib/notices/links';
  import type { CardType, TimelineItem } from '$lib/timeline/types';
  import TermChanges from './TermChanges.svelte';
  import type { TimelineView } from './view';

  let { item, view }: { item: Exclude<TimelineItem, { type: 'message' }>; view: TimelineView } = $props();

  const ICON: Record<Exclude<CardType, 'message'>, typeof Play> = {
    proposal: Sparkles,
    round: ArrowLeftRight,
    signatures: Signature,
    candidacy: UserPlus,
    published: Megaphone,
    started: Play,
    act: ListChecks,
    timerSession: Timer,
    hours: Hourglass,
    finished: CircleCheck,
    change: FilePenLine
  };
  let Icon = $derived(ICON[item.type]);

  // A noun and then the name, never a verb: no language has to guess a gender.
  let title = $derived(
    item.type === 'change'
      ? $t(item.data.mode === 'archive' ? 'timeline.card.remove' : 'timeline.card.edit')
      : $t(`timeline.card.${item.type}`)
  );
  let who = $derived(
    item.type === 'started' ? item.data.assigneeId : item.type === 'candidacy' ? item.data.candidateId : item.actorId
  );
  const names = (ids: string[]) => ids.map((id) => view.name(id)).join(', ');
</script>

{#snippet amounts(hours: number | null, rate: number | null)}
  {#if hours !== null}<span>{$t('timeline.hours', { amount: view.number(hours) })}</span>{/if}
  {#if rate !== null}
    <span>{$t('timeline.field.perhour')} <Money amount={rate} currency={view.currency} /></span>
  {/if}
{/snippet}

<article
  class="rounded-lg border px-3 py-2.5 text-pink-50 business-day:text-slate-800 {item.open?.waitingForMe
    ? 'border-gold/60 bg-gold/10 business-day:border-amber-400 business-day:bg-amber-50'
    : item.open
      ? 'border-barbi/40 bg-barbi/10'
      : 'border-night-line/10 bg-night-card/[0.045]'}"
>
  <header class="flex items-start gap-2">
    <Icon size={16} class="mt-0.5 shrink-0 text-night-gold" aria-hidden="true" />
    <!-- Not a heading: the site draws those in its display face, unreadable at this size. -->
    <p class="min-w-0 flex-1 text-base font-bold text-night-ink">
      {title}{#if who}<span class="font-normal text-pink-100/75 business-day:text-slate-600">{' · '}<bdi>{view.name(who)}</bdi></span>{/if}
    </p>
    <time datetime={item.at} class="shrink-0 text-xs text-pink-100/60 business-day:text-slate-600">{view.time(item.at)}</time>
  </header>

  <div class="ps-6 text-sm text-pink-100/85 business-day:text-slate-800">
    {#if item.type === 'proposal'}
      <p class="font-semibold text-night-ink"><bdi>{item.data.name}</bdi></p>
      <p class="flex flex-wrap gap-x-3">{@render amounts(item.data.hours, item.data.rate)}</p>
    {:else if item.type === 'round'}
      <TermChanges diff={item.data.diff} {view} />
      {#if item.data.why}<p class="mt-1 whitespace-pre-line"><bdi>{item.data.why}</bdi></p>{/if}
    {:else if item.type === 'signatures'}
      {#if item.data.signed.length}<p>{$t('timeline.signed', { names: names(item.data.signed) })}</p>{/if}
      {#if item.data.objected.length}<p>{$t('timeline.objected', { names: names(item.data.objected) })}</p>{/if}
      {#each item.data.notes as note, i (i)}
        <p class="mt-1"><bdi class="text-pink-100/65 business-day:text-slate-600">{view.name(note.userId)}:</bdi> <bdi>{note.text}</bdi></p>
      {/each}
    {:else if item.type === 'candidacy'}
      <p>{$t(`timeline.candidacy.${item.data.state}`)}</p>
      <TermChanges diff={item.data.diff} {view} />
    {:else if item.type === 'published'}
      <p class="font-semibold text-night-ink"><bdi>{item.data.name}</bdi></p>
      {#if item.data.approved}<p>{$t(`timeline.approved.${item.data.approved}`)}</p>{/if}
    {:else if item.type === 'started'}
      <p class="flex flex-wrap gap-x-3">{@render amounts(item.data.hours, item.data.rate)}</p>
    {:else if item.type === 'act'}
      <p class="font-semibold text-night-ink"><bdi>{item.data.name}</bdi></p>
      {#if item.data.doers.length}<p>{$t('timeline.doers', { names: names(item.data.doers) })}</p>{/if}
      <p>{$t(item.data.confirmed ? 'timeline.act.confirmed' : item.data.done ? 'timeline.act.done' : 'timeline.act.open')}</p>
    {:else if item.type === 'timerSession'}
      <p class="flex flex-wrap gap-x-3">
        <span>{$t('timeline.hours', { amount: view.number(item.data.hours) })}</span>
        {#if item.data.sessions > 1}<span>{$t('timeline.sessions', { count: item.data.sessions })}</span>{/if}
      </p>
      {#if item.data.note}<p class="mt-1 whitespace-pre-line"><bdi>{item.data.note}</bdi></p>{/if}
    {:else if item.type === 'hours'}
      <p class="flex flex-wrap gap-x-3">{@render amounts(item.data.hours, item.data.rate)}</p>
      {#if item.data.why}<p class="mt-1 whitespace-pre-line"><bdi>{item.data.why}</bdi></p>{/if}
      <p>{$t(`timeline.claim.${item.data.state}`)}</p>
      {#if item.data.approved}<p>{$t(`timeline.approved.${item.data.approved}`)}</p>{/if}
    {:else if item.type === 'finished'}
      <p class="flex flex-wrap gap-x-3">
        {@render amounts(item.data.hours, item.data.rate)}
        {#if item.data.total !== null}
          <span>{$t('timeline.total')} <Money amount={item.data.total} currency={view.currency} /></span>
        {/if}
      </p>
    {:else if item.type === 'change'}
      {#if item.data.why}<p class="whitespace-pre-line"><bdi>{item.data.why}</bdi></p>{/if}
      <TermChanges diff={item.data.diff} {view} />
      {#if item.data.endsMembership}
        <p class="mt-1 text-night-gold">{$t('timeline.endsMembership', { name: view.name(item.data.memberId) })}</p>
      {/if}
      {#if item.data.closed}<p>{$t('timeline.voteClosed')}</p>{/if}
    {/if}

    {#if item.open}
      <footer class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-night-line/10 pt-2 text-xs">
        {#if item.open.waitingForMe}<strong class="text-night-gold">{$t('timeline.waiting')}</strong>{/if}
        {#if item.open.signed.length}<span>{$t('timeline.signed', { names: names(item.open.signed) })}</span>{/if}
        {#if item.open.deadline}
          <span class="inline-flex items-center gap-1">
            <CalendarClock size={13} aria-hidden="true" />
            {$t('timeline.clock', { date: `${view.date(item.open.deadline)} ${view.time(item.open.deadline)}` })}
          </span>
        {/if}
        <a
          href={voteHref(view.projectId, item.open.voteKind, item.subject.id)}
          class="ms-auto rounded-full border border-night-gold/50 px-3 py-1 font-bold text-night-gold transition hover:bg-gold/15"
        >
          {$t('timeline.openVote')}
        </a>
      </footer>
    {/if}
  </div>
</article>
