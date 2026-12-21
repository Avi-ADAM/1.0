<!-- The parameters of a tool's or a site's question, as a form ($lib/decision/question). -->
<script lang="ts">
  import { t } from '$lib/translations';
  import type { QuestionField, Values } from '$lib/decision/question';

  let { fields, values = $bindable() }: { fields: QuestionField[]; values: Values } = $props();

  function toggle(key: string, option: string) {
    const now = (values[key] as string[] | null) ?? [];
    values[key] = now.includes(option) ? now.filter((x) => x !== option) : [...now, option];
  }
</script>

{#each fields as f (f.key)}
  {#if f.type === 'choices'}
    <fieldset class="field">
      <legend dir="auto">{f.label}</legend>
      {#each f.options ?? [] as o (o.value)}
        <label class="check">
          <input type="checkbox" checked={((values[f.key] as string[] | null) ?? []).includes(o.value)} onchange={() => toggle(f.key, o.value)} />
          <span dir="auto">{o.label}</span>
        </label>
      {/each}
    </fieldset>
  {:else}
    <label class="field">
      <span dir="auto">{f.label}{f.unit ? ` (${f.unit})` : ''}</span>
      {#if f.type === 'longText'}
        <textarea dir="auto" rows="5" maxlength="5000" bind:value={values[f.key]}></textarea>
      {:else if f.type === 'number'}
        <input type="number" step="any" min={f.min} max={f.max} bind:value={values[f.key]} />
      {:else if f.type === 'date'}
        <input type="date" bind:value={values[f.key]} />
      {:else if f.type === 'url'}
        <input type="url" dir="ltr" maxlength="1000" placeholder="https://" bind:value={values[f.key]} />
      {:else if f.type === 'choice'}
        <select bind:value={values[f.key]}>
          <option value={null}>{$t('lev.question.unset')}</option>
          {#each f.options ?? [] as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
        </select>
      {:else if f.type === 'yesNo'}
        <select bind:value={values[f.key]}>
          <option value={null}>{$t('lev.question.unset')}</option>
          <option value={true}>{$t('lev.question.yes')}</option>
          <option value={false}>{$t('lev.question.no')}</option>
        </select>
      {:else}
        <input dir="auto" maxlength="300" bind:value={values[f.key]} />
      {/if}
    </label>
  {/if}
{/each}

<style>
  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 13px;
    margin-bottom: 12px;
    border: 0;
    padding: 0;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .field input:not([type='checkbox']),
  .field select,
  .field textarea {
    background: #333;
    border: 1px solid var(--barbi-pink, #ff0092);
    border-radius: 8px;
    padding: 8px;
    color: var(--gold-l, #f5eec2);
    width: 100%;
  }
</style>
