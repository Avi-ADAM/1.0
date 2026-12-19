<script>
  import { goto } from '$app/navigation';
  import { fly, scale } from 'svelte/transition';
  import { quintOut } from 'svelte/easing';
  import { onMount } from 'svelte';
  import ScreenFrame from '$lib/components/onboard/ScreenFrame.svelte';
  import JourneyStrip from '$lib/components/onboard/JourneyStrip.svelte';
  import Plaque from '$lib/components/onboard/Plaque.svelte';
  import Tabs from '$lib/components/onboard/Tabs.svelte';
  import { t, locale } from '$lib/translations';
  import { skil } from '$lib/components/prPr/mi.js';
  import { get } from 'svelte/store';
  import { page } from '$app/state';
  import { load as loadCvDraft } from '$lib/onboard/cvDraft';

  /**
   * @typedef {{
   *   input: string,
   *   status: 'matched' | 'suggestion' | 'new',
   *   existingId?: string,
   *   existingLabel?: string,
   *   similarity?: number,
   *   synonyms?: string[]
   * }} MatchResult
   * @typedef {{
   *   matched: { skills: MatchResult[], roles: MatchResult[], methods: MatchResult[], missions: MatchResult[], vallues: MatchResult[] },
   *   suggestions: { skills: MatchResult[], roles: MatchResult[], methods: MatchResult[], missions: MatchResult[], vallues: MatchResult[] },
   *   newItems: { skills: MatchResult[], roles: MatchResult[], methods: MatchResult[], missions: MatchResult[], vallues: MatchResult[] },
   *   tasks?: string[],
   *   proposed_sps?: { name: string, descrip?: string }[],
   *   sourceLang?: 'he' | 'en' | 'mixed' | 'other'
   * }} CvOutput
   */

  const providerTabs = $derived([
    { icon: '💡', label: $t('onboard.provider.tabs.values') },
    { icon: '🛠', label: $t('onboard.provider.tabs.skills') },
    { icon: '🎭', label: $t('onboard.provider.tabs.roles') },
    { icon: '🌿', label: $t('onboard.provider.tabs.style') }
  ]);

  /** @type {CvOutput | null} */
  let data = $state(null);
  /** @type {Record<string, 'on' | 'off'>} */
  let chipState = $state({});
  /** @type {Record<number, 'on' | 'off'>} */
  let resourceState = $state({});
  let saving = $state(false);
  let error = $state('');
  let missing = $state(false);

  const CATEGORIES = /** @type {const} */ ([
    'vallues',
    'skills',
    'roles',
    'methods',
    'missions'
  ]);

  onMount(() => {
    data = loadCvDraft();
    if (!data) {
      // No draft to review (new tab, cleared storage, or a mirror older than a
      // day). This used to `goto('/onboard/provider')` on the spot, which threw
      // the user back a step with no explanation for where their analysis went.
      missing = true;
      return;
    }
    // Ensure vallues exists even if older sessionStorage data lacks it.
    for (const cat of CATEGORIES) {
      const g = /** @type {any} */ (data);
      g.matched[cat] = g.matched[cat] ?? [];
      g.suggestions[cat] = g.suggestions[cat] ?? [];
      g.newItems[cat] = g.newItems[cat] ?? [];
    }
    // Default: matched + new = on, suggestions = off (user opts in)
    for (const cat of CATEGORIES) {
      const m = /** @type {any} */ (data).matched[cat] ?? [];
      const n = /** @type {any} */ (data).newItems[cat] ?? [];
      const s = /** @type {any} */ (data).suggestions[cat] ?? [];
      for (const r of m) chipState[`${cat}:${r.input}`] = 'on';
      for (const r of n) chipState[`${cat}:${r.input}`] = 'on';
      for (const r of s) chipState[`${cat}:${r.input}`] = 'off';
    }
    // Resources default on
    const sps = data.proposed_sps ?? [];
    for (let i = 0; i < sps.length; i++) resourceState[i] = 'on';
  });

  function toggle(cat, input) {
    const k = `${cat}:${input}`;
    chipState[k] = chipState[k] === 'on' ? 'off' : 'on';
  }
  function toggleResource(i) {
    resourceState[i] = resourceState[i] === 'on' ? 'off' : 'on';
  }

  let counts = $derived.by(() => {
    if (!data) return { m: 0, s: 0, n: 0 };
    let m = 0,
      s = 0,
      n = 0;
    for (const cat of CATEGORIES) {
      m += /** @type {any} */ (data).matched[cat]?.length ?? 0;
      s += /** @type {any} */ (data).suggestions[cat]?.length ?? 0;
      n += /** @type {any} */ (data).newItems[cat]?.length ?? 0;
    }
    return { m, s, n };
  });

  /** Build the payload only with items that are "on". */
  function buildPayload() {
    if (!data) return null;
    /** @type {Record<string, {name: string, existingId?: string}[]>} */
    const out = { skills: [], roles: [], methods: [], vallues: [] };
    for (const cat of /** @type {const} */ ([
      'skills',
      'roles',
      'methods',
      'vallues'
    ])) {
      const g = /** @type {any} */ (data);
      const all = [
        ...g.matched[cat],
        ...g.suggestions[cat],
        ...g.newItems[cat]
      ];
      // Several different inputs can be matched onto the SAME existing entry
      // ("בסיסי נתונים", "ארכיטקטורת תוכנה" and "כתיבת קוד נקי" all landed on
      // id 386), so dedupe by existingId — otherwise the relation is sent the
      // same id three times.
      const seenExisting = new Set();
      for (const r of all) {
        if (chipState[`${cat}:${r.input}`] !== 'on') continue;
        const useExisting = r.status === 'matched' || r.status === 'suggestion';
        if (useExisting && r.existingId) {
          const key = String(r.existingId);
          if (seenExisting.has(key)) continue;
          seenExisting.add(key);
          out[cat].push({ name: r.existingLabel ?? r.input, existingId: key });
        } else {
          out[cat].push({ name: r.input });
        }
      }
    }
    // Fold in the user's EXISTING profile items so the save (which REPLACES each
    // relation) preserves what they already had — the AI flow only ever adds.
    const existing = page.data?.existingIds ?? {};
    for (const cat of /** @type {const} */ (['skills', 'roles', 'methods', 'vallues'])) {
      const present = new Set(
        out[cat].map((x) => x.existingId).filter(Boolean).map(String)
      );
      for (const id of existing[cat] ?? []) {
        if (!present.has(String(id))) out[cat].push({ name: '', existingId: String(id) });
      }
    }

    const sps = data.proposed_sps ?? [];
    const resources = sps
      .map((sp, i) => ({ ...sp, _i: i }))
      .filter((sp) => resourceState[sp._i] === 'on')
      .map((sp) => ({ name: sp.name, descrip: sp.descrip ?? '' }));
    return { ...out, resources };
  }

  async function persist() {
    if (!data || saving) return false;
    saving = true;
    error = '';
    const payload = buildPayload();
    try {
      const res = await fetch('/api/onboard/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, lang: $locale })
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body?.ok === false) {
        throw new Error(body?.message ?? $t('onboard.provider.review_page.save_failed', { status: String(res.status) }));
      }
      // Persist for next step too — manual edit reads from here to prefill.
      sessionStorage.setItem('onboard.cvSelection', JSON.stringify(chipState));
      sessionStorage.setItem(
        'onboard.cvSavedCounts',
        JSON.stringify(body.counts ?? {})
      );
      sessionStorage.setItem(
        'onboard.cvSavedIds',
        JSON.stringify(body.ids ?? {})
      );
      // Hand the confirmed resources to the resources step, which is where the
      // member says how they want to share each one (one-off / ongoing / for a
      // period) and to whom. Saving here only records that they own the thing.
      sessionStorage.setItem(
        'onboard.proposedSps',
        JSON.stringify(payload?.resources ?? [])
      );
      // Invalidate SkillSelector's `_fresh` cache so the next mount re-fetches
      // and includes the skills we just created. Without this the manual
      // wizard's Skills step would show no chips for the new entries.
      const curr = /** @type {any} */ (get(skil));
      if (Array.isArray(curr) && curr.length > 0 && curr[0]?._fresh) {
        delete curr[0]._fresh;
        skil.set(curr);
      }
      return true;
    } catch (e) {
      error = /** @type {any} */ (e)?.message || $t('onboard.provider.review_page.network_error');
      saving = false;
      return false;
    }
  }

  async function confirm() {
    const ok = await persist();
    // Continue to the resources step (PLAN_ONBOARDING M5): the things and
    // places the member can share, with how and to whom. It then leads on to
    // the offerings step (priced missions + personal products) and the finish
    // screen. Both are skippable.
    if (ok) setTimeout(() => goto('/onboard/provider/resources'), 220);
  }

  async function editManual() {
    const ok = await persist();
    if (ok) setTimeout(() => goto('/onboard/provider/manual'), 220);
  }
</script>

<svelte:head>
  <title>{$t('onboard.provider.review_page.title')}</title>
  <link
    href="https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;600;700&display=swap"
    rel="stylesheet"
  />
</svelte:head>

<ScreenFrame>
  {#snippet journey()}
    <JourneyStrip stepIdx={5} totalSteps={6} label={$t('onboard.provider.review_page.journey')} />
  {/snippet}
  {#snippet tabs()}
    <Tabs items={providerTabs} current={3} />
  {/snippet}

  <div
    class="content"
    in:scale={{ duration: 600, opacity: 0.5, start: 0.96, easing: quintOut }}
  >
    {#if missing}
      <div class="tile-info">
        <p>{$t('onboard.provider.review_page.no_draft')}</p>
        <a class="btn btn-barbi" href="/onboard/provider">
          {$t('onboard.provider.review_page.no_draft_cta')}
        </a>
      </div>
    {:else if !data}
      <div class="tile-info">{$t('onboard.provider.review_page.loading')}</div>
    {:else}
      <Plaque title={$t('onboard.provider.review_page.plaque.title')} sub={$t('onboard.provider.review_page.plaque.sub')} />

      <div class="summary-tile">
        {@html $t('onboard.provider.review_page.summary', {
          total: counts.m + counts.s + counts.n,
          matched: counts.m,
          suggested: counts.s,
          newItems: counts.n
        })}
      </div>

      {#each [
        { key: 'vallues', icon: '💡', hasHint: false },
        { key: 'skills', icon: '🛠', hasHint: false },
        { key: 'roles', icon: '🎭', hasHint: false },
        { key: 'methods', icon: '🌿', hasHint: false },
        { key: 'missions', icon: '🌟', hasHint: true }
      ] as section (section.key)}
        {@const label = $t(`onboard.provider.review_page.sections.${section.key}.label`)}
        {@const hint = section.hasHint ? $t(`onboard.provider.review_page.sections.${section.key}.hint`) : ''}
        {@const matched = /** @type {any} */ (data).matched[section.key] ?? []}
        {@const sugg = /** @type {any} */ (data).suggestions[section.key] ?? []}
        {@const fresh = /** @type {any} */ (data).newItems[section.key] ?? []}
        {#if matched.length + sugg.length + fresh.length > 0}
          <div class="section" in:fly={{ y: 8, duration: 350 }}>
            <div class="sect-sub">{section.icon} {label}</div>
            {#if hint}
              <div class="sect-hint">{hint}</div>
            {/if}
            <div class="chip-row">
              {#each matched as r (r.input)}
                {@const on = chipState[`${section.key}:${r.input}`] === 'on'}
                <button
                  type="button"
                  class="chip matched"
                  class:off={!on}
                  onclick={() => toggle(section.key, r.input)}
                  title={r.synonyms?.[0] ?? ''}
                >
                  {on ? '✓' : '◯'}
                  {r.existingLabel ?? r.input}
                </button>
              {/each}
              <!-- A suggestion is saved under the EXISTING entry it was matched
                   to (see buildPayload), which can be a very different word than
                   the one the user wrote. Rendering only r.input meant the
                   profile silently filled up with terms the user never chose —
                   "בסיסי נתונים" saved as "ממשל נתונים". The title tooltip alone
                   does not carry on touch, so the mapping is shown inline. -->
              {#each sugg as r (r.input)}
                {@const on = chipState[`${section.key}:${r.input}`] === 'on'}
                {@const mapsTo = r.existingId && r.existingLabel && r.existingLabel !== r.input
                  ? r.existingLabel
                  : ''}
                <button
                  type="button"
                  class="chip suggested"
                  class:off={!on}
                  onclick={() => toggle(section.key, r.input)}
                  title={mapsTo ? $t('onboard.provider.review_page.close_to', { label: mapsTo }) : ''}
                >
                  {on ? '✓' : '?'}
                  {r.input}
                  {#if mapsTo}<span class="maps-to"><span class="inline-block ltr:-scale-x-100" aria-hidden="true">←</span> {mapsTo}</span>{/if}
                </button>
              {/each}
              {#each fresh as r (r.input)}
                {@const on = chipState[`${section.key}:${r.input}`] === 'on'}
                <button
                  type="button"
                  class="chip new"
                  class:off={!on}
                  onclick={() => toggle(section.key, r.input)}
                >
                  {on ? '✓' : '+'}
                  {r.input}
                </button>
              {/each}
            </div>
          </div>
        {/if}
      {/each}

      {#if data.proposed_sps?.length}
        <div class="section">
          <div class="sect-sub">{$t('onboard.provider.review_page.resources.label')}</div>
          <div class="sect-hint">
            {$t('onboard.provider.review_page.resources.hint')}
          </div>
          <div class="chip-row">
            {#each data.proposed_sps as sp, i (sp.name + i)}
              {@const on = resourceState[i] === 'on'}
              <button
                type="button"
                class="chip new"
                class:off={!on}
                onclick={() => toggleResource(i)}
                title={sp.descrip ?? ''}
              >
                {on ? '✓' : '+'}
                {sp.name}
              </button>
            {/each}
          </div>
        </div>
      {/if}

      {#if error}
        <p class="error-msg">{error}</p>
      {/if}

      <div class="actions">
        <button
          type="button"
          class="btn btn-ghost"
          onclick={confirm}
          disabled={saving}
        >
          {$t('onboard.provider.review_page.actions.skip')}
        </button>
        <button class="btn btn-barbi" onclick={editManual} disabled={saving}>
          {#if saving}<span class="spin">⟳</span> {$t('onboard.provider.review_page.actions.saving')}{:else}{$t('onboard.provider.review_page.actions.edit')}{/if}
        </button>
      </div>
      <p class="next-hint">
        {$t('onboard.provider.review_page.next_hint')}
      </p>
    {/if}
  </div>
</ScreenFrame>

<style>
  .content {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 4px;
    max-height: 70vh;
    overflow-y: auto;
  }
  .summary-tile {
    padding: 8px 12px;
    background: rgba(2, 255, 187, 0.12);
    border: 1px solid rgba(2, 200, 130, 0.4);
    border-radius: 12px;
    font-size: 12.5px;
    color: #035a3e;
    text-align: center;
  }
  .summary-tile b {
    color: #024d33;
    font-weight: 800;
    margin: 0 2px;
  }
  .section {
    width: 100%;
  }
  .sect-hint {
    font-size: 11px;
    color: #9a6b10;
    margin: 2px 0 4px;
  }
  .chip-row {
    display: flex;
    gap: 5px;
    flex-wrap: wrap;
  }
  .chip {
    cursor: pointer;
    transition:
      opacity 0.18s,
      transform 0.18s;
  }
  /* "Not picked yet", not "deleted". A line-through at 0.45 opacity reads as
     struck out, and since suggestions start off, a user opening this screen saw
     most of what the AI found already crossed out — and reasonably concluded
     there was nothing left to decide. A dashed outline says the same thing
     (inactive) while still inviting a tap. */
  .chip.off {
    opacity: 0.7;
    border-style: dashed;
  }
  /* The entry this suggestion is actually saved under. Kept readable even on an
     `off` chip — it is the one piece of information the user needs in order to
     decide whether turning the chip on is right. */
  .maps-to {
    text-decoration: none;
    opacity: 0.75;
    font-size: 0.85em;
    margin-inline-start: 4px;
    white-space: nowrap;
  }
  .chip:hover {
    transform: translateY(-1px);
  }
  .error-msg {
    padding: 9px 13px;
    background: rgba(239, 68, 68, 0.1);
    border: 1px solid rgba(239, 68, 68, 0.3);
    border-radius: 10px;
    font-size: 13px;
    color: #b91c1c;
    margin: 0;
    text-align: center;
  }
  .actions {
    display: flex;
    gap: 8px;
    justify-content: center;
    margin-top: 8px;
    flex-wrap: wrap;
  }
  .next-hint {
    margin: 6px 4px 0;
    font-size: 11.5px;
    color: #9a6b10;
    text-align: center;
    line-height: 1.4;
  }
  .spin {
    display: inline-block;
    animation: ssp 1s linear infinite;
  }
  @keyframes ssp {
    to {
      transform: rotate(360deg);
    }
  }
</style>
