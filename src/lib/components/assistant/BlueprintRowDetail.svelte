<script>
  /**
   * One review row, opened: everything that row will be created with.
   *
   * A mission is created from its description, hours, rate, roles, skills,
   * ways of working and whether it recurs — all of it is here, editable until
   * the click, with quick − / + steppers on hours and rate. A row that already
   * exists shows the same panel locked: it is changed on the site from now on.
   *
   * The panel holds no value of its own. Every keystroke goes up as a raw form
   * value (`onSpec`), and the review screen turns those into the session's ops.
   */
  import { untrack } from 'svelte';
  import { t } from '$lib/translations';
  import RichText from '$lib/celim/ui/richText.svelte';
  import { SPEC_DEFS, effectiveSpec, fieldError, rawOf, rowValue, stepNumber } from '$lib/assistant/reviewEdits';

  /**
   * @typedef {import('$lib/assistant/reviewEdits').RowEdit} RowEdit
   * @typedef {import('$lib/assistant/reviewEdits').Raw} Raw
   * @typedef {Object} Props
   * @property {{ key: string, group: string, label: string, spec?: Record<string, any> }} row
   * @property {RowEdit} [edit] - The owner's pending edits to this row.
   * @property {boolean} readonly
   * @property {string} [currency]
   * @property {string[]} [brings] - Partners: the rows this partner holds.
   * @property {(field: string, raw: Raw | undefined) => void} onSpec
   * @property {(field: string, html: string) => void} onHtml - The rich editor reports every change, the first one included.
   */

  /** @type {Props} */
  let { row, edit, readonly, currency = '', brings = [], onSpec, onHtml } = $props();

  let defs = $derived(SPEC_DEFS[row.group] ?? {});
  let spec = $derived(effectiveSpec(/** @type {any} */ (row), edit));
  let calc = $derived(rowValue(row.group, spec));

  /** The risk premium is one field on both: an hour of a mission, a price of a resource. */
  let riskField = $derived(row.group === 'rikmaResources' ? 'riskPrice' : 'riskPerHour');
  let risk = $derived(Number(spec[riskField]) || 0);
  /** The risk premium's field: open when one is set, then only its button moves it - emptying the number to retype it does not. */
  let riskOpen = $state(untrack(() => risk > 0));

  /** What a control shows: the owner's typing, else the stored value. */
  const val = (/** @type {string} */ field) => edit?.spec?.[field] ?? rawOf(defs[field], row.spec?.[field]);
  const text = (/** @type {string} */ field) => String(val(field));
  const checked = (/** @type {string} */ field) => val(field) === true;
  const err = (/** @type {string} */ field) => fieldError(row.group, field, edit?.spec?.[field]);
  const border = (/** @type {string} */ field) => (err(field) ? 'border-red-500' : 'border-barbi/30');
  /** What a resource's price is counted in: "ILS per month". */
  let moneyUnit = $derived(
    ['monthly', 'yearly', 'daily'].includes(String(spec.kindOf)) ? `${currency} ${$t(`rikmaImport.row.period.${spec.kindOf}`)}` : currency
  );
  const fmt = (/** @type {number} */ n) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });

  function bump(/** @type {string} */ field, /** @type {number} */ delta, /** @type {number} */ max) {
    onSpec(field, stepNumber(edit?.spec?.[field], row.spec?.[field], delta, max));
  }

  const inputCls =
    'rounded-lg border p-1 bg-surface2 text-surfaceInk placeholder:text-surfaceMuted disabled:opacity-70';
  const stepBtnCls =
    'h-8 w-8 rounded-lg border border-barbi/40 bg-surface2 text-surfaceInk font-bold hover:bg-barbi/15 disabled:opacity-40';
</script>

{#snippet errorFor(/** @type {string} */ field)}
  {@const e = err(field)}
  {#if e}<span class="text-xs text-red-700 dark:text-red-300" role="alert">{$t(`rikmaImport.row.${e}`)}</span>{/if}
{/snippet}

{#snippet number(
  /** @type {string} */ field,
  /** @type {string} */ label,
  /** @type {string} */ unit,
  /** @type {number} */ step = 0,
  /** @type {string} */ minusLabel = '',
  /** @type {string} */ plusLabel = '',
  /** @type {number} */ max = 10_000
)}
  <div class="flex flex-col gap-1 text-sm">
    <label for="spec-{row.key}-{field}">{label}</label>
    <span class="flex items-center gap-1.5">
      {#if step > 0 && !readonly}
        <button
          type="button"
          class={stepBtnCls}
          aria-label={minusLabel}
          onclick={() => bump(field, -step, max)}
        >
          −
        </button>
      {/if}
      <input
        id="spec-{row.key}-{field}"
        class="w-24 {inputCls} {border(field)} text-center"
        inputmode="decimal"
        value={text(field)}
        disabled={readonly}
        aria-invalid={!!err(field)}
        oninput={(e) => onSpec(field, e.currentTarget.value)}
      />
      {#if step > 0 && !readonly}
        <button
          type="button"
          class={stepBtnCls}
          aria-label={plusLabel}
          onclick={() => bump(field, step, max)}
        >
          +
        </button>
      {/if}
      {#if unit}<span class="text-xs">{unit}</span>{/if}
    </span>
    {@render errorFor(field)}
  </div>
{/snippet}

{#snippet list(/** @type {string} */ field)}
  <label class="flex flex-col gap-1 text-sm">
    <span>{$t(`rikmaImport.row.${field}`)}</span>
    <input
      class="{inputCls} {border(field)}"
      value={text(field)}
      disabled={readonly}
      aria-invalid={!!err(field)}
      oninput={(e) => onSpec(field, e.currentTarget.value)}
    />
    {@render errorFor(field)}
  </label>
{/snippet}

{#snippet check(/** @type {string} */ field, /** @type {string} */ label)}
  <label class="flex items-center gap-2 text-sm">
    <input type="checkbox" checked={checked(field)} disabled={readonly} onchange={(e) => onSpec(field, e.currentTarget.checked)} />
    <span>{label}</span>
  </label>
{/snippet}

{#snippet kindOf()}
  <label class="flex flex-col gap-1 text-sm">
    <span>{$t('rikmaImport.row.kindOfLabel')}</span>
    <select
      class="{inputCls} border-barbi/30"
      value={text('kindOf')}
      disabled={readonly}
      onchange={(e) => onSpec('kindOf', e.currentTarget.value)}
    >
      {#each (defs.kindOf?.options ?? []).filter((k) => k !== 'rent' || spec.kindOf === 'rent') as k (k)}
        <option value={k} selected={k === text('kindOf')}>{$t(`rikmaImport.kindOf.${k}`)}</option>
      {/each}
    </select>
  </label>
{/snippet}

{#snippet description(/** @type {string} */ field)}
  <div class="flex flex-col gap-1 text-sm">
    <span>{$t('rikmaImport.row.descrip')}</span>
    {#if readonly && !row.spec?.[field]}
      <p class="text-xs italic text-surfaceMuted">{$t('rikmaImport.row.noDescrip')}</p>
    {:else}
      <!-- Shown and edited through the site's rich editor, which parses the HTML into its own schema: an agent's markup can format the text, never run in it. -->
      <div class="rounded-lg border border-barbi/30 bg-surface2 text-surfaceInk p-1 min-h-16">
        {#key readonly}
          <RichText
            bind:outpot={() => String(val(field) ?? ''), (html) => onHtml(field, String(html ?? ''))}
            editable={!readonly}
            sml={true}
            placeholder={$t('rikmaImport.row.descripPlaceholder')}
          />
        {/key}
      </div>
    {/if}
    {@render errorFor(field)}
  </div>
{/snippet}

<!-- The risk premium, a number of its own as in the site's forms (PLAN_COVER_THEN_SURPLUS §11). -->
{#snippet riskSwitch(/** @type {string} */ hint)}
  {#if riskOpen}
    <p class="text-xs text-surfaceMuted">{hint}</p>
  {/if}
  {#if !readonly}
    <button
      type="button"
      class="min-h-6 self-start text-sm font-semibold text-surfaceMuted underline"
      onclick={() => {
        if (riskOpen) onSpec(riskField, '');
        riskOpen = !riskOpen;
      }}
    >
      {riskOpen ? $t('mission.risk.remove') : $t('mission.risk.add')}
    </button>
  {/if}
{/snippet}

<div class="flex flex-col gap-3 rounded-lg border border-surfaceLine bg-surface p-3" data-testid="row-detail">
  {#if row.group === 'rikmaMissions'}
    {@render description('descrip')}
    <div class="flex flex-wrap items-end gap-4">
      {@render number(
        'hours',
        checked('recurring') ? $t('rikmaImport.row.hoursMonthly') : $t('rikmaImport.row.hours'),
        '',
        1,
        $t('rikmaImport.hoursControl.minus'),
        $t('rikmaImport.hoursControl.plus'),
        10_000
      )}
      {@render number(
        'ratePerHour',
        riskOpen ? $t('mission.risk.base') : $t('rikmaImport.row.ratePerHour'),
        currency,
        10,
        $t('rikmaImport.hoursControl.rateMinus'),
        $t('rikmaImport.hoursControl.ratePlus'),
        100_000_000
      )}
      {#if riskOpen}
        {@render number(
          'riskPerHour',
          $t('mission.risk.label'),
          currency,
          10,
          $t('rikmaImport.hoursControl.riskMinus'),
          $t('rikmaImport.hoursControl.riskPlus'),
          100_000_000
        )}
      {/if}
      {@render check('recurring', $t('rikmaImport.row.recurringToggle'))}
    </div>
    {@render riskSwitch($t('mission.risk.hint'))}
    <p class="text-sm font-semibold text-surfaceInk" data-testid="row-value">
      {#if calc}
        {$t('rikmaImport.row.value')}:
        <span dir="ltr">{$t('rikmaImport.row.calc', { left: fmt(calc.left), right: fmt(calc.right), value: fmt(calc.value) })}</span>
        {currency}
        {#if spec.recurring === true}{$t('rikmaImport.row.period.monthly')}{/if}
        {#if risk > 0}<span class="block text-xs font-normal">{$t('mission.risk.part', { amount: `${fmt(risk)} ${currency}` })}</span>{/if}
      {:else}
        <span class="font-normal text-surfaceMuted">{$t('rikmaImport.row.noValue')}</span>
      {/if}
    </p>
    <div class="grid gap-3 sm:grid-cols-3">
      {@render list('roles')}
      {@render list('skills')}
      {@render list('workways')}
    </div>
    <p class="text-xs text-surfaceMuted">{$t('rikmaImport.row.listHint')}</p>
  {:else if row.group === 'rikmaResources'}
    {@render description('descrip')}
    <div class="flex flex-wrap items-end gap-4">
      {@render kindOf()}
      {@render number('quantity', $t('rikmaImport.row.quantity'), '', 1, $t('rikmaImport.hoursControl.minus'), $t('rikmaImport.hoursControl.plus'), 1_000_000)}
      <!-- The price itself is in the row above; here it is again only beside the premium, so the two are read together. -->
      {#if riskOpen}
        {@render number('price', $t('mission.risk.resource.base'), moneyUnit)}
        {@render number('riskPrice', $t('mission.risk.resource.label'), moneyUnit)}
      {/if}
    </div>
    {@render riskSwitch($t('mission.risk.resource.hint'))}
    {#if calc}
      <p class="text-sm font-semibold text-surfaceInk" data-testid="row-value">
        {$t('rikmaImport.row.value')}:
        <span dir="ltr">{calc.right === 1 ? fmt(calc.value) : $t('rikmaImport.row.calc', { left: fmt(calc.left), right: fmt(calc.right), value: fmt(calc.value) })}</span>
        {moneyUnit}
        {#if risk > 0}<span class="block text-xs font-normal">{$t('mission.risk.part', { amount: `${fmt(risk * calc.right)} ${currency}` })}</span>{/if}
      </p>
    {/if}
  {:else if row.group === 'products'}
    <label class="flex flex-col gap-1 text-sm">
      <span>{$t('rikmaImport.row.desc')}</span>
      <textarea
        class="{inputCls} {border('desc')} min-h-20"
        dir="auto"
        value={text('desc')}
        disabled={readonly}
        aria-invalid={!!err('desc')}
        oninput={(e) => onSpec('desc', e.currentTarget.value)}
      ></textarea>
      {@render errorFor('desc')}
    </label>
    <div class="flex flex-wrap items-end gap-4">
      {@render kindOf()}
      {#if !checked('unlimited') && spec.kindOf !== 'unlimited'}
        {@render number('quant', $t('rikmaImport.row.quant'), '', 1, $t('rikmaImport.hoursControl.minus'), $t('rikmaImport.hoursControl.plus'), 1_000_000)}
      {/if}
      {@render check('unlimited', $t('rikmaImport.row.unlimited'))}
      {@render check('isOnline', $t('rikmaImport.row.isOnline'))}
    </div>
  {:else if row.group === 'partners'}
    <label class="flex flex-col gap-1 text-sm">
      <span>{$t('rikmaImport.row.email')}</span>
      <input
        class="{inputCls} {border('email')}"
        type="email"
        dir="ltr"
        value={text('email')}
        disabled={readonly}
        aria-invalid={!!err('email')}
        oninput={(e) => onSpec('email', e.currentTarget.value)}
      />
      {@render errorFor('email')}
    </label>
    {#if brings.length}
      <p class="text-sm text-surfaceInk">{$t('rikmaImport.row.brings', { names: brings.join(', ') })}</p>
    {/if}
  {/if}
</div>
