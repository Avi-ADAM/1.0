<script lang="ts">
  /**
   * Every version of a proposal, on one thread: pick one and read what it changed
   * from the one before it, from the first, or the whole of it. Used on the vote
   * cards and inside the counter form.
   */
  import type { Snippet } from 'svelte';
  import { locale, t } from '$lib/translations';
  import { nameOf } from '$lib/translation/memberName';
  import { formatWhen } from '$lib/time/formatWhen';
  import { clock } from '$lib/stores/clock.svelte';
  import { intlOf } from '$lib/i18n/locales.js';
  import { authorOf, personOf } from '$lib/nego/people';
  import type { NegoVersion, TermField } from '$lib/nego/versions';
  import PersonDot from './PersonDot.svelte';
  import VersionTerms from './VersionTerms.svelte';

  type Props = {
    versions: NegoVersion[];
    fields: TermField[];
    projectId?: string | number | null;
    /** Hidden where the host already says it. */
    title?: string;
    /** What can be done with the version that is open. */
    action?: Snippet<[NegoVersion]>;
  };
  let { versions, fields, projectId = null, title = '', action }: Props = $props();

  type Mode = 'prev' | 'first' | 'full';
  let picked = $state<number | null>(null);
  let mode = $state<Mode>('prev');

  // The version on the table is the one to open with, also after a new one lands on it.
  const at = $derived(Math.min(picked ?? versions.length - 1, versions.length - 1));
  const version = $derived(versions[at]);
  const stops = $derived(
    versions.map((v) => ({
      n: v.n,
      onTable: v.onTable,
      who: authorOf(v, projectId, $nameOf, $t),
      when: formatWhen(v.at, clock.minutes, intlOf($locale))?.short ?? ''
    }))
  );
  const isFirst = $derived(at === 0);
  const against = $derived(
    isFirst || mode === 'full' ? null : mode === 'first' ? versions[0].terms : versions[at - 1].terms
  );
  const heading = $derived(
    isFirst
      ? $t(version?.side === 'project' ? 'nego.v.listing' : 'nego.v.first')
      : $t(mode === 'full' ? 'nego.v.number' : 'nego.v.changedIn', { count: version?.n })
  );
  const signed = $derived(
    (version?.signed ?? []).map((id) => personOf(id, id === version.by ? version.byUser : null, projectId, $nameOf).name).filter(Boolean)
  );
  const MODES: { id: Mode; key: string }[] = [
    { id: 'prev', key: 'nego.v.versusPrev' },
    { id: 'first', key: 'nego.v.versusFirst' },
    { id: 'full', key: 'nego.v.full' }
  ];
  // Against the first and against the one before are the same question on the second version.
  const modes = $derived(MODES.filter((m) => !(m.id === 'first' && at === 1)));
  const shownMode = $derived(modes.some((m) => m.id === mode) ? mode : 'prev');
</script>

{#if version}
  <section class="nego-ui compare">
    {#if title}<h3 class="title">{title}</h3>{/if}

    <ol class="thread">
      {#each stops as v, i (v.n)}
        <li>
          <button type="button" class="stop" aria-pressed={i === at} onclick={() => (picked = i)}>
            <PersonDot person={v.who} size={44} gold={v.onTable} picked={i === at} />
            <span class="name" dir="auto">{v.who.name}</span>
            <span class="when">{v.when}</span>
            {#if v.onTable}<span class="now">{$t('nego.v.onTable')}</span>{/if}
          </button>
        </li>
      {/each}
    </ol>

    {#if !isFirst}
      <div class="modes" role="group" aria-label={$t('nego.v.compare')}>
        {#each modes as m (m.id)}
          <button type="button" aria-pressed={shownMode === m.id} onclick={() => (mode = m.id)}>{$t(m.key)}</button>
        {/each}
      </div>
    {/if}

    <h4 class="heading">{heading}</h4>
    {#if version.why}<p class="why" dir="auto">{version.why}</p>{/if}
    <VersionTerms {fields} terms={version.terms} {against} {projectId} />

    <div class="foot">
      <p class="signed">
        {signed.length ? $t('nego.v.signed', { names: signed.join(', ') }) : version.onTable ? $t('nego.v.nobody') : ''}
      </p>
      {@render action?.(version)}
    </div>
  </section>
{/if}

<style>
  .compare {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 18px;
    border-radius: 16px;
    background: var(--surface, #fff);
    border: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
  }
  .title {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 700;
    color: var(--surface-ink, #2b2620);
  }
  .thread {
    display: flex;
    margin: 0 -18px;
    padding: 8px 18px 4px;
    list-style: none;
    overflow-x: auto;
    scrollbar-width: thin;
  }
  .thread li {
    position: relative;
    flex: 1 0 84px;
    display: flex;
    justify-content: center;
  }
  /* The stitch from each version to the next. */
  .thread li + li::before {
    content: '';
    position: absolute;
    top: 22px;
    inset-inline: -50% 50%;
    border-top: 2px dashed var(--nego-stitch);
    pointer-events: none;
  }
  .stop {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-width: 72px;
    color: var(--surface-ink, #2b2620);
    font-weight: 400;
  }
  .name {
    margin-top: 4px;
    max-width: 96px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.9rem;
    font-weight: 500;
  }
  .when {
    font-size: 0.78rem;
    color: var(--surface-muted, #6b6156);
    white-space: nowrap;
  }
  .now {
    padding: 1px 8px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 500;
    background: var(--nego-table);
    color: var(--nego-table-ink);
    white-space: nowrap;
  }
  .modes {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 14px;
    background: var(--surface-2, #f7f5ef);
  }
  .modes button {
    flex: 1;
    min-height: 40px;
    padding: 4px 8px;
    border-radius: 11px;
    font-size: 0.9rem;
    font-weight: 500;
    line-height: 1.2;
    color: var(--surface-ink, #2b2620);
  }
  .modes button[aria-pressed='true'] {
    background: var(--surface, #fff);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);
  }
  .heading {
    margin: 4px 0 -4px;
    font-size: 1.05rem;
    font-weight: 700;
    color: var(--surface-ink, #2b2620);
  }
  .why {
    margin: 0;
    padding-inline-start: 12px;
    border-inline-start: 3px solid var(--nego-stitch);
    line-height: 1.5;
    color: var(--surface-ink, #2b2620);
  }
  .foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }
  .foot:not(:has(button)) .signed:empty {
    display: none;
  }
  .signed {
    flex: 1 1 10rem;
    margin: 0;
    font-size: 0.9rem;
    color: var(--surface-muted, #6b6156);
  }
  button:focus-visible {
    outline: 2px solid var(--surface-accent, #b80069);
    outline-offset: 2px;
    border-radius: 12px;
  }
</style>
