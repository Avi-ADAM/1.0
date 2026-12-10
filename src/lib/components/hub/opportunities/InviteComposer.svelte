<script lang="ts">
  /**
   * Inviting one suggested member to open work in one of my rikmas
   * (PLAN_DISCOVERY_NETWORK §4.1 steps 6–7). I pick the rikma and what is open
   * in it, write a note (or ask for a draft and edit it), and send with my own
   * click. The invitation assigns nothing: they offer themselves, the rikma
   * signs. Every refusal (caps, not open to invitations…) is said plainly.
   */
  import { onMount } from 'svelte';
  import { t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import type { InviteTarget } from '$lib/server/discovery/people';

  let {
    personId,
    username,
    drafts = false,
    onsent,
    oncancel
  }: { personId: string; username: string; drafts?: boolean; onsent: () => void; oncancel: () => void } = $props();

  let rikmas = $state<InviteTarget[] | null>(null);
  let projectId = $state('');
  let missionIds = $state<string[]>([]);
  let resourceIds = $state<string[]>([]);
  let note = $state('');
  let byAi = $state(false);
  let busy = $state(false);
  let drafting = $state(false);
  let msg = $state('');

  const rikma = $derived(rikmas?.find((r) => r.id === projectId) ?? null);

  onMount(async () => {
    try {
      const res = await executeAction('getMyInviteTargets', {});
      rikmas = res.success && res.data?.ready !== false ? (res.data?.rikmas ?? []) : [];
      if (rikmas.length === 1) projectId = rikmas[0].id;
    } catch {
      rikmas = [];
    }
  });

  function toggle(list: string[], id: string) {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  }

  async function draft() {
    drafting = true;
    msg = '';
    try {
      const res = await executeAction('draftPartnerInvite', { personId, projectId, missionIds, resourceIds });
      if (res.success && res.data?.text) {
        note = res.data.text;
        byAi = true;
      } else msg = $t('hub.opps.invite.draftFailed');
    } catch {
      msg = $t('hub.opps.invite.draftFailed');
    } finally {
      drafting = false;
    }
  }

  async function send() {
    busy = true;
    msg = '';
    try {
      const res = await executeAction('sendPartnerInvite', {
        personId,
        projectId,
        missionIds,
        resourceIds,
        note,
        noteByAi: byAi
      });
      const d = res.data;
      if (!res.success) msg = $t('hub.opps.invite.failed');
      else if (d?.ready === false) msg = $t('hub.opps.notReady');
      else if (d?.sent) onsent();
      else msg = $t(`hub.opps.invite.no.${d?.reason ?? d?.code ?? 'failed'}`);
    } catch {
      msg = $t('hub.opps.invite.failed');
    } finally {
      busy = false;
    }
  }
</script>

<div class="mt-3 rounded-xl bg-black/20 border border-white/10 p-3 space-y-3">
  <p class="text-xs font-bold">{$t('hub.opps.invite.title', { name: username })}</p>

  {#if rikmas === null}
    <p class="text-xs text-white/60" role="status">{$t('hub.opps.loading')}</p>
  {:else if rikmas.length === 0}
    <p class="text-xs text-white/70">{$t('hub.opps.invite.noRikma')}</p>
    <a href="/moach" class="text-xs underline text-white">{$t('hub.opps.invite.openRikma')}</a>
  {:else}
    <label class="block text-xs text-white/70">
      {$t('hub.opps.invite.rikma')}
      <select
        bind:value={projectId}
        onchange={() => { missionIds = []; resourceIds = []; }}
        class="mt-1 w-full rounded-lg bg-black/30 border border-white/10 px-2 py-1.5 text-sm text-white"
      >
        <option value="" disabled>{$t('hub.opps.invite.pick')}</option>
        {#each rikmas as r (r.id)}<option value={r.id}>{r.name}</option>{/each}
      </select>
    </label>

    {#if rikma}
      {#if rikma.missions.length || rikma.resources.length}
        <fieldset>
          <legend class="text-xs text-white/70">{$t('hub.opps.invite.items')}</legend>
          <div class="mt-1 space-y-1">
            {#each rikma.missions as m (m.id)}
              <label class="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={missionIds.includes(m.id)} onchange={() => (missionIds = toggle(missionIds, m.id))} />
                🛠️ <span dir="auto">{m.name}</span>
              </label>
            {/each}
            {#each rikma.resources as r (r.id)}
              <label class="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={resourceIds.includes(r.id)} onchange={() => (resourceIds = toggle(resourceIds, r.id))} />
                📦 <span dir="auto">{r.name}</span>
              </label>
            {/each}
          </div>
        </fieldset>
      {:else}
        <p class="text-xs text-white/60">{$t('hub.opps.invite.nothingOpen')}</p>
      {/if}

      <div>
        <div class="flex items-center justify-between gap-2">
          <label for="inv-note-{personId}" class="text-xs text-white/70">{$t('hub.opps.invite.note')}</label>
          {#if drafts}
            <button type="button" disabled={drafting} class="text-xs underline text-white/80 disabled:opacity-40" onclick={draft}>
              ✨ {drafting ? $t('hub.opps.invite.drafting') : $t('hub.opps.invite.draft')}
            </button>
          {/if}
        </div>
        <textarea
          id="inv-note-{personId}"
          bind:value={note}
          rows="4"
          maxlength="1000"
          dir="auto"
          placeholder={$t('hub.opps.invite.notePh')}
          class="mt-1 w-full rounded-lg bg-black/30 border border-white/10 p-2 text-sm text-white placeholder:text-white/40"
        ></textarea>
        {#if byAi}<p class="text-[11px] text-white/50">{$t('hub.opps.invite.aiNote')}</p>{/if}
      </div>

      <p class="text-[11px] text-white/55">{$t('hub.opps.invite.binds')}</p>
    {/if}
  {/if}

  <div class="flex items-center gap-3">
    {#if rikma}
      <button
        type="button"
        disabled={busy}
        class="text-sm font-bold rounded-full px-4 py-1.5 bg-white text-bluesun disabled:opacity-40"
        onclick={send}
      >{busy ? $t('hub.opps.invite.sending') : $t('hub.opps.invite.send')}</button>
    {/if}
    <button type="button" class="text-xs text-white/70 underline" onclick={oncancel}>{$t('hub.opps.invite.cancel')}</button>
  </div>
  {#if msg}<p class="text-xs text-white/80" role="status">{msg}</p>{/if}
</div>
