<script lang="ts">
  /** One term of a version, as a reader sees it. */
  import { locale, t } from '$lib/translations';
  import { intlOf } from '$lib/i18n/locales.js';
  import Money from '$lib/components/money/Money.svelte';
  import { vocabLabel } from '$lib/translation/vocab.svelte';
  import { isBlank, termTime, type TermField } from '$lib/nego/versions';
  import { readableText } from '$lib/nego/textDiff';
  import { placeText } from './placeText';

  type Props = { field: TermField; value: unknown; projectId?: string | number | null };
  let { field, value, projectId = null }: Props = $props();

  const rows = $derived<any[]>(Array.isArray(value) ? value : ((value as any)?.data ?? []));
  // A zero is a number somebody said; a number nobody said is not a zero.
  const blank = $derived(
    field.kind === 'count' || field.kind === 'money'
      ? value == null || value === ''
      : field.kind !== 'flag' && isBlank(field.kind, value)
  );
  const when = (v: unknown) =>
    new Date(termTime(v) ?? 0).toLocaleDateString(intlOf($locale), { day: 'numeric', month: 'short', year: 'numeric' });
  const count = (v: unknown) => (Number(v) || 0).toLocaleString(intlOf($locale), { maximumFractionDigits: 2 });
</script>

{#if blank}
  <span class="none">{$t('nego.conf.undefinedVal')}</span>
{:else if field.kind === 'money'}
  <Money amount={Number(value) || 0} {projectId} />
{:else if field.kind === 'count'}
  <span class="num">{count(value)}</span>
{:else if field.kind === 'date'}
  <span class="num">{when(value)}</span>
{:else if field.kind === 'flag'}
  <span>{value === true ? $t('nego.v.yes') : $t('nego.v.no')}</span>
{:else if field.kind === 'kindOf'}
  <span>{$t(`mash.${value}`)}</span>
{:else if field.kind === 'place'}
  <span dir="auto">{placeText(value, $t)}</span>
{:else if field.kind === 'names'}
  <span class="chips">{#each rows as row (row.id)}<span class="chip" dir="auto">{vocabLabel(row, field.nameField ?? '', $locale)}</span>{/each}</span>
{:else if field.kind === 'acts'}
  <ul>{#each rows as row, i (row.id ?? i)}<li dir="auto">{row.attributes?.shem}</li>{/each}</ul>
{:else if field.kind === 'long'}
  <p class="long" dir="auto">{readableText(value)}</p>
{:else if field.kind === 'link'}
  <span class="link" dir="ltr">{value}</span>
{:else}
  <span dir="auto">{value}</span>
{/if}

<style>
  .none {
    color: var(--surface-muted, #6b6156);
  }
  .num {
    font-variant-numeric: tabular-nums;
  }
  .chips {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .chip {
    padding: 2px 10px;
    border-radius: 999px;
    background: var(--surface-2, #f7f5ef);
    border: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
    font-size: 0.9em;
  }
  ul {
    margin: 0;
    padding-inline-start: 1.1em;
    list-style: disc;
  }
  .long {
    margin: 0;
    white-space: pre-line;
    overflow-wrap: anywhere;
    line-height: 1.6;
    color: var(--surface-ink, #2b2620);
  }
  .link {
    overflow-wrap: anywhere;
  }
</style>
