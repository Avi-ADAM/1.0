<!-- The parameters of a tool's or a site's question, as a form ($lib/decision/question). -->
<script lang="ts">
  import { t } from '$lib/translations';
  import NegoField from '$lib/components/nego/NegoField.svelte';
  import PickNego from '$lib/components/conf/pickNego.svelte';
  import type { QuestionField, Value, Values } from '$lib/decision/question';

  type Props = {
    fields: QuestionField[];
    values: Values;
    /** What the version on the table says. */
    table?: Values;
  };
  let { fields, values = $bindable(), table = {} }: Props = $props();

  const uid = $props.id();
  const empty = (v: unknown) => v == null || v === '' || (Array.isArray(v) && !v.length);
  const same = (a: unknown, b: unknown) => (empty(a) && empty(b)) || String(a) === String(b);
  const undo = (f: QuestionField) => (values[f.key] = (table[f.key] ?? null) as Value);

  const YES_NO = $derived([
    { value: 'true', label: $t('lev.question.yes') },
    { value: 'false', label: $t('lev.question.no') }
  ]);
  /** Whatever is chosen from a list, as the list of what was chosen. */
  const chosen = (f: QuestionField, from: Values): string[] => {
    const v = from[f.key];
    return Array.isArray(v) ? v : v == null ? [] : [String(v)];
  };
  function choose(f: QuestionField, picked: string[]) {
    if (f.type === 'choices') values[f.key] = picked;
    else if (f.type === 'yesNo') values[f.key] = picked.length ? picked[0] === 'true' : null;
    else values[f.key] = picked[0] ?? null;
  }
</script>

{#each fields as f, i (f.key)}
  {#if f.type === 'choices' || f.type === 'choice' || f.type === 'yesNo'}
    <PickNego
      lebel={f.label}
      many={f.type === 'choices'}
      options={f.type === 'yesNo' ? YES_NO : (f.options ?? [])}
      table={chosen(f, table)}
      bind:picked={() => chosen(f, values), (v) => choose(f, v)}
    />
  {:else}
    <NegoField
      label={f.unit ? `${f.label} (${f.unit})` : f.label}
      inputId={`${uid}-${i}`}
      changed={!same(values[f.key], table[f.key])}
      onundo={() => undo(f)}
    >
      {#if f.type === 'longText'}
        <textarea id={`${uid}-${i}`} class="nego-input" dir="auto" rows="5" maxlength="5000" bind:value={values[f.key]}></textarea>
      {:else if f.type === 'number'}
        <input id={`${uid}-${i}`} class="nego-input" type="number" step="any" min={f.min} max={f.max} bind:value={values[f.key]} />
      {:else if f.type === 'date'}
        <input id={`${uid}-${i}`} class="nego-input" type="date" bind:value={values[f.key]} />
      {:else if f.type === 'url'}
        <input id={`${uid}-${i}`} class="nego-input" type="url" dir="ltr" maxlength="1000" placeholder="https://" bind:value={values[f.key]} />
      {:else}
        <input id={`${uid}-${i}`} class="nego-input" dir="auto" maxlength="300" bind:value={values[f.key]} />
      {/if}
    </NegoField>
  {/if}
{/each}
