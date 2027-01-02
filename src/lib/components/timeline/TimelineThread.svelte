<!--
  A mission's conversation with its story in it (docs/inprogress/PLAN_RIKMA_TIMELINE_CHAT.md):
  cards for what happened, between what was said. Everything is read-only but the
  composer; signing stays on the vote's own page, one link away.
-->
<script lang="ts">
  import { onDestroy, onMount, tick, untrack } from 'svelte';
  import { invalidate } from '$app/navigation';
  import { toast } from 'svelte-sonner';
  import { SendHorizontal } from '@lucide/svelte';
  import { t, locale } from '$lib/translations';
  import { LOCALE_INFO, isLocale, DEFAULT_LOCALE } from '$lib/i18n/locales.js';
  import { nameOf } from '$lib/translation/memberName';
  import { executeAction } from '$lib/client/actionClient';
  import { voteHref } from '$lib/notices/links';
  import { ForumTyping } from '$lib/realtime/typing.svelte';
  import { foldRuns, foldTimers, joinPages, pinnedOf, windowStream, type MessagePages } from '$lib/timeline/stream';
  import type { MessageItem, MessageSource, SubjectTimeline, TimelineFold, TimelineItem } from '$lib/timeline/types';
  import TimelineCard from './TimelineCard.svelte';
  import TimelineMessage from './TimelineMessage.svelte';
  import type { TimelineView } from './view';

  let {
    forumId,
    projectId,
    subjectId,
    uid,
    timeline
  }: {
    /** The conversation that was opened: where a message goes unless the reader picks another. */
    forumId: string;
    projectId: string;
    /** `bm-…` | `om-…` | `pendm-…` */
    subjectId: string;
    uid: string;
    timeline: SubjectTimeline;
  } = $props();

  const STEP = 40;

  // The server has no idea of the reader's time zone: both sides start from UTC,
  // and the reader's own takes over once the page is theirs.
  let zone = $state<string | undefined>('UTC');
  onMount(() => {
    zone = undefined;
  });
  let intl = $derived(LOCALE_INFO[isLocale($locale) ? $locale : DEFAULT_LOCALE].intl);
  let dayKey = $derived(new Intl.DateTimeFormat('en-CA', { timeZone: zone, dateStyle: 'short' }));
  let timeFormat = $derived(new Intl.DateTimeFormat(intl, { timeZone: zone, hour: '2-digit', minute: '2-digit', hour12: false }));
  let dateFormat = $derived(new Intl.DateTimeFormat(intl, { timeZone: zone, day: 'numeric', month: 'long', year: 'numeric' }));
  let numberFormat = $derived(new Intl.NumberFormat(intl, { maximumFractionDigits: 2 }));
  const dayOf = (iso: string) => dayKey.format(new Date(iso));

  let people = $derived(new Map(timeline.people.map((p) => [p.id, p])));
  let view = $derived<TimelineView>({
    projectId,
    currency: timeline.currency,
    name: (id) => (id && people.has(id) ? $nameOf(people.get(id)) : '') || $t('timeline.someone'),
    time: (iso) => timeFormat.format(new Date(iso)),
    date: (iso) => dateFormat.format(new Date(iso)),
    number: (n) => numberFormat.format(n)
  });

  /** Everything up to the last time the reader scrolled back; the fresh page lies over it. */
  let held = $state.raw<MessagePages | null>(null);
  let pending = $state.raw<MessageItem[]>([]);
  let count = $state(STEP);
  let onlyMessages = $state(false);
  let loadingEarlier = $state(false);

  let pages = $derived(joinPages(held, timeline));
  let cards = $derived(foldTimers(timeline.cards, dayOf));
  let win = $derived(
    windowStream(onlyMessages ? cards.filter((c) => c.type === 'message') : cards, pages.messages, {
      count,
      exhausted: pages.nextBefore === null
    })
  );
  let entries = $derived(foldRuns([...win.items, ...pending]));
  let pinned = $derived(pinnedOf(timeline.cards));
  let allPinned = $state(false);
  let openFolds = $state<Record<string, boolean>>({});

  /** A fold can span many days: it names them itself, and whoever follows it starts anew. */
  function startsDay(i: number): boolean {
    const entry = entries[i];
    const prev = entries[i - 1];
    if (entry.type === 'fold') return false;
    return !prev || prev.type === 'fold' || dayOf(prev.at) !== dayOf(entry.at);
  }
  const foldLabel = (fold: TimelineFold) =>
    `${$t('timeline.fold', { count: fold.items.length })} · ${dateFormat.formatRange(new Date(fold.items[0].at), new Date(fold.at))}`;

  const cardTitle = (item: TimelineItem) =>
    item.type === 'change'
      ? $t(item.data.mode === 'archive' ? 'timeline.card.remove' : 'timeline.card.edit')
      : item.type === 'message'
        ? ''
        : $t(`timeline.card.${item.type}`);

  function placeOf(source: MessageSource | null | undefined): string {
    if (!source) return '';
    if (source.kind === 'candidacy') return $t('timeline.place.candidacy', { name: view.name(source.userId) });
    if (source.kind === 'act') return source.name ? $t('timeline.place.act', { name: source.name }) : $t('timeline.card.act');
    return $t(`timeline.place.${source.kind}`);
  }
  const sourceOf = (m: MessageItem) => m.data.source ?? (m.data.forumId ? timeline.forums[m.data.forumId] : null);

  // ── The reader's place in the stream ──
  let box = $state<HTMLElement>();
  let atBottom = true;
  const toBottom = () => box?.scrollTo({ top: box.scrollHeight });

  function onscroll() {
    if (!box) return;
    atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    if (box.scrollTop < 120) void showEarlier();
  }

  let failed = $state(false);
  async function showEarlier(retry = false) {
    if (loadingEarlier || !win.hasEarlier || (failed && !retry)) return;
    loadingEarlier = true;
    failed = false;
    if (win.needsFetch && pages.nextBefore) {
      const from = pages;
      const result = await executeAction(
        'getSubjectTimeline',
        { projectId, kind: 'mission', id: subjectId, before: from.nextBefore!, forumIds: Object.keys(timeline.forums) },
        { skipUpdateStrategy: true, showErrorToast: false }
      );
      if (!result.success || !result.data) {
        failed = true;
        loadingEarlier = false;
        return;
      }
      held = { messages: [...result.data.messages, ...from.messages], nextBefore: result.data.nextBefore };
    }
    // What was being read stays where it is; the earlier part grows above it.
    const before = box ? box.scrollHeight - box.scrollTop : 0;
    count += STEP;
    await tick();
    if (box) box.scrollTop = box.scrollHeight - before;
    loadingEarlier = false;
  }

  let newest = $derived(entries[entries.length - 1]?.key);
  $effect(() => {
    void newest;
    if (untrack(() => atBottom)) toBottom();
  });

  // ── Writing ──
  let target = $state<string | null>(null);
  let goesTo = $derived(target && timeline.forums[target] ? target : forumId);
  let goesToSource = $derived(timeline.forums[goesTo]);
  let severalPlaces = $derived(Object.keys(timeline.forums).length > 1);
  let text = $state('');
  let field = $state<HTMLTextAreaElement>();

  let typing = $state.raw<ForumTyping | null>(null);
  $effect(() => {
    const tp = new ForumTyping(goesTo);
    typing = tp;
    return tp.start();
  });
  let typingText = $derived.by(() => {
    const names = typing?.names ?? [];
    if (!names.length) return '';
    return names.every(Boolean) ? $t('lev.diun.typing', { names: names.join(', ') }) : $t('lev.diun.typingSomeone');
  });

  function replyTo(m: MessageItem) {
    target = m.data.forumId;
    field?.focus();
  }

  let alive = true;
  onDestroy(() => {
    alive = false;
  });

  async function send() {
    const message = text.trim();
    if (!message) return;
    const to = goesTo;
    const item: MessageItem = {
      key: `pending:${Date.now()}`,
      at: new Date().toISOString(),
      type: 'message',
      subject: { kind: 'forum', id: to },
      actorId: uid,
      data: { text: message, author: null, forumId: to, source: null, pending: true }
    };
    typing?.stopped();
    text = '';
    atBottom = true;
    pending = [...pending, item];

    const result = await executeAction(
      'createChatMessage',
      { forumId: to, message },
      { skipUpdateStrategy: true, showErrorToast: false }
    );
    if (!alive) return;
    if (result.success) {
      await invalidate(`app:forum:${forumId}`);
      void invalidate('app:forums');
    } else {
      // Their words come back to the box, unless they already began others.
      text = text ? `${message}\n${text}` : message;
      toast.warning($t('common.forumThread.error'));
    }
    pending = pending.filter((p) => p.key !== item.key);
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void send();
    }
  }
</script>

{#snippet row(item: TimelineItem)}
  {#if item.type === 'message'}
    {@const person = people.get(item.actorId ?? '')}
    {@const to = item.data.forumId}
    <TimelineMessage
      {item}
      {view}
      name={(item.data.author ? $nameOf(item.data.author) : '') || view.name(item.actorId)}
      pic={person?.pic ?? null}
      mine={item.actorId === uid}
      place={to === forumId ? '' : placeOf(sourceOf(item))}
      onReply={to && to !== goesTo && !item.data.pending ? () => replyTo(item) : undefined}
    />
  {:else}
    <TimelineCard {item} {view} />
  {/if}
{/snippet}

<div class="flex h-full min-h-0 flex-col overflow-hidden rounded-xl bg-gray-900/70 business-day:bg-white">
  {#if pinned.length}
    <section aria-label={$t('timeline.waiting')} class="border-b border-gold/30 bg-gold/10 business-day:border-amber-300 business-day:bg-amber-50 px-3 py-2 text-sm">
      <ul class="max-h-40 space-y-1 overflow-y-auto">
        {#each allPinned ? pinned : pinned.slice(0, 1) as item (item.key)}
          <li>
            <a
              href={voteHref(projectId, item.open!.voteKind, item.subject.id)}
              class="flex flex-wrap items-baseline gap-x-2 rounded text-pink-50 business-day:text-slate-800 hover:text-night-gold"
            >
              <strong class="text-night-gold">{$t('timeline.waiting')}</strong>
              <span>{cardTitle(item)}</span>
              {#if item.open?.deadline}
                <span class="text-xs text-pink-100/70 business-day:text-slate-600">{$t('timeline.clock', { date: view.date(item.open.deadline) })}</span>
              {/if}
            </a>
          </li>
        {/each}
      </ul>
      {#if pinned.length > 1}
        <button
          type="button"
          aria-expanded={allPinned}
          onclick={() => (allPinned = !allPinned)}
          class="mt-1 text-xs font-bold text-night-gold underline"
        >
          {allPinned ? $t('timeline.less') : $t('timeline.more', { count: pinned.length - 1 })}
        </button>
      {/if}
    </section>
  {/if}

  <div class="flex justify-end border-b border-night-line/10 px-3 py-1.5">
    <label class="flex cursor-pointer items-center gap-2 text-xs text-pink-100/80 business-day:text-slate-600">
      <input type="checkbox" bind:checked={onlyMessages} class="accent-pink-500" />
      {$t('timeline.onlyMessages')}
    </label>
  </div>

  <div bind:this={box} {onscroll} class="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-3">
    {#if win.hasEarlier}
      <div class="pb-3 text-center">
        <button
          type="button"
          disabled={loadingEarlier}
          onclick={() => showEarlier(true)}
          class="rounded-full border border-night-line/15 px-4 py-1.5 text-xs text-pink-100/80 business-day:text-slate-600 hover:border-gold hover:text-night-gold disabled:opacity-60"
        >
          {loadingEarlier ? $t('common.chat.loading') : $t('timeline.earlier')}
        </button>
        {#if failed}<p role="alert" class="mt-1 text-xs text-night-gold">{$t('timeline.earlierError')}</p>{/if}
      </div>
    {/if}

    {#if !entries.length}
      <p class="py-8 text-center text-sm text-pink-100/60 business-day:text-slate-600">{$t('common.chat.noMessages')}</p>
    {/if}

    <ol class="space-y-3">
      {#each entries as entry, i (entry.key)}
        {#if startsDay(i)}
          <li class="flex items-center gap-3 pt-1 text-xs text-pink-100/60 business-day:text-slate-600">
            <span class="h-px flex-1 bg-night-line/10"></span>{view.date(entry.at)}<span class="h-px flex-1 bg-night-line/10"></span>
          </li>
        {/if}
        <li>
          {#if entry.type === 'fold'}
            <button
              type="button"
              aria-expanded={!!openFolds[entry.key]}
              onclick={() => (openFolds[entry.key] = !openFolds[entry.key])}
              class="w-full rounded-lg border border-dashed border-night-line/15 px-3 py-2 text-sm text-pink-100/75 business-day:text-slate-600 hover:border-gold/50 hover:text-night-gold"
            >
              {openFolds[entry.key] ? $t('timeline.less') : foldLabel(entry)}
            </button>
            {#if openFolds[entry.key]}
              <ol class="mt-2 space-y-2">
                {#each entry.items as item (item.key)}
                  <li>
                    <p class="px-1 text-xs text-pink-100/50 business-day:text-slate-600">{view.date(item.at)}</p>
                    {@render row(item)}
                  </li>
                {/each}
              </ol>
            {/if}
          {:else}
            {@render row(entry)}
          {/if}
        </li>
      {/each}
    </ol>
  </div>

  <form
    class="border-t border-night-line/10 bg-gray-800/60 business-day:bg-night px-3 py-3"
    onsubmit={(e) => {
      e.preventDefault();
      void send();
    }}
  >
    {#if typingText}<p aria-live="polite" class="mb-1 text-xs italic text-night-gold">{typingText}</p>{/if}
    {#if severalPlaces && goesToSource}
      <p class="mb-1.5 flex flex-wrap items-baseline gap-x-2 text-xs text-pink-100/75 business-day:text-slate-600">
        <span>{$t('timeline.goesTo', { place: placeOf(goesToSource) })}</span>
        {#if goesToSource.kind === 'candidacy'}
          <strong class="text-night-gold">{$t('timeline.candidateReads', { name: view.name(goesToSource.userId) })}</strong>
        {/if}
        {#if goesTo !== forumId}
          <button type="button" class="font-bold text-night-gold underline" onclick={() => (target = null)}>
            {$t('timeline.backHere')}
          </button>
        {/if}
      </p>
    {/if}
    <div class="flex items-end gap-2">
      <textarea
        bind:this={field}
        bind:value={text}
        oninput={() => (text ? typing?.ping() : typing?.stopped())}
        onblur={() => typing?.stopped()}
        {onkeydown}
        dir="auto"
        rows="1"
        placeholder={$t('lev.diun.labelForum')}
        aria-label={$t('lev.diun.labelForum')}
        class="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-gray-600/40 bg-gray-700/40 business-day:border-night-line business-day:bg-white px-3 py-2.5 text-base text-night-ink placeholder-gray-400 business-day:placeholder-gray-600 [field-sizing:content] focus:border-barbi/60 focus:outline-none focus:ring-2 focus:ring-barbi/40"
      ></textarea>
      <button
        type="submit"
        disabled={!text.trim()}
        aria-label={$t('timeline.send')}
        class="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-fuchsia-600 to-pink-600 text-white transition hover:from-fuchsia-500 hover:to-pink-500 disabled:opacity-50"
      >
        <SendHorizontal size={20} class="rtl:-scale-x-100" aria-hidden="true" />
      </button>
    </div>
  </form>
</div>
