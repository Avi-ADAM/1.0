<script lang="ts">
  /**
   * What I seek and what I offer (PLAN_DISCOVERY_NETWORK §3.2 `discovery-pref`).
   * The member's own agent reads exactly this through `getDiscoveryPrefsTool`,
   * so it is the brief they give it. Saved through `saveDiscoveryPrefs`.
   */
  import { t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import type { DiscoveryPrefs } from '$lib/server/opportunities/ingest';

  let { prefs, onsaved }: { prefs: DiscoveryPrefs | null; onsaved?: () => void } = $props();

  const COMPS = ['cash', 'equity', 'mixed', 'barter', 'volunteer'] as const;

  // A local draft, seeded once from what was saved.
  // svelte-ignore state_referenced_locally
  const start = prefs;
  let seeking = $state(start?.seeking ?? '');
  let offering = $state(start?.offering ?? '');
  let accept = $state<string[]>(start?.compensationAccept ?? []);
  let perWeek = $state(start?.maxPerWeek ?? 5);
  // Who may find me (stage 4). Off unless the member chooses; see people.ts.
  let mode = $state<'off' | 'passive' | 'active'>(start?.mode ?? 'off');
  const MODES = ['off', 'passive', 'active'] as const;
  let busy = $state(false);
  let note = $state('');

  function toggle(c: string) {
    accept = accept.includes(c) ? accept.filter((x) => x !== c) : [...accept, c];
  }

  async function save() {
    busy = true;
    note = '';
    try {
      const res = await executeAction('saveDiscoveryPrefs', {
        prefs: {
          mode,
          seeking,
          offering,
          compensationAccept: accept,
          maxPerWeek: perWeek,
          externalSearch: start?.externalSearch ?? false
        }
      });
      if (!res.success) note = $t('hub.opps.prefs.failed');
      else if (res.data?.ready === false) note = $t('hub.opps.notReady');
      else {
        note = $t('hub.opps.prefs.saved');
        // The box is scored against this brief: read it again, re-sorted.
        onsaved?.();
      }
    } catch {
      note = $t('hub.opps.prefs.failed');
    } finally {
      busy = false;
    }
  }
</script>

<section class="rounded-2xl bg-night-card/5 border border-night-line/10 p-4">
  <h2 class="text-sm font-bold">{$t('hub.opps.prefs.title')}</h2>
  <p class="mt-1 text-xs text-night-ink/60">{$t('hub.opps.prefs.sub')}</p>

  <label class="block mt-3 text-xs text-night-ink/70" for="opp-seeking">{$t('hub.opps.prefs.seeking')}</label>
  <textarea
    id="opp-seeking"
    bind:value={seeking}
    rows="3"
    maxlength="1000"
    dir="auto"
    placeholder={$t('hub.opps.prefs.seekingPh')}
    class="mt-1 w-full rounded-xl bg-night-well/20 border border-night-line/10 p-3 text-sm text-night-ink placeholder:text-night-ink/40"
  ></textarea>

  <label class="block mt-3 text-xs text-night-ink/70" for="opp-offering">{$t('hub.opps.prefs.offering')}</label>
  <textarea
    id="opp-offering"
    bind:value={offering}
    rows="3"
    maxlength="1000"
    dir="auto"
    placeholder={$t('hub.opps.prefs.offeringPh')}
    class="mt-1 w-full rounded-xl bg-night-well/20 border border-night-line/10 p-3 text-sm text-night-ink placeholder:text-night-ink/40"
  ></textarea>

  <p class="mt-3 text-xs text-night-ink/70">{$t('hub.opps.prefs.accept')}</p>
  <div class="mt-1 flex flex-wrap gap-1.5">
    {#each COMPS as c (c)}
      <button
        type="button"
        aria-pressed={accept.includes(c)}
        class="text-xs rounded-full px-3 py-1 border {accept.includes(c)
          ? 'bg-night-on text-night border-night-on'
          : 'border-night-line/20 text-night-ink/80'}"
        onclick={() => toggle(c)}
      >{$t(`hub.opps.comp.${c}`)}</button>
    {/each}
  </div>

  <label class="mt-3 flex items-center gap-2 text-xs text-night-ink/70">
    {$t('hub.opps.prefs.perWeek')}
    <input
      type="number"
      min="1"
      max="50"
      bind:value={perWeek}
      class="w-16 rounded-lg bg-night-well/20 border border-night-line/10 px-2 py-1 text-sm text-night-ink"
    />
  </label>

  <fieldset class="mt-4">
    <legend class="text-xs text-night-ink/70">{$t('hub.opps.prefs.mode.title')}</legend>
    <div class="mt-1 space-y-1.5">
      {#each MODES as m (m)}
        <label class="flex items-start gap-2 text-xs text-night-ink/85">
          <input type="radio" name="opp-mode" value={m} bind:group={mode} class="mt-0.5" />
          <span>
            <span class="font-semibold">{$t(`hub.opps.prefs.mode.${m}`)}</span>
            <span class="block text-night-ink/55">{$t(`hub.opps.prefs.mode.${m}Sub`)}</span>
          </span>
        </label>
      {/each}
    </div>
    {#if mode !== 'off'}
      <p class="mt-2 text-[11px] text-night-ink/55">{$t('hub.opps.prefs.mode.shown')}</p>
    {/if}
  </fieldset>

  <div class="mt-3 flex items-center gap-3">
    <button
      type="button"
      disabled={busy}
      class="text-sm font-bold rounded-full px-4 py-2 bg-night-on text-night disabled:opacity-40"
      onclick={save}
    >{busy ? $t('hub.opps.prefs.saving') : $t('hub.opps.prefs.save')}</button>
    {#if note}<span class="text-xs text-night-ink/70" role="status">{note}</span>{/if}
  </div>
</section>
