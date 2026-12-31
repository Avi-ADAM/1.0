<script lang="ts">
  /** One version against another, field by field; with no other, the version whole. */
  import { t } from '$lib/translations';
  import { isBlank, sameTerm, termOf, type TermField, type Terms } from '$lib/nego/versions';
  import TermChange from './TermChange.svelte';
  import TermValue from './TermValue.svelte';

  type Props = {
    fields: TermField[];
    terms: Terms;
    /** What to compare with; null = show everything as it is. */
    against?: Terms | null;
    projectId?: string | number | null;
  };
  let { fields, terms, against = null, projectId = null }: Props = $props();

  const lines = $derived(
    fields
      .map((f) => {
        const now = termOf(f, terms);
        const was = against ? termOf(f, against) : now;
        return { f, now, was, changed: !!against && !sameTerm(f.kind, was, now) };
      })
      // A comparison is the differences alone; a whole version is what it says.
      .filter((l) => (against ? l.changed : !isBlank(l.f.kind, l.now)))
  );
</script>

{#if lines.length}
  <dl>
    {#each lines as l (l.f.key)}
      <div class="term-line">
        {#if l.f.label}<dt>{$t(l.f.label)}</dt>{/if}
        <dd>
          {#if l.changed}
            <TermChange field={l.f} from={l.was} to={l.now} {projectId} />
          {:else}
            <TermValue field={l.f} value={l.now} {projectId} />
          {/if}
        </dd>
      </div>
    {/each}
  </dl>
{:else}
  <p class="same">{$t('nego.v.same')}</p>
{/if}

<style>
  dl {
    margin: 0;
  }
  .term-line {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 16px;
    align-items: baseline;
    padding: 12px 0;
    border-top: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
  }
  dt {
    flex: 0 0 7rem;
    font-size: 0.9rem;
    color: var(--surface-muted, #6b6156);
  }
  dt::first-letter {
    text-transform: uppercase;
  }
  dd {
    flex: 1 1 12rem;
    min-width: 0;
    margin: 0;
    font-size: 1rem;
    line-height: 1.55;
  }
  .same {
    margin: 0;
    padding: 12px 0;
    border-top: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
    color: var(--surface-muted, #6b6156);
  }
</style>
