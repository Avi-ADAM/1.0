<script lang="ts">
  /** The versions of a change to the rikma, on its vote card. Nothing until someone countered. */
  import { locale, t } from '$lib/translations';
  import { decisionFields, decisionVersions, type DecisionRounds } from '$lib/nego/claims';
  import type { Question } from '$lib/decision/question';
  import type { RoundVote } from '$lib/decision/rounds';
  import type { Toolset } from '$lib/plugins/types';
  import { decisionWords } from './decisionWords';
  import VersionCompare from './VersionCompare.svelte';

  type Props = {
    rounds: DecisionRounds | null;
    votes?: RoundVote[] | null;
    toolset?: Toolset | null;
    question?: Question | null;
    projectId?: string | number | null;
  };
  let { rounds, votes = [], toolset = null, question = null, projectId = null }: Props = $props();

  const fields = $derived(decisionFields(rounds, decisionWords($t, $locale, { toolset, question })));
  const versions = $derived(decisionVersions(fields, rounds, votes));
</script>

{#if versions.length > 1}
  <VersionCompare {versions} {fields} {projectId} title={$t('nego.v.versions', { count: versions.length })} />
{/if}
