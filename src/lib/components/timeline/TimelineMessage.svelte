<script lang="ts">
  import { Reply } from '@lucide/svelte';
  import { t } from '$lib/translations';
  import MessageBody from '$lib/celim/MessageBody.svelte';
  import Spinner from '$lib/celim/Spinner.svelte';
  import type { MessageItem } from '$lib/timeline/types';
  import type { TimelineView } from './view';

  let {
    item,
    view,
    name,
    pic,
    mine,
    place = '',
    onReply
  }: {
    item: MessageItem;
    view: TimelineView;
    name: string;
    pic: string | null;
    mine: boolean;
    /** Where it was written, when that is not the conversation being answered. */
    place?: string;
    onReply?: () => void;
  } = $props();
</script>

<article class="flex items-end gap-2 {mine ? 'flex-row-reverse' : ''}">
  <img src={pic || '/favicon.ico'} alt="" class="h-7 w-7 shrink-0 rounded-full object-cover" />
  <div class="flex min-w-0 max-w-[80%] flex-col md:max-w-[70%] {mine ? 'items-end' : 'items-start'}">
    <p class="px-1 text-xs text-pink-100/65 business-day:text-slate-600">
      <bdi class="font-semibold text-pink-100/90 business-day:text-slate-800">{name}</bdi>{#if place}<span>{' · '}<bdi>{place}</bdi></span>{/if}
    </p>
    <div
      dir="auto"
      class="max-w-full rounded-2xl px-3 py-2 text-sm [overflow-wrap:anywhere] md:text-base {mine
        ? 'rounded-ee-none bg-gradient-to-br from-blue-600 to-blue-700 text-white'
        : 'rounded-es-none bg-gray-200 text-gray-800'}"
    >
      <MessageBody message={item.data.text} />
    </div>
    <p class="flex items-center gap-2 px-1 pt-0.5 text-xs text-pink-100/60 business-day:text-slate-600">
      {#if item.data.pending}
        <Spinner size={12} />
      {:else}
        <time datetime={item.at}>{view.time(item.at)}</time>
      {/if}
      {#if onReply}
        <button type="button" onclick={onReply} class="inline-flex items-center gap-1 rounded px-1 py-0.5 hover:text-night-gold">
          <Reply size={13} class="rtl:-scale-x-100" aria-hidden="true" />
          {$t('timeline.reply')}
        </button>
      {/if}
    </p>
  </div>
</article>
