<script>
  /**
   * One requirement axis on a candidacy card — skills, roles or work-ways:
   * what the mission asked for against what the candidate holds.
   * Nothing asked and nothing held renders nothing; nothing asked but held is
   * shown muted as information; asked-but-none-held is stated, not left empty.
   */
  import { t } from '$lib/translations';
  import Tile from '$lib/celim/tile.svelte';
  import { compareRequirement } from '$lib/candidacy/requirementCompare';

  /**
   * @typedef {Object} Props
   * @property {'skills' | 'roles' | 'ways'} kind
   * @property {string} title - heading of the box ("required skills:")
   * @property {string[]} [required]
   * @property {string[]} [held]
   */

  /** @type {Props} */
  let { kind, title, required = [], held = [] } = $props();

  // Spelled out so `npm run check:i18n` can see every key.
  const KEYS = {
    skills: {
      matched: 'common.matchedSkillsHeadline',
      missing: 'common.missingSkillsHeadline',
      extra: 'common.extraSkillsHeadline',
      noneHeld: 'common.reqCompare.noneHeldSkills',
      notRequired: 'common.reqCompare.notRequiredSkills'
    },
    roles: {
      matched: 'common.matchedRolesHeadline',
      missing: 'common.missingRolesHeadline',
      extra: 'common.extraRolesHeadline',
      noneHeld: 'common.reqCompare.noneHeldRoles',
      notRequired: 'common.reqCompare.notRequiredRoles'
    },
    ways: {
      matched: 'common.matchedWaysHeadline',
      missing: 'common.missingWaysHeadline',
      extra: 'common.extraWaysHeadline',
      noneHeld: 'common.reqCompare.noneHeldWays',
      notRequired: 'common.reqCompare.notRequiredWays'
    }
  };

  let cmp = $derived(compareRequirement(required, held));
  let k = $derived(KEYS[kind]);
  let total = $derived(cmp.matched.length + cmp.missing.length);
  let tone = $derived(
    cmp.noneHeld
      ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
      : cmp.missing.length > 0
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
        : 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
  );
</script>

{#if cmp.mode === 'compare'}
  <section>
    <div class="mb-2 flex items-center gap-2">
      <h4 class="font-bold text-barbi text-lg">{title}</h4>
      <span class="rounded-full px-2 py-0.5 text-xs font-bold {tone}">
        {$t('common.reqCompare.matchCount', {
          matched: cmp.matched.length,
          total
        })}
      </span>
    </div>
    <div
      class="rounded-lg border-2 border-barbi bg-gray-50 p-3 dark:bg-gray-800/50 flex flex-col gap-3"
    >
      {#if cmp.noneHeld}
        <p
          class="flex items-center gap-2 rounded-md bg-red-50 px-2 py-1.5 text-sm font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-300"
        >
          <span aria-hidden="true">⚠</span>
          {$t(k.noneHeld)}
        </p>
      {:else}
        <div>
          <div class="mb-2 text-sm font-bold text-green-600 dark:text-green-400">
            ✓ {$t(k.matched)}
          </div>
          <div class="flex flex-wrap gap-2">
            {#each cmp.matched as word (word)}
              <Tile sm={true} big={true} bg="green" {word} />
            {/each}
          </div>
        </div>
      {/if}

      {#if cmp.missing.length > 0}
        <div>
          <div class="mb-2 text-sm font-bold text-red-600 dark:text-red-400">
            ✗ {$t(k.missing)}
          </div>
          <div class="flex flex-wrap gap-2">
            {#each cmp.missing as word (word)}
              <Tile sm={true} big={true} bg="red" {word} />
            {/each}
          </div>
        </div>
      {/if}

      {#if cmp.extra.length > 0}
        <div>
          <div class="mb-2 text-sm font-bold text-blue-600 dark:text-blue-400">
            + {$t(k.extra)}
          </div>
          <div class="flex flex-wrap gap-2">
            {#each cmp.extra as word (word)}
              <Tile sm={true} big={true} bg="blue" {word} />
            {/each}
          </div>
        </div>
      {/if}
    </div>
  </section>
{:else if cmp.mode === 'notRequired'}
  <section
    class="rounded-lg border border-dashed border-gray-300 p-3 dark:border-gray-600"
  >
    <div class="mb-2 text-sm text-gray-500 dark:text-gray-400">
      {$t(k.notRequired)}
    </div>
    <div class="flex flex-wrap gap-2">
      {#each cmp.extra as word (word)}
        <Tile sm={true} big={true} bg="gray" {word} />
      {/each}
    </div>
  </section>
{/if}
