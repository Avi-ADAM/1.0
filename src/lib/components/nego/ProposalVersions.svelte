<script lang="ts">
  /**
   * The versions of a proposal on its vote card. Nothing until someone countered:
   * the card itself is the first version.
   */
  import { t } from '$lib/translations';
  import {
    MISSION_KIND,
    RESOURCE_KIND,
    versionsFromRounds,
    versionsFromSnapshots,
    type Terms
  } from '$lib/nego/versions';
  import type { RoundVote } from '$lib/decision/rounds';
  import VersionCompare from './VersionCompare.svelte';

  type Props = {
    kind: 'mission' | 'resource';
    /** What stands on the row the card is about, by the field names of `$lib/nego/versions`. */
    terms: Terms;
    rounds?: any[] | null;
    /**
     * The rounds are of a candidacy over that row, by this person. Without it they are
     * of the rikma's own proposal, and each holds what it replaced.
     */
    candidate?: { id?: unknown; user?: unknown } | null;
    votes?: RoundVote[] | null;
    createdAt?: string | null;
    projectId?: string | number | null;
  };
  let { kind, terms, rounds = [], candidate = null, votes = [], createdAt = null, projectId = null }: Props = $props();

  const what = $derived(kind === 'mission' ? MISSION_KIND : RESOURCE_KIND);
  const first = $derived({ at: createdAt });
  const versions = $derived(
    candidate
      ? versionsFromRounds(what, { listing: terms, rounds, first, candidate, votes })
      : versionsFromSnapshots(what, { terms, rounds, first, votes })
  );
</script>

{#if versions.length > 1}
  <VersionCompare {versions} fields={what.fields} {projectId} title={$t('nego.v.versions', { count: versions.length })} />
{/if}
