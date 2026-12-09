<script>
  import { goto } from '$app/navigation';
  import { fly, scale } from 'svelte/transition';
  import { quintOut } from 'svelte/easing';
  import ScreenFrame from '$lib/components/onboard/ScreenFrame.svelte';
  import JourneyStrip from '$lib/components/onboard/JourneyStrip.svelte';
  import Plaque from '$lib/components/onboard/Plaque.svelte';
  import { onMount, onDestroy } from 'svelte';
  import { SUPPLIER_PREFILL_KEY, takePrefill, looksLikeUrl } from '$lib/home/intentPrefill.js';
  import { showFoot } from '$lib/stores/showFoot.js';
  import { t, locale } from '$lib/translations';
  import { stashSeedPlan } from '$lib/onboard/seedPlanHandoff.js';
  import { openBusinessImport } from '$lib/onboard/businessImport.js';
  import { track } from '$lib/analytics/track.js';
  import ImportGoalPicker from '$lib/components/onboard/ImportGoalPicker.svelte';
  import ImportAiNote from '$lib/components/onboard/ImportAiNote.svelte';

  onMount(() => {
    showFoot.set(false);
    // what the member wrote on the homepage (see ../+page.svelte)
    const prefill = takePrefill(SUPPLIER_PREFILL_KEY);
    if (looksLikeUrl(prefill)) url = prefill;
  });
  onDestroy(() => showFoot.set(true));
  let url = $state('');
  let submitting = $state(false);
  let error = $state('');
  /**
   * Draft the rikma's starter boards from the same page we are reading anyway.
   * On by default; unticking asks the analysis for the project fields only.
   */
  let withPlan = $state(true);
  /** What the owner came for (importGoal.js) — steers who the draft's work is for. */
  /** @type {import('$lib/onboard/importGoal.js').ImportGoal} */
  let goal = $state('unsure');

  // Light validation: must look like an http(s) URL with a dot
  let valid = $derived(/^https?:\/\/.+\..+/i.test(url.trim()));

  function toMeWithPrefill(data) {
    const params = new URLSearchParams();
    params.set('action', 'createproject');
    if (data?.name) params.set('name', data.name);
    if (data?.desc) params.set('desc', data.desc);
    if (data?.details) params.set('details', data.details);
    if (data?.url) params.set('url', data.url);
    if (Array.isArray(data?.vals) && data.vals.length)
      params.set('vals', data.vals.join(','));
    goto(`/me?${params.toString()}`);
  }

  async function submit() {
    if (!valid || submitting) return;
    submitting = true;
    error = '';
    try {
      track('business_analyze', { entry: 'onboard', source: 'url', goal });
      const res = await fetch('/api/analyze-business', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), lang: $locale, withPlan, goal })
      });
      const body = await res.json().catch(() => ({}));
      track('business_analyzed', {
        entry: 'onboard',
        ok: res.ok && body?.ok !== false,
        reason: res.ok ? undefined : String(res.status),
        products: body?.blueprint?.products?.length ?? 0
      });
      if (!res.ok || body?.ok === false) {
        throw new Error(body?.message ?? $t('common.errorStatus', { status: res.status }));
      }
      sessionStorage.setItem('onboard.businessResult', JSON.stringify(body));
      sessionStorage.setItem('onboard.businessSource', 'url');
      // With a plan: the whole draft on one review screen, created in one click.
      const importPath = withPlan ? await openBusinessImport(body, url.trim()) : null;
      if (importPath) {
        goto(importPath);
        return;
      }
      // The boards wait here until the rikma is actually approved and created.
      stashSeedPlan(body?.plan, 'url');
      toMeWithPrefill({ ...body, url: url.trim() });
    } catch (e) {
      error = /** @type {any} */ (e)?.message || $t('common.errorTryAgain');
      submitting = false;
    }
  }
</script>

<svelte:head>
  <title>{$t('onboard.business.url_page.title')}</title>
  <link
    href="https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;600;700&display=swap"
    rel="stylesheet"
  />
</svelte:head>

<ScreenFrame>
  {#snippet journey()}
    <JourneyStrip
      stepIdx={5}
      totalSteps={6}
      label={$t('onboard.business.url_page.journey')}
    />
  {/snippet}

  <div
    class="content"
    in:scale={{ duration: 600, opacity: 0.5, start: 0.96, easing: quintOut }}
  >
    <Plaque
      title={$t('onboard.business.url_page.plaque.title')}
      sub={$t('onboard.business.url_page.plaque.sub')}
    />

    <div class="tile-info">
      {$t('onboard.business.url_page.info')}
    </div>

    <div class="field" in:fly={{ y: 10, duration: 400, delay: 150 }}>
      <label class="field-label" for="biz-url"
        >{$t('onboard.business.url_page.label')}</label
      >
      <input
        id="biz-url"
        type="url"
        bind:value={url}
        class="input"
        placeholder="https://example.com"
        dir="ltr"
        inputmode="url"
        autocomplete="url"
      />
      <div class="hint" class:ok={valid}>
        {valid
          ? $t('onboard.business.url_page.hint_ok')
          : $t('onboard.business.url_page.hint_err')}
      </div>
    </div>

    <ImportGoalPicker bind:goal />
    <ImportAiNote />

    <label class="plan-opt">
      <input type="checkbox" bind:checked={withPlan} />
      <span>
        {$t('onboard.business.seed_plan.label')}
        <span class="plan-opt-help">{$t('onboard.business.seed_plan.help')}</span>
      </span>
    </label>

    {#if error}
      <p class="error-msg" in:fly={{ y: -6, duration: 300 }}>{error}</p>
    {/if}

    <div class="actions">
      <a href="/onboard/business" class="btn btn-ghost"
        >{$t('onboard.actions.choose_other')}</a
      >
      <a href="/me?action=createproject" class="btn btn-skip"
        >{$t('onboard.actions.skip_manual')}</a
      >
      <button
        class="btn btn-barbi"
        onclick={submit}
        disabled={!valid || submitting}
      >
        {#if submitting}
          <span class="spin">⟳</span> {$t('onboard.business.url_page.scanning')}
        {:else}
          {$t('onboard.business.url_page.analyzing')}
        {/if}
      </button>
    </div>
  </div>
</ScreenFrame>

<style>
  .content {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 4px;
  }
  .field {
    width: 100%;
  }
  .hint {
    font-size: 11px;
    color: #9a6b10;
    margin-top: 4px;
    text-align: end;
  }
  .hint.ok {
    color: #035a3e;
    font-weight: 700;
  }
  .plan-opt {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    width: 100%;
    font-size: 13px;
    color: #574010;
    cursor: pointer;
    text-align: start;
  }
  .plan-opt input {
    margin-top: 3px;
    flex: none;
  }
  .plan-opt-help {
    display: block;
    font-size: 11px;
    opacity: 0.8;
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
    flex-wrap: wrap;
    margin-top: 4px;
    align-items: center;
    justify-content: center;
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
