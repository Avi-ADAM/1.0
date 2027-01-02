<script lang="ts">
  /**
   * Inviting one suggested member to open work in one of my rikmas
   * (PLAN_DISCOVERY_NETWORK §4.1 steps 6–7). I pick the rikma and what is open
   * in it, write a note (or ask for a draft and edit it), and send with my own
   * click. The invitation assigns nothing: they offer themselves, the rikma
   * signs. Every refusal (caps, not open to invitations…) is said plainly.
   *
   * Stage 4b: with no rikma to invite to — or by choice — "a new rikma
   * together" founds one of mine with one open mission and invites them to it
   * (foundRikmaWithPartner). `preset` fills the form from a link an agent
   * prepared (preparePartnerInviteTool); sending stays this click.
   */
  import { onMount } from 'svelte';
  import { t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import type { InviteTarget } from '$lib/server/discovery/people';
  import type { InvitePreset } from '$lib/opportunities/inviteLink';

  let {
    personId,
    username,
    drafts = false,
    preset = null,
    onsent,
    oncancel
  }: {
    personId: string;
    username: string;
    drafts?: boolean;
    preset?: InvitePreset | null;
    onsent: (result: string) => void;
    oncancel: () => void;
  } = $props();

  /** The select's value for "a new rikma together". */
  const NEW = '__new';

  let rikmas = $state<InviteTarget[] | null>(null);
  let projectId = $state('');
  let missionIds = $state<string[]>([]);
  let resourceIds = $state<string[]>([]);
  let note = $state('');
  let byAi = $state(false);
  let busy = $state(false);
  let drafting = $state(false);
  let msg = $state('');
  let newName = $state('');
  let newMission = $state('');
  let newHours = $state<number | null>(null);
  let newRate = $state<number | null>(null);

  const rikma = $derived(rikmas?.find((r) => r.id === projectId) ?? null);
  const founding = $derived(rikmas !== null && (projectId === NEW || rikmas.length === 0));
  const canFound = $derived(newName.trim() !== '' && newMission.trim() !== '');

  onMount(async () => {
    try {
      const res = await executeAction('getMyInviteTargets', {});
      rikmas = res.success && res.data?.ready !== false ? (res.data?.rikmas ?? []) : [];
    } catch {
      rikmas = [];
    }
    const list = rikmas ?? [];
    note = preset?.note ?? '';
    if (preset?.found) {
      projectId = NEW;
      newName = preset.found.projectName;
      newMission = preset.found.missionName;
      newHours = preset.found.nhours ?? null;
      newRate = preset.found.valph ?? null;
    } else if (preset?.projectId && list.some((r) => r.id === preset.projectId)) {
      projectId = preset.projectId;
      const r = list.find((x) => x.id === preset.projectId)!;
      // Only what is still open — a link may be days old.
      missionIds = (preset.missionIds ?? []).filter((id) => r.missions.some((m) => m.id === id));
      resourceIds = (preset.resourceIds ?? []).filter((id) => r.resources.some((m) => m.id === id));
    } else if (list.length === 1) projectId = list[0].id;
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
      const res = founding
        ? await executeAction('foundRikmaWithPartner', {
            personId,
            projectName: newName.trim(),
            missionName: newMission.trim(),
            nhours: newHours ?? undefined,
            valph: newRate ?? undefined,
            note,
            noteByAi: byAi
          })
        : await executeAction('sendPartnerInvite', {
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
      else if (d?.sent) onsent(String(d.result ?? 'invited'));
      else msg = $t(`hub.opps.invite.no.${d?.reason ?? d?.code ?? 'failed'}`);
    } catch {
      msg = $t('hub.opps.invite.failed');
    } finally {
      busy = false;
    }
  }
</script>

<div class="mt-3 rounded-xl bg-night-well/20 border border-night-line/10 p-3 space-y-3">
  <p class="text-xs font-bold">{$t('hub.opps.invite.title', { name: username })}</p>

  {#if rikmas === null}
    <p class="text-xs text-night-ink/60" role="status">{$t('hub.opps.loading')}</p>
  {:else}
    {#if rikmas.length === 0}
      <p class="text-xs text-night-ink/70">{$t('hub.opps.invite.noRikma')}</p>
    {:else}
      <label class="block text-xs text-night-ink/70">
        {$t('hub.opps.invite.rikma')}
        <select
          bind:value={projectId}
          onchange={() => { missionIds = []; resourceIds = []; }}
          class="mt-1 w-full rounded-lg bg-night-well/30 border border-night-line/10 px-2 py-1.5 text-sm text-night-ink"
        >
          <option value="" disabled>{$t('hub.opps.invite.pick')}</option>
          {#each rikmas as r (r.id)}<option value={r.id}>{r.name}</option>{/each}
          <option value={NEW}>✨ {$t('hub.opps.invite.found.option')}</option>
        </select>
      </label>
    {/if}

    {#if founding}
      <div class="space-y-2">
        <p class="text-[11px] text-night-ink/60">{$t('hub.opps.invite.found.explain', { name: username })}</p>
        <label class="block text-xs text-night-ink/70">
          {$t('hub.opps.invite.found.name')}
          <input
            bind:value={newName}
            maxlength="120"
            dir="auto"
            placeholder={$t('hub.opps.invite.found.namePh')}
            class="mt-1 w-full rounded-lg bg-night-well/30 border border-night-line/10 px-2 py-1.5 text-sm text-night-ink placeholder:text-night-ink/40"
          />
        </label>
        <label class="block text-xs text-night-ink/70">
          {$t('hub.opps.invite.found.mission')}
          <input
            bind:value={newMission}
            maxlength="120"
            dir="auto"
            placeholder={$t('hub.opps.invite.found.missionPh')}
            class="mt-1 w-full rounded-lg bg-night-well/30 border border-night-line/10 px-2 py-1.5 text-sm text-night-ink placeholder:text-night-ink/40"
          />
        </label>
        <div class="flex gap-2">
          <label class="block flex-1 text-xs text-night-ink/70">
            {$t('hub.opps.invite.found.hours')}
            <input
              type="number"
              min="0"
              bind:value={newHours}
              class="mt-1 w-full rounded-lg bg-night-well/30 border border-night-line/10 px-2 py-1.5 text-sm text-night-ink"
            />
          </label>
          <label class="block flex-1 text-xs text-night-ink/70">
            {$t('hub.opps.invite.found.rate')}
            <input
              type="number"
              min="0"
              bind:value={newRate}
              class="mt-1 w-full rounded-lg bg-night-well/30 border border-night-line/10 px-2 py-1.5 text-sm text-night-ink"
            />
          </label>
        </div>
      </div>
    {:else if rikma}
      {#if rikma.missions.length || rikma.resources.length}
        <fieldset>
          <legend class="text-xs text-night-ink/70">{$t('hub.opps.invite.items')}</legend>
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
        <p class="text-xs text-night-ink/60">{$t('hub.opps.invite.nothingOpen')}</p>
      {/if}
    {/if}

    {#if founding || rikma}
      <div>
        <div class="flex items-center justify-between gap-2">
          <label for="inv-note-{personId}" class="text-xs text-night-ink/70">{$t('hub.opps.invite.note')}</label>
          {#if drafts && !founding}
            <button type="button" disabled={drafting} class="text-xs underline text-night-ink/80 disabled:opacity-40" onclick={draft}>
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
          class="mt-1 w-full rounded-lg bg-night-well/30 border border-night-line/10 p-2 text-sm text-night-ink placeholder:text-night-ink/40"
        ></textarea>
        {#if byAi}<p class="text-[11px] text-night-ink/50">{$t('hub.opps.invite.aiNote')}</p>{/if}
        {#if preset}<p class="text-[11px] text-night-ink/50">{$t('hub.opps.invite.prepared')}</p>{/if}
      </div>

      <p class="text-[11px] text-night-ink/55">{founding ? $t('hub.opps.invite.found.binds') : $t('hub.opps.invite.binds')}</p>
    {/if}
  {/if}

  <div class="flex items-center gap-3">
    {#if founding || rikma}
      <button
        type="button"
        disabled={busy || (founding && !canFound)}
        class="text-sm font-bold rounded-full px-4 py-1.5 bg-night-on text-night disabled:opacity-40"
        onclick={send}
      >{busy ? $t('hub.opps.invite.sending') : founding ? $t('hub.opps.invite.found.send') : $t('hub.opps.invite.send')}</button>
    {/if}
    <button type="button" class="text-xs text-night-ink/70 underline" onclick={oncancel}>{$t('hub.opps.invite.cancel')}</button>
  </div>
  {#if msg}<p class="text-xs text-night-ink/80" role="status">{msg}</p>{/if}
</div>
