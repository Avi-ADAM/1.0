<script lang="ts">
  /**
   * The member's opportunity box (docs/inprogress/PLAN_DISCOVERY_NETWORK.md
   * stage 2): what they pasted and what their own agent found on the web,
   * private to them. Three things to do here: read and move items, paste a new
   * one, and tell the agent what to look for. A key for the agent is in
   * /me/settings/mcp.
   *
   * `?invite=<id>&…` opens an invitation the member's agent prepared
   * ($lib/opportunities/inviteLink.ts). Sending it is still their click.
   */
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { parseInviteLink } from '$lib/opportunities/inviteLink';
  import PreparedInvite from '$lib/components/hub/opportunities/PreparedInvite.svelte';
  import { t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import type { OpportunityRow, DiscoveryPrefs } from '$lib/server/opportunities/ingest';
  import OpportunityCard from '$lib/components/hub/opportunities/OpportunityCard.svelte';
  import OpportunityPaste from '$lib/components/hub/opportunities/OpportunityPaste.svelte';
  import DiscoveryPrefsForm from '$lib/components/hub/opportunities/DiscoveryPrefsForm.svelte';
  import PeopleForYou from '$lib/components/hub/opportunities/PeopleForYou.svelte';
  import IncomingInvites from '$lib/components/hub/opportunities/IncomingInvites.svelte';

  let peopleBox = $state<{ load: () => Promise<void> } | null>(null);
  const prepared = $derived(parseInviteLink(new URLSearchParams(page.url.search)));
  function closePrepared() {
    goto('/hub/opportunities', { replace: true, reset: false });
  }
  function afterPrefs() {
    load();
    peopleBox?.load();
  }

  type Tab = 'all' | 'new' | 'saved' | 'acting';
  const TABS: Tab[] = ['all', 'new', 'saved', 'acting'];

  let rows = $state<OpportunityRow[]>([]);
  let prefs = $state<DiscoveryPrefs | null>(null);
  let phase = $state<'loading' | 'ready' | 'notReady' | 'failed'>('loading');
  let tab = $state<Tab>('all');
  let busyId = $state('');
  let moveFailed = $state(false);

  const shown = $derived(tab === 'all' ? rows : rows.filter((r) => r.status === tab));
  const counts = $derived(
    Object.fromEntries(TABS.map((k) => [k, k === 'all' ? rows.length : rows.filter((r) => r.status === k).length]))
  );

  async function load() {
    try {
      const [list, p] = await Promise.all([
        executeAction('listMyOpportunities', { limit: 50 }),
        executeAction('getDiscoveryPrefs', {})
      ]);
      if (!list.success) {
        phase = 'failed';
        return;
      }
      if (list.data?.ready === false) {
        phase = 'notReady';
        return;
      }
      rows = list.data?.rows ?? [];
      prefs = p.success ? (p.data?.prefs ?? null) : null;
      phase = 'ready';
    } catch {
      phase = 'failed';
    }
  }

  async function move(item: OpportunityRow, status: string) {
    busyId = item.id;
    moveFailed = false;
    try {
      const res = await executeAction('setOpportunityStatus', { opportunityId: item.id, status });
      if (!res.success || res.data?.ready === false) throw new Error('move');
      rows = status === 'archived' ? rows.filter((r) => r.id !== item.id) : rows.map((r) => (r.id === item.id ? { ...r, status } : r));
    } catch {
      moveFailed = true;
    } finally {
      busyId = '';
    }
  }

  async function rate(item: OpportunityRow, feedback: 'relevant' | 'notRelevant' | null) {
    busyId = item.id;
    moveFailed = false;
    try {
      const res = await executeAction('setOpportunityFeedback', { opportunityId: item.id, feedback: feedback ?? '' });
      if (!res.success || res.data?.ready === false) throw new Error('feedback');
      rows = rows.map((r) => (r.id === item.id ? { ...r, feedback } : r));
    } catch {
      moveFailed = true;
    } finally {
      busyId = '';
    }
  }

  onMount(load);
</script>

<svelte:head><title>{$t('nav.room.chances')} · 1💗1</title></svelte:head>

<div class="min-h-[100dvh] bg-night text-night-ink font-rubik">
  <div class="mx-auto max-w-2xl px-4 py-6 space-y-4">
    <header>
      <a href="/hub" class="text-xs text-night-ink/60 no-underline">
        <span class="inline-block ltr:-scale-x-100">→</span> {$t('hub.opps.back')}
      </a>
      <h1 class="mt-2 text-xl font-bold">🛰️ {$t('hub.opps.title')}</h1>
      <p class="mt-1 text-sm text-night-ink/70">{$t('hub.opps.sub')}</p>
      <p class="mt-1 text-xs text-night-ink/50">{$t('hub.opps.sorted')}</p>
      <p class="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <a class="name-link" href="/availableMission">{$t('nav.page.foundMissions')}</a>
        <a class="name-link" href="/me">{$t('nav.related.mySkills')}</a>
      </p>
    </header>

    {#if phase === 'loading'}
      <p class="text-sm text-night-ink/60" role="status">{$t('hub.opps.loading')}</p>
    {:else if phase === 'notReady'}
      <p class="rounded-2xl bg-night-card/5 border border-night-line/10 p-4 text-sm text-night-ink/80">{$t('hub.opps.notReady')}</p>
    {:else if phase === 'failed'}
      <p class="rounded-2xl bg-night-card/5 border border-night-line/10 p-4 text-sm text-night-ink/80">
        {$t('hub.opps.failed')}
        <button type="button" class="underline ms-1" onclick={() => { phase = 'loading'; load(); }}>{$t('hub.opps.retry')}</button>
      </p>
    {:else}
      {#if prepared}
        {#key prepared.personId}
          <PreparedInvite personId={prepared.personId} preset={prepared.preset} onclose={closePrepared} />
        {/key}
      {/if}
      <IncomingInvites />
      <PeopleForYou bind:this={peopleBox} />
      <OpportunityPaste onadded={load} />

      <section>
        <div class="flex flex-wrap gap-1.5" role="tablist">
          {#each TABS as k (k)}
            <button
              type="button"
              role="tab"
              aria-selected={tab === k}
              class="text-xs rounded-full px-3 py-1 border {tab === k ? 'bg-night-on text-night border-night-on' : 'border-night-line/20 text-night-ink/80'}"
              onclick={() => (tab = k)}
            >{$t(`hub.opps.tab.${k}`)} · {counts[k]}</button>
          {/each}
        </div>

        {#if moveFailed}<p class="mt-2 text-xs text-night-ink/70" role="status">{$t('hub.opps.moveFailed')}</p>{/if}

        {#if shown.length}
          <div class="mt-3 space-y-3">
            {#each shown as item (item.id)}
              <OpportunityCard
                {item}
                busy={busyId === item.id}
                onstatus={(s) => move(item, s)}
                onfeedback={(f) => rate(item, f)}
              />
            {/each}
          </div>
        {:else}
          <p class="mt-3 text-sm text-night-ink/60">{rows.length ? $t('hub.opps.emptyTab') : $t('hub.opps.empty')}</p>
        {/if}
      </section>

      <DiscoveryPrefsForm {prefs} onsaved={afterPrefs} />

      <a
        href="/me/settings/mcp"
        class="flex items-center gap-3 rounded-2xl bg-night-card/5 border border-night-line/10 p-4 no-underline text-night-ink"
      >
        <span class="text-2xl">🔑</span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-bold">{$t('hub.opps.agent.title')}</span>
          <span class="block text-xs text-night-ink/60">{$t('hub.opps.agent.sub')}</span>
        </span>
      </a>
    {/if}
  </div>
</div>
