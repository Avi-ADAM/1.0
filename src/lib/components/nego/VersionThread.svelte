<script lang="ts">
  /**
   * The negotiation so far beside the form that writes the next version: yours on
   * top, growing as you change things, and under it every version that was on the
   * table, whose it was and what it changed.
   */
  import { locale, t } from '$lib/translations';
  import { intlOf } from '$lib/i18n/locales.js';
  import { nameOf } from '$lib/translation/memberName';
  import { formatWhen } from '$lib/time/formatWhen';
  import { clock } from '$lib/stores/clock.svelte';
  import { authorOf, personOf } from '$lib/nego/people';
  import { changesBetween, termOf, type NegoVersion, type TermField, type Terms } from '$lib/nego/versions';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import PersonDot from './PersonDot.svelte';
  import TermChange from './TermChange.svelte';
  import VersionTerms from './VersionTerms.svelte';

  type Props = {
    versions: NegoVersion[];
    fields: TermField[];
    /** The version being written. */
    draft: Terms;
    projectId?: string | number | null;
    /** Put a version's terms into the form. */
    onadopt: (terms: Terms) => void;
  };
  let { versions, fields, draft, projectId = null, onadopt }: Props = $props();

  let open = $state<number | null>(null);
  const table = $derived(versions[versions.length - 1]);
  const mine = $derived(changesBetween(fields, table.terms, draft));
  const newestFirst = $derived(
    versions
      .map((v) => ({
        v,
        who: authorOf(v, projectId, $nameOf, $t),
        when: formatWhen(v.at, clock.minutes, intlOf($locale)),
        signed: v.signed.map((id) => personOf(id, id === v.by ? v.byUser : null, projectId, $nameOf).name).filter(Boolean)
      }))
      .reverse()
  );
</script>

{#snippet changes(keys: string[], from: Terms, to: Terms)}
  <ul class="changes">
    {#each fields.filter((f) => keys.includes(f.key)) as f (f.key)}
      <li>
        {#if f.label}<span class="what">{$t(f.label)}</span>{/if}
        <TermChange field={f} from={termOf(f, from)} to={termOf(f, to)} {projectId} brief />
      </li>
    {/each}
  </ul>
{/snippet}

<ol class="thread">
  <li class="mine">
    <span class="pen" aria-hidden="true"><EntityIcon kind="edit" size={16} /></span>
    <div class="body">
      <p class="who"><strong>{$t('nego.v.yours')}</strong></p>
      {#if mine.length}
        {@render changes(mine, table.terms, draft)}
      {:else}
        <p class="quiet">{$t('nego.v.yoursEmpty')}</p>
      {/if}
    </div>
  </li>
  {#each newestFirst as { v, who, when, signed } (v.n)}
    <li>
      <PersonDot person={who} size={36} gold={v.onTable} />
      <div class="body">
        <p class="who">
          <strong dir="auto">{who.name}</strong>
          {#if when}<time datetime={when.iso} title={when.full}>{when.short}</time>{/if}
          {#if v.onTable}<span class="now">{$t('nego.v.onTable')}</span>{/if}
        </p>
        {#if v.why}<p class="why" dir="auto">{v.why}</p>{/if}
        {#if v.n === 1}
          <p class="quiet">{$t(v.side === 'project' ? 'nego.v.listing' : 'nego.v.first')}</p>
        {:else if v.changed.length}
          {@render changes(v.changed, versions[v.n - 2].terms, v.terms)}
        {:else}
          <p class="quiet">{$t('nego.v.noDetail')}</p>
        {/if}
        {#if signed.length}<p class="quiet">{$t('nego.v.signed', { names: signed.join(', ') })}</p>{/if}
        {#if open === v.n}
          <VersionTerms {fields} terms={v.terms} {projectId} />
        {/if}
        <div class="acts">
          <button type="button" aria-expanded={open === v.n} onclick={() => (open = open === v.n ? null : v.n)}>
            {$t(open === v.n ? 'nego.v.fold' : 'nego.v.full')}
          </button>
          {#if changesBetween(fields, v.terms, draft).length}
            <button type="button" onclick={() => onadopt(v.terms)}>{$t(v.onTable ? 'nego.v.backToTable' : 'nego.v.startFrom')}</button>
          {/if}
        </div>
      </div>
    </li>
  {/each}
</ol>

<style>
  .thread {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .thread > li {
    position: relative;
    display: flex;
    gap: 14px;
    padding-bottom: 22px;
  }
  /* The stitch from each version down to the one before it. */
  .thread > li:not(:last-child)::before {
    content: '';
    position: absolute;
    top: 42px;
    bottom: 2px;
    inset-inline-start: 17px;
    border-inline-start: 2px dashed var(--nego-stitch);
  }
  .pen {
    flex: none;
    width: 36px;
    height: 36px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--surface-accent, #b80069);
    color: var(--surface, #fff);
  }
  .body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-top: 6px;
  }
  .who {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 8px;
    margin: 0;
    font-size: 1rem;
    line-height: 1.4;
    color: var(--surface-ink, #2b2620);
  }
  .who strong {
    font-weight: 700;
  }
  .mine .who {
    color: var(--surface-accent, #b80069);
  }
  time,
  .quiet {
    font-size: 0.87rem;
    color: var(--surface-muted, #6b6156);
  }
  .quiet {
    margin: 0;
    line-height: 1.5;
  }
  .now {
    padding: 1px 9px;
    border-radius: 999px;
    font-size: 0.78rem;
    font-weight: 500;
    background: var(--nego-table);
    color: var(--nego-table-ink);
  }
  .why {
    margin: 0;
    padding-inline-start: 10px;
    border-inline-start: 3px solid var(--nego-stitch);
    line-height: 1.5;
    color: var(--surface-ink, #2b2620);
  }
  .changes {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 0.95rem;
  }
  .changes li {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .what {
    font-size: 0.82rem;
    color: var(--surface-muted, #6b6156);
  }
  .what::first-letter {
    text-transform: uppercase;
  }
  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
  }
  .acts button {
    min-height: 32px;
    font-size: 0.88rem;
    font-weight: 500;
    color: var(--surface-accent, #b80069);
    text-decoration: underline;
    text-decoration-color: transparent;
    text-underline-offset: 3px;
  }
  .acts button:hover {
    text-decoration-color: currentColor;
  }
  .acts button:focus-visible {
    outline: 2px solid var(--surface-accent, #b80069);
    outline-offset: 2px;
    border-radius: 6px;
  }
</style>
