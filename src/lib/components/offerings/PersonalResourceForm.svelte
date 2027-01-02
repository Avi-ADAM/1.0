<script>
  /**
   * Add a resource of one's own: something to give to a rikma, to sell, or both.
   *
   * One form, laid out like the rikma's resource form (`resource/ResourceCreator.svelte`).
   * The person writes what they have and saves. When the catalog knows a thing by that
   * name it is offered as a template, with the fields it would complete written out;
   * when it does not, nothing is asked and nothing is said. Which catalog row the
   * resource hangs off is settled by the server (`createPersonalResource`).
   *
   * Used by the profile (/me) and by the resources step of the onboarding.
   */
  import { onMount } from 'svelte';
  import { toast } from 'svelte-sonner';
  import { Link as LinkIcon, Sparkles, X } from '@lucide/svelte';
  import { t, isRtl, locale } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import { lockPageScroll } from '$lib/utils/lockPageScroll';
  import { DEFAULT_CURRENCY, normalizeCode } from '$lib/money/currencies.js';
  import { formatMoney } from '$lib/money/format';
  import CurrencySymbol from '$lib/components/money/CurrencySymbol.svelte';
  import Button from '$lib/celim/ui/button.svelte';
  import FormSection from '$lib/components/prPr/missionForm/FormSection.svelte';
  import OptionRow from '$lib/components/prPr/missionForm/OptionRow.svelte';
  import MissionSummary from '$lib/components/prPr/missionForm/MissionSummary.svelte';
  import { portal } from '$lib/components/prPr/missionForm/portal.js';
  import { lbl, fieldBox, inp, ghost, segBtn } from '$lib/components/prPr/missionForm/classes.js';
  import {
    OFFER_SCOPES,
    emptyForm,
    exactTemplate,
    formProblems,
    hasPeriod,
    isPublicScope,
    readTemplates,
    suggestTemplates,
    templateFill,
    toActionParams
  } from '$lib/resources/personalResource';
  import { kindChoices } from '$lib/resources/kinds';
  import ResourcePictures from './ResourcePictures.svelte';

  /**
   * @typedef {Object} Props
   * @property {{ name?: string, descrip?: string } | null} [initial] - a starting point (what a CV mentioned)
   * @property {string | null} [currency] - the currency of the person's profile
   * @property {(created: { id: string, name: string }) => void} [onCreated]
   * @property {() => void} [onClose]
   */
  /** @type {Props} */
  let { initial = null, currency = null, onCreated, onClose } = $props();

  const uid = $props.id();
  // The starting point is read once: from here on the text is the person's.
  // svelte-ignore state_referenced_locally
  let form = $state({ ...emptyForm(), name: initial?.name ?? '', descrip: initial?.descrip ?? '' });
  let kindSaid = $state(false);
  let mypSaid = $state(false);
  let tried = $state(false);
  let saving = $state(false);
  let uploading = $state(false);
  let failure = $state('');
  let detailsOpen = $state(false);

  // ── Templates ───────────────────────────────────────────────────────────────
  /** @type {import('$lib/resources/personalResource').ResourceTemplate[]} */
  let templates = $state.raw([]);
  /** Picked from the suggestions; stays when the name is made more exact. */
  /** @type {import('$lib/resources/personalResource').ResourceTemplate | null} */
  let picked = $state.raw(null);
  /** @type {string | null} */
  let skippedId = $state(null);
  /** What the template completed, and what was there before it. */
  /** @type {{ id: string, name: string, before: Record<string, any> } | null} */
  let completed = $state.raw(null);

  const known = $derived(picked ?? exactTemplate(form.name, templates));
  const fill = $derived(known ? templateFill(known, form, { kindOf: kindSaid }) : {});
  const fillRows = $derived(
    Object.entries(fill).map(([field, value]) => ({ field, label: fieldLabel(field), text: fillText(field, value) }))
  );

  onMount(async () => {
    /** @type {HTMLInputElement | null} */ (document.getElementById(`${uid}-name`))?.focus();
    // The form works without the catalog, so a failed read is not an error to show.
    const rows = await executeAction(
      'loadCatalog',
      { linkp: 'mashaabims', lang: $locale },
      { showErrorToast: false }
    );
    if (rows.success) templates = readTemplates(rows.data, $locale);
  });

  $effect(() => lockPageScroll());

  /** @param {string} field */
  function fieldLabel(field) {
    if (field === 'descrip') return $t('offerings.resource.descrip');
    if (field === 'kindOf') return $t('offerings.resource.kind');
    if (field === 'price') return $t('offerings.resource.price');
    return $t('offerings.resourceForm.link');
  }
  /** @param {string} field @param {any} value */
  function fillText(field, value) {
    if (field === 'kindOf') return $t(`offerings.resource.kind_${value}`);
    if (field === 'price') return money(value);
    return String(value);
  }

  function completeFromTemplate() {
    if (!known) return;
    /** @type {Record<string, any>} */
    const before = {};
    for (const field of Object.keys(fill)) before[field] = /** @type {any} */ (form)[field];
    if ('price' in fill) before.myp = form.myp;
    completed = { id: known.id, name: known.name, before };
    if (fill.linkto) detailsOpen = true;
    Object.assign(form, fill);
    if ('price' in before && !mypSaid) form.myp = form.price;
  }

  function undoCompletion() {
    if (!completed) return;
    Object.assign(form, completed.before);
    skippedId = completed.id;
    completed = null;
  }

  // ── The name and what is suggested under it ─────────────────────────────────
  let listOpen = $state(false);
  let active = $state(-1);
  const suggestions = $derived(
    listOpen ? suggestTemplates(form.name, templates).filter((tpl) => tpl.id !== known?.id) : []
  );

  function nameTyped() {
    listOpen = true;
    active = -1;
    if (!form.name.trim()) picked = null;
  }
  /** @param {import('$lib/resources/personalResource').ResourceTemplate} tpl */
  function pick(tpl) {
    picked = tpl;
    skippedId = null;
    form.name = tpl.name;
    listOpen = false;
    active = -1;
  }
  /** @param {KeyboardEvent} e */
  function nameKey(e) {
    if (!suggestions.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      active = (active + step + suggestions.length) % suggestions.length;
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      pick(suggestions[active]);
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      listOpen = false;
    }
  }

  // ── Value ───────────────────────────────────────────────────────────────────
  const code = $derived(normalizeCode(currency) ?? DEFAULT_CURRENCY);
  const money = (/** @type {any} */ n) => formatMoney(Number(n) || 0, code, $locale);
  const forSale = $derived(isPublicScope(form.offerScope));
  const inRikma = $derived(form.offerScope !== 'customers');
  const per = $derived(
    {
      daily: $t('offerings.resource.per_day'),
      monthly: $t('offerings.resource.per_month'),
      yearly: $t('offerings.resource.per_year'),
      perUnit: $t('offerings.resource.per_unit')
    }[/** @type {string} */ (form.kindOf)] ?? ''
  );

  /** @param {number | null} value */
  function priceTyped(value) {
    form.price = value;
    if (!mypSaid) form.myp = value;
  }
  /** @param {number | null} value */
  function mypTyped(value) {
    mypSaid = true;
    form.myp = value;
  }

  // ── Save ────────────────────────────────────────────────────────────────────
  const problems = $derived(formProblems(form));
  const showProblem = (/** @type {'name' | 'price' | 'dates'} */ p) => tried && problems.includes(p);
  const checks = $derived([
    { label: $t('offerings.resource.name'), done: !!form.name.trim() },
    {
      label: forSale ? $t('offerings.resource.price') : $t('offerings.resourceForm.priceOptional'),
      done: Number(form.price) > 0,
      optional: !forSale
    }
  ]);

  async function save() {
    if (saving || uploading) return;
    tried = true;
    failure = '';
    if (problems.length) {
      const at = { name: 'name', price: 'price', dates: 'end' }[problems[0]];
      const field = document.getElementById(`${uid}-${at}`);
      field?.scrollIntoView({ block: 'center' });
      field?.focus({ preventScroll: true });
      return;
    }
    saving = true;
    const params = toActionParams(form, known?.id ?? null);
    // A template's name left as it was is saved as the catalog has it, so every reader
    // gets it in their own language. On sale it is a product's name: what they chose.
    if (!forSale && known?.baseName && params.name === known.name) params.name = known.baseName;
    const result = await executeAction('createPersonalResource', params, {
      // Said here, in the form, where what was typed is still in view.
      showErrorToast: false,
      // The page behind is refreshed by whoever opened the form, after it closes.
      skipUpdateStrategy: true
    });
    saving = false;
    if (!result.success) {
      failure = $t('offerings.resourceForm.failed');
      return;
    }
    if (result.data?.saleError) {
      toast.warning($t('offerings.resourceForm.saleFailed', { reason: result.data.saleError }), { duration: 12000 });
    } else {
      toast.success(forSale ? $t('offerings.resourceForm.savedForSale') : $t('offerings.resourceForm.saved'));
    }
    onCreated?.(result.data);
  }

  /** Escape leaves only an empty form, so a stray key never throws words away. */
  const untouched = $derived(!form.name.trim() && !form.descrip.trim() && !Number(form.price) && !form.pictures.length && !uploading);
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape' && untouched && !saving) onClose?.();
  }}
/>

{#snippet saveButtons()}
  {#if failure}
    <p class="m-0 rounded-xl bg-[#fdeef4] px-3 py-2.5 text-sm font-semibold text-[#a3124e]" role="alert">{failure}</p>
  {/if}
  <div class="flex flex-wrap items-center justify-end gap-2">
    <button
      type="button"
      onclick={() => onClose?.()}
      disabled={saving}
      class="min-h-11 rounded-xl border-[1.5px] border-[#e4d9c4] bg-white px-4 text-sm text-[#2a1420] transition hover:border-[#c8155f]"
    >
      {$t('offerings.resourceForm.cancel')}
    </button>
    <Button
      text={forSale ? $t('offerings.resourceForm.submitSale') : $t('offerings.resourceForm.submit')}
      onClick={save}
      disabled={saving || uploading}
      loading={saving}
    />
  </div>
{/snippet}

{#snippet problem(/** @type {string} */ id, /** @type {string} */ text)}
  <p {id} class="m-0 mt-1.5 text-sm font-semibold text-[#a3124e]" role="alert">{text}</p>
{/snippet}

{#snippet amount(/** @type {string} */ id, /** @type {any} */ value, /** @type {(v: any) => void} */ typed, /** @type {boolean} */ bad)}
  <div class="{fieldBox} flex h-[52px] items-center overflow-hidden {bad ? '!border-[#e0849f]' : ''}">
    <input
      {id}
      type="number"
      min="0"
      step="any"
      inputmode="decimal"
      placeholder="0"
      aria-invalid={bad || undefined}
      aria-describedby={bad ? `${id}-problem` : undefined}
      bind:value={() => value, typed}
      class="h-full w-full min-w-0 flex-1 border-0 bg-transparent px-3.5 text-xl font-bold outline-none"
    />
    <span class="flex-none pe-3.5 text-lg font-bold text-[#6b5560]"><CurrencySymbol currency={code} /></span>
  </div>
{/snippet}

<div
  use:portal={true}
  dir={$isRtl ? 'rtl' : 'ltr'}
  class="fixed inset-0 z-[1200] overflow-y-auto bg-[#f4efe6] px-3 py-4 text-start text-[#2a1420] sm:px-8 sm:py-6"
  role="dialog"
  aria-modal="true"
  aria-labelledby="{uid}-title"
>
  <div class="mx-auto w-full max-w-6xl pb-2 sm:pt-2">
    <header class="mb-5 flex flex-col gap-2 px-1">
      <div class="flex items-center justify-between gap-3">
        <h1 id="{uid}-title" class="m-0 text-3xl font-extrabold leading-tight text-[#2a1420] sm:text-4xl">
          {$t('offerings.resourceForm.title')}
        </h1>
        <button
          type="button"
          onclick={() => onClose?.()}
          disabled={saving}
          aria-label={$t('mission.form2.close')}
          title={$t('mission.form2.close')}
          class="flex h-11 w-11 flex-none items-center justify-center rounded-full border-[1.5px] border-[#e4d9c4] bg-white text-[#2a1420] transition hover:border-[#c8155f] hover:text-[#c8155f]"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <p class="m-0 max-w-2xl text-base text-[#6b5560]">{$t('offerings.resourceForm.intro')}</p>
    </header>

    <div class="flex flex-col gap-6 lg:flex-row lg:items-start">
      <div class="flex min-w-0 flex-1 flex-col gap-4 sm:gap-5">
        <!-- 1 · What -->
        <FormSection
          step={1}
          title={$t('offerings.resourceForm.whatTitle')}
          subtitle={$t('offerings.resourceForm.whatSub')}
        >
          <div>
            <label for="{uid}-name" class={lbl}>{$t('offerings.resource.name')}</label>
            <div class="relative">
              <input
                id="{uid}-name"
                type="text"
                role="combobox"
                autocomplete="off"
                aria-autocomplete="list"
                aria-expanded={suggestions.length > 0}
                aria-controls="{uid}-suggestions"
                aria-activedescendant={active >= 0 ? `${uid}-s${active}` : undefined}
                aria-invalid={showProblem('name') || undefined}
                aria-describedby={showProblem('name') ? `${uid}-name-problem` : undefined}
                bind:value={form.name}
                oninput={nameTyped}
                onkeydown={nameKey}
                onblur={() => (listOpen = false)}
                placeholder={$t('offerings.resourceForm.namePlaceholder')}
                class="{inp} {showProblem('name') ? '!border-[#e0849f]' : ''}"
              />
              <ul
                id="{uid}-suggestions"
                role="listbox"
                aria-label={$t('offerings.resourceForm.suggestions')}
                hidden={suggestions.length === 0}
                class="absolute inset-x-0 top-full z-20 m-0 mt-1.5 max-h-72 list-none overflow-y-auto rounded-xl border-[1.5px] border-[#e4d9c4] bg-white p-1.5 shadow-[0_16px_40px_rgba(42,20,32,.18)]"
              >
                {#each suggestions as tpl, i (tpl.id)}
                  <!-- mousedown, not click: the blur of the field would close the list first. -->
                  <li
                    id="{uid}-s{i}"
                    role="option"
                    aria-selected={i === active}
                    onmousedown={(e) => {
                      e.preventDefault();
                      pick(tpl);
                    }}
                    class="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 {i === active
                      ? 'bg-[#fdeef4]'
                      : 'hover:bg-[#fdeef4]'}"
                  >
                    <span class="min-w-0 truncate text-[16px] font-medium" dir="auto">{tpl.name}</span>
                    <span class="flex-none text-[13px] text-[#6b5560]">
                      {[tpl.price > 0 ? money(tpl.price) : '', tpl.kindOf ? $t(`offerings.resource.kind_${tpl.kindOf}`) : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </li>
                {/each}
              </ul>
            </div>
            {#if showProblem('name')}{@render problem(`${uid}-name-problem`, $t('offerings.resourceForm.nameMissing'))}{/if}
          </div>

          <!-- What the catalog knows about it. Nothing here when it knows nothing. -->
          {#if known && completed?.id === known.id}
            <p class="m-0 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-[#eef8f3] px-4 py-3 text-[15px] text-[#1f6a4b]" role="status">
              <span class="min-w-0 flex-1">{$t('offerings.resourceForm.completed', { name: known.name })}</span>
              <button type="button" onclick={undoCompletion} class={ghost}>{$t('offerings.resourceForm.undo')}</button>
            </p>
          {:else if known && fillRows.length > 0 && skippedId !== known.id}
            <div class="flex flex-col gap-3 rounded-2xl border-[1.5px] border-[#eee2a6] bg-[#fdf9ea] p-4" role="status">
              <div class="flex items-start gap-3">
                <span class="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-white text-[#c8155f]" aria-hidden="true">
                  <Sparkles size={18} />
                </span>
                <div class="min-w-0">
                  <strong class="block text-base">{$t('offerings.resourceForm.found', { name: known.name })}</strong>
                  <span class="block text-sm text-[#5a4a2a]">{$t('offerings.resourceForm.willFill')}</span>
                </div>
              </div>
              <dl class="m-0 grid gap-x-4 gap-y-1.5 text-[15px] sm:grid-cols-[auto_1fr]">
                {#each fillRows as row (row.field)}
                  <dt class="font-bold">{row.label}</dt>
                  <dd class="m-0 mb-1.5 line-clamp-3 min-w-0 whitespace-pre-line break-words text-[#5a4a2a] sm:mb-0" dir="auto">{row.text}</dd>
                {/each}
              </dl>
              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  onclick={completeFromTemplate}
                  class="min-h-11 rounded-xl bg-[#c8155f] px-5 text-[15px] font-bold text-white transition hover:bg-[#a3124e]"
                >
                  {$t('offerings.resourceForm.use')}
                </button>
                <button
                  type="button"
                  onclick={() => (skippedId = known.id)}
                  class="min-h-11 rounded-xl px-4 text-[15px] font-medium text-[#2a1420] underline-offset-4 hover:underline"
                >
                  {$t('offerings.resourceForm.skip')}
                </button>
              </div>
            </div>
          {:else if known}
            <p class="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-[#1f7a55]">
              {$t('offerings.resourceForm.linked', { name: known.name })}
              {#if picked && exactTemplate(form.name, [picked]) === null}
                <button type="button" onclick={() => (picked = null)} class={ghost}>
                  {$t('offerings.resourceForm.unlink')}
                </button>
              {/if}
            </p>
          {/if}

          <div>
            <label for="{uid}-descrip" class={lbl}>{$t('offerings.resource.descrip')}</label>
            <textarea
              id="{uid}-descrip"
              rows="4"
              dir={form.descrip ? 'auto' : undefined}
              bind:value={form.descrip}
              placeholder={$t('offerings.resourceForm.descripPlaceholder')}
              class="{inp} h-auto min-h-28 resize-y py-3"
            ></textarea>
          </div>

          <div>
            <span class={lbl}>{$t('offerings.pictures.title')}</span>
            <ResourcePictures bind:pictures={form.pictures} bind:uploading />
          </div>
        </FormSection>

        <!-- 2 · Who it is for -->
        <FormSection
          step={2}
          title={$t('offerings.resource.scope_label')}
          subtitle={$t('offerings.resourceForm.whoSub')}
        >
          <div class="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label={$t('offerings.resource.scope_label')}>
            {#each OFFER_SCOPES as value (value)}
              <label
                class="flex cursor-pointer items-start gap-3 rounded-2xl border-[1.5px] p-3.5 transition {form.offerScope === value
                  ? 'border-[#c8155f] bg-[#fdeef4]'
                  : 'border-[#e4d9c4] bg-[#fffdf8] hover:border-[#d9a5bb]'}"
              >
                <input
                  type="radio"
                  name="{uid}-scope"
                  {value}
                  bind:group={form.offerScope}
                  class="mt-1 h-4 w-4 flex-none accent-[#c8155f]"
                />
                <span>
                  <span class="block text-[15px] font-bold">{$t(`offerings.resource.scope_${value}`)}</span>
                  <span class="block text-sm text-[#6b5560]">{$t(`offerings.resource.scope_${value}_hint`)}</span>
                </span>
              </label>
            {/each}
          </div>
        </FormSection>

        <!-- 3 · Value -->
        <FormSection
          step={3}
          title={$t('mission.form2.step2Title')}
          subtitle={forSale ? $t('offerings.resourceForm.valueSubSale') : $t('offerings.resourceForm.valueSub')}
          badge={forSale ? '' : $t('mission.form2.optional')}
        >
          <div>
            <span class={lbl}>{$t('offerings.resource.kind')}</span>
            <div class="inline-flex flex-wrap gap-1 rounded-xl bg-[#f6f0e4] p-1" role="group" aria-label={$t('offerings.resource.kind')}>
              {#each kindChoices() as kind (kind)}
                <button
                  type="button"
                  aria-pressed={form.kindOf === kind}
                  onclick={() => {
                    form.kindOf = kind;
                    kindSaid = true;
                  }}
                  class={segBtn(form.kindOf === kind)}>{$t(`offerings.resource.kind_${kind}`)}</button
                >
              {/each}
            </div>
          </div>

          <div class="grid items-start gap-3 sm:grid-cols-2">
            <div>
              <label for="{uid}-price" class={lbl}>
                {$t('offerings.resource.price')}{#if per}<span class="ms-1 font-normal text-[#6b5560]">· {per}</span>{/if}
              </label>
              {@render amount(`${uid}-price`, form.price, priceTyped, showProblem('price'))}
              {#if showProblem('price')}{@render problem(`${uid}-price-problem`, $t('offerings.resource.price_required'))}{/if}
            </div>
            {#if inRikma}
              <div>
                <label for="{uid}-myp" class={lbl}>{$t('offerings.resource.myp')}</label>
                {@render amount(`${uid}-myp`, form.myp, mypTyped, false)}
                <p class="m-0 mt-1.5 text-[13px] text-[#6b5560]">{$t('offerings.resourceForm.mypHint')}</p>
              </div>
            {/if}
            {#if form.kindOf === 'perUnit'}
              <div>
                <label for="{uid}-quantity" class={lbl}>{$t('offerings.resource.quantity')}</label>
                <input
                  id="{uid}-quantity"
                  type="number"
                  min="1"
                  step="1"
                  inputmode="numeric"
                  bind:value={form.quantity}
                  class="{inp} text-xl font-bold"
                />
              </div>
            {/if}
          </div>

          {#if hasPeriod(form.kindOf)}
            <div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div>
                  <label for="{uid}-start" class={lbl}>{$t('offerings.resource.start')}</label>
                  <input id="{uid}-start" type="date" bind:value={form.start} class={inp} />
                </div>
                <div>
                  <label for="{uid}-end" class={lbl}>{$t('offerings.resource.end')}</label>
                  <input
                    id="{uid}-end"
                    type="date"
                    min={form.start || undefined}
                    bind:value={form.end}
                    aria-invalid={showProblem('dates') || undefined}
                    aria-describedby={showProblem('dates') ? `${uid}-dates-problem` : undefined}
                    class="{inp} {showProblem('dates') ? '!border-[#e0849f]' : ''}"
                  />
                </div>
              </div>
              {#if showProblem('dates')}
                {@render problem(`${uid}-dates-problem`, $t('offerings.resourceForm.datesWrong'))}
              {:else}
                <p class="m-0 mt-1.5 text-[13px] text-[#6b5560]">{$t('offerings.resourceForm.datesHint')}</p>
              {/if}
            </div>
          {/if}
        </FormSection>

        <OptionRow
          icon={LinkIcon}
          title={$t('offerings.resourceForm.details')}
          status={form.linkto.trim() || form.spnot.trim() || $t('mission.form2.optional')}
          bind:open={detailsOpen}
        >
          <div class="flex flex-col gap-3">
            <div>
              <label for="{uid}-link" class={lbl}>{$t('offerings.resourceForm.link')}</label>
              <input id="{uid}-link" type="url" dir="ltr" placeholder="https://" bind:value={form.linkto} class={inp} />
            </div>
            <div>
              <label for="{uid}-notes" class={lbl}>{$t('offerings.resource.notes')}</label>
              <textarea
                id="{uid}-notes"
                rows="3"
                dir={form.spnot ? 'auto' : undefined}
                bind:value={form.spnot}
                class="{inp} h-auto min-h-20 resize-y py-3"
              ></textarea>
            </div>
          </div>
        </OptionRow>
      </div>

      <!-- The summary: beside the form, with the buttons, on a wide screen; under it on a phone. -->
      <aside class="lg:sticky lg:top-4 lg:w-[340px] lg:flex-none">
        <MissionSummary
          heading={$t('mission.form2.summary')}
          name={form.name.trim()}
          meta={$t(`offerings.resource.scope_${form.offerScope}`)}
          valueLabel={$t('offerings.resource.price')}
          total={money(form.price)}
          formula={per}
          {checks}
          note={forSale ? $t('offerings.resource.scope_note') : ''}
        >
          {#snippet actions()}
            <div class="hidden flex-col gap-3 lg:flex">{@render saveButtons()}</div>
          {/snippet}
        </MissionSummary>
      </aside>
    </div>

    <!-- Only the name is required, so on a phone saving is always within reach. -->
    <div
      class="sticky bottom-[calc(var(--foot-now,0px)+.5rem)] z-10 mt-4 flex flex-col gap-2 rounded-2xl border border-[#eee2a6] bg-[#fffdf7] p-3 shadow-[0_-6px_30px_rgba(0,0,0,.18)] lg:hidden"
    >
      {@render saveButtons()}
    </div>
  </div>
</div>
