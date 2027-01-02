<script lang="ts">
  /**
   * Invitations other members sent me through discovery (stage 4). The rikma's
   * open work waits on its join page and as invitation cards on my heart; here
   * is who wrote, and what. "Not for me" is my own label — it binds nobody, and
   * it is what slows down a sender whose invitations mostly miss.
   */
  import { onMount } from 'svelte';
  import { t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import type { IncomingInvite } from '$lib/server/discovery/people';

  let rows = $state<IncomingInvite[]>([]);
  let busyId = $state('');

  onMount(async () => {
    try {
      const res = await executeAction('getIncomingInvites', {});
      if (res.success && res.data?.ready !== false) rows = res.data?.rows ?? [];
    } catch {
      rows = [];
    }
  });

  async function label(r: IncomingInvite) {
    const status = r.status === 'notRelevant' ? 'seen' : 'notRelevant';
    busyId = r.id;
    try {
      const res = await executeAction('setIncomingInviteStatus', { outreachId: r.id, status });
      if (res.success) rows = rows.map((x) => (x.id === r.id ? { ...x, status } : x));
    } finally {
      busyId = '';
    }
  }
</script>

{#if rows.length}
  <section class="rounded-2xl bg-night-card/5 border border-night-line/10 p-4">
    <h2 class="text-sm font-bold">📨 {$t('hub.opps.incoming.title')}</h2>
    <div class="mt-3 space-y-3">
      {#each rows as r (r.id)}
        <article class="rounded-xl bg-night-card/5 border border-night-line/10 p-3 {r.status === 'notRelevant' ? 'opacity-60' : ''}">
          <p class="text-xs">
            {$t('hub.opps.incoming.from')}
            <a href="/user/{r.from.id}" dir="auto" class="font-bold text-night-ink no-underline">{r.from.username}</a>
            · <span dir="auto">{r.project.name}</span>
            {#if r.items}· {$t('hub.opps.incoming.items', { count: r.items })}{/if}
          </p>
          {#if r.note}
            <p dir="auto" class="mt-2 text-xs text-night-ink/80 whitespace-pre-line">{r.note}</p>
            {#if r.noteByAi}<p class="mt-1 text-[11px] text-night-ink/45">{$t('hub.opps.incoming.aiNote')}</p>{/if}
          {/if}
          <p class="mt-2 text-[11px] text-night-ink/55">{$t('hub.opps.incoming.how')}</p>
          <div class="mt-2 flex flex-wrap gap-2">
            {#if r.project.id}
              <a
                href="/project/{r.project.id}/join"
                class="text-xs font-bold rounded-full px-3 py-1.5 bg-night-on text-night no-underline"
              >{$t('hub.opps.incoming.open')}</a>
            {/if}
            <button
              type="button"
              disabled={busyId === r.id}
              class="text-xs rounded-full px-3 py-1.5 border border-night-line/15 text-night-ink/80 disabled:opacity-40"
              onclick={() => label(r)}
            >{r.status === 'notRelevant' ? $t('hub.opps.incoming.undo') : $t('hub.opps.incoming.notForMe')}</button>
          </div>
        </article>
      {/each}
    </div>
  </section>
{/if}
