<!--
  The steps of a tools proposal, on the card a member votes with: not only "add
  X" but what X is, what the rikma gets from it, and the way to its page.
  The words are the store's own ($lib/plugins/about), so the card never says
  something the plugin's page does not.
-->
<script lang="ts">
  import { t } from '$lib/translations';
  import { doorOfTool } from '$lib/moach/nav';
  import { aboutChange } from '$lib/plugins/about';
  import { describeChange } from '$lib/plugins/toolset';
  import type { PluginChange, Toolset } from '$lib/plugins/types';
  import PluginGem from './PluginGem.svelte';
  import { hueOfDoor } from './gem';

  let { changes, toolset = null, projectId }: { changes: PluginChange[]; toolset?: Toolset | null; projectId: string | number } = $props();

  let steps = $derived(changes.map((change) => ({ change, about: aboutChange(change, toolset) })));
  const FACTS = ['place', 'code', 'data', 'remove'] as const;
  const LINK = 'text-sm font-semibold text-barbi underline underline-offset-4 dark:text-mpink';
</script>

<ul class="flex flex-col gap-4 text-start text-gray-800 dark:text-gray-100">
  {#each steps as { change, about } (change.key)}
    <li class="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
      <div class="flex items-center gap-3">
        {#if about?.from === 'store'}
          <PluginGem hue={about.listing.shelf} glyph={about.listing.glyph} size={60} />
        {:else if about?.from === 'included'}
          <PluginGem hue={hueOfDoor(doorOfTool(about.tool)?.id)} size={44} />
        {:else if about?.icon}
          <img class="h-11 w-11 flex-none rounded-xl object-cover" src={about.icon} alt="" width="44" height="44" loading="lazy" referrerpolicy="no-referrer" />
        {:else}
          <PluginGem glyph="puzzle" size={44} />
        {/if}
        <div class="min-w-0">
          <p class="break-words font-bold leading-snug">{describeChange($t, change, toolset)}</p>
          {#if about?.from === 'store'}
            <p class="text-xs text-gray-600 dark:text-gray-400">{$t('store.by', { name: about.listing.author })}</p>
          {:else if about?.from === 'outside' && change.op !== 'add' && change.op !== 'list'}
            <!-- A new address is already named in the step itself. -->
            <p class="text-xs text-gray-600 dark:text-gray-400"><bdi dir="ltr">{new URL(about.page).hostname}</bdi></p>
          {/if}
        </div>
      </div>

      {#if about?.from === 'store'}
        <p class="text-sm">{$t(`store.p.${about.key}.about`)}</p>
      {:else if about?.from === 'included'}
        <p class="text-sm">{$t(`moach.nav.desc.${about.tool}`)}</p>
      {:else if about?.description}
        <p class="break-words text-sm" dir="auto">{about.description}</p>
      {/if}

      {#if about}
        <div class="flex flex-wrap gap-x-5 gap-y-2">
          {#if about.from !== 'included' && about.href}
            <a class={LINK} href={about.href} target="_blank" rel="noopener">{$t('store.card.page')}</a>
          {/if}
          {#if about.from === 'outside'}
            {#if about.source}
              <a class={LINK} href={about.source} target="_blank" rel="noopener noreferrer">{$t('store.outside.about')}</a>
            {/if}
            {#if change.op !== 'off'}
              <a class={LINK} href={about.page} target="_blank" rel="noopener noreferrer">{$t('store.card.address')}</a>
            {/if}
          {/if}
          {#if change.op === 'off'}
            <!-- Still on, so it can be looked at before answering. -->
            <a class={LINK} href="/moach/{projectId}/{about.from === 'outside' ? `x/${change.key}` : about.tool}">{$t('store.card.look')}</a>
          {/if}
        </div>
      {/if}

      {#if about?.from === 'store' && change.op === 'on'}
        {@const p = `store.p.${about.key}`}
        <!-- One plugin on the table is read in full; several are opened one by one. -->
        <details open={steps.length === 1}>
          <summary class="cursor-pointer text-sm font-bold">{$t('store.gets')}</summary>
          <dl class="mt-2 flex flex-col gap-2">
            {#each about.listing.adds as add (add)}
              <div class="border-s-2 border-barbi/40 ps-3 text-sm dark:border-mpink/50">
                <dt class="font-semibold">{$t(`${p}.adds.${add}.title`)}</dt>
                <dd class="text-gray-600 dark:text-gray-300">{$t(`${p}.adds.${add}.text`)}</dd>
              </div>
            {/each}
          </dl>
        </details>
        <dl class="flex flex-col gap-1 text-xs">
          {#each FACTS as fact (fact)}
            <div>
              <dt class="inline font-semibold">{$t(`store.facts.${fact}.title`)}:</dt>
              <dd class="inline text-gray-600 dark:text-gray-300">{$t(`store.facts.${fact}.text`, { door: $t(`moach.nav.door.${about.listing.door ?? 'plugins'}`) })}</dd>
            </div>
          {/each}
        </dl>
      {/if}
    </li>
  {/each}
</ul>
