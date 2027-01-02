<!--
  "What to start?": to ask, to offer, or something inside a rikma (docs/inprogress/PLAN_TWO_SIDES.md §4.3).
  Every form it opens already existed; this only leads to them. Whatever belongs to a rikma goes
  straight to its form from inside that rikma, or when there is only one; otherwise it asks which.
-->
<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { page } from '$app/state';
  import { t } from '$lib/translations';
  import { buildQuickCreateHref, type QuickCreateKind } from '$lib/quick-create/actions';
  import type { SideId } from '$lib/nav/siteMap';
  import { nav } from '$lib/nav/state.svelte';
  import NavIcon, { type NavIconName } from './NavIcon.svelte';
  import RikmaFace from './RikmaFace.svelte';
  import Stone from './Stone.svelte';

  let { uid = null, side }: { uid?: string | number | false | null; side: SideId } = $props();

  interface Item {
    id: string;
    icon: NavIconName;
    href?: string;
    /** Made inside a rikma: the address depends on which. */
    kind?: QuickCreateKind;
    hint?: boolean;
  }
  const NEW_RIKMA = '/me?action=createproject';
  const GROUPS: Record<'inRikma' | 'offer' | 'ask', { stone: SideId; items: Item[] }> = {
    inRikma: {
      stone: 'doing',
      items: [
        { id: 'task', icon: 'task', kind: 'task' },
        { id: 'mission', icon: 'mission', kind: 'mission' },
        { id: 'resource', icon: 'resource', kind: 'resource' },
        { id: 'rikma', icon: 'rikma', href: NEW_RIKMA }
      ]
    },
    offer: {
      stone: 'doing',
      items: [
        { id: 'direct', icon: 'direct', href: '/deals/offers/new', hint: true },
        { id: 'service', icon: 'service', href: '/me/offerings?new=1', hint: true },
        { id: 'product', icon: 'product', kind: 'product', hint: true }
      ]
    },
    ask: {
      stone: 'buy',
      items: [
        { id: 'wish', icon: 'wish', href: '/concierge/new', hint: true },
        { id: 'together', icon: 'together', href: '/concierge/new?together=1', hint: true }
      ]
    }
  };

  // The side I am on comes first. Decided once: a list that reorders under the finger is a wrong tap.
  const order = untrack(() =>
    side === 'buy' || nav.rikmas?.length === 0
      ? (['ask', 'offer', 'inRikma'] as const)
      : (['inRikma', 'offer', 'ask'] as const)
  );

  const LAST_RIKMA = 'quickCreateLastProject';
  const lastRikma = () => {
    try {
      return localStorage.getItem(`${LAST_RIKMA}:${uid}`);
    } catch {
      return null;
    }
  };
  function remember(id: string) {
    try {
      localStorage.setItem(`${LAST_RIKMA}:${uid}`, id);
    } catch {
      // the list simply starts in its own order next time
    }
  }

  const only = $derived(
    page.params.projectId ?? (nav.rikmas?.length === 1 ? String(nav.rikmas[0].id) : null)
  );
  let asking = $state<QuickCreateKind | null>(null);
  const last = lastRikma();
  const list = $derived([...(nav.rikmas ?? [])].sort((a, b) => Number(String(b.id) === last) - Number(String(a.id) === last)));

  let which = $state<HTMLElement>();
  async function ask(kind: QuickCreateKind) {
    asking = kind;
    await tick();
    which?.focus();
  }
</script>

{#snippet face(item: Item)}
  <span class="coin"><NavIcon name={item.icon} size={30} /></span>
  <span class="words">
    <strong>{$t(`nav.start.${item.id}`)}</strong>
    {#if item.hint}<small>{$t(`nav.start.${item.id}Hint`)}</small>{/if}
  </span>
{/snippet}

{#if asking}
  {@const kind = asking}
  <div class="which">
    <button type="button" class="back" onclick={() => (asking = null)}>
      <NavIcon name="back" size={20} />{$t('nav.start.back')}
    </button>
    <h3 tabindex="-1" bind:this={which}>{$t('nav.start.which')}</h3>
  </div>
  {#if nav.rikmas?.length}
    <ul>
      {#each list as r (r.id)}
        <li>
          <a class="rikma" href={buildQuickCreateHref(kind, r.id)} onclick={() => remember(String(r.id))}>
            <RikmaFace name={r.projectName} pic={r.profilePic} /><span dir="auto">{r.projectName}</span>
          </a>
        </li>
      {/each}
    </ul>
  {:else if nav.rikmas || nav.rikmasFailed}
    <p class="none">{$t(nav.rikmas ? 'nav.ui.noRikmas' : 'common.quickCreate.loadError')}</p>
    <div class="items" style:--n={2}>
      {#if nav.rikmasFailed}
        <button type="button" class="item" onclick={() => nav.loadRikmas()}>
          <span class="coin"><NavIcon name="recent" size={30} /></span>
          <span class="words"><strong>{$t('common.quickCreate.retry')}</strong></span>
        </button>
      {/if}
      <a class="item" href={NEW_RIKMA}>{@render face(GROUPS.inRikma.items[3])}</a>
    </div>
  {:else}
    <p class="none" role="status">{$t('common.quickCreate.loading')}</p>
  {/if}
{:else}
  {#each order as id (id)}
    {@const g = GROUPS[id]}
    <section class={id}>
      <h3><Stone side={g.stone} size={26} />{$t(`nav.start.${id}`)}</h3>
      <div class="items" style:--n={g.items.length}>
        {#each g.items as item (item.id)}
          {@const href = item.href ?? (only ? buildQuickCreateHref(item.kind!, only) : null)}
          {#if href}
            <a class="item" {href}>{@render face(item)}</a>
          {:else}
            <button type="button" class="item" onclick={() => ask(item.kind!)}>{@render face(item)}</button>
          {/if}
        {/each}
      </div>
    </section>
  {/each}
{/if}

<style>
  section {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
  }
  h3 {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    font-family: var(--nv-title);
    font-size: 23px;
    font-weight: 700;
    line-height: 1.1;
    color: var(--nv-hot);
    outline: none;
  }
  :global(html.personal.dark) h3 {
    color: #eee8aa;
  }
  .items {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    gap: 8px;
  }
  .item {
    padding: 0;
    border: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    background: none;
    color: inherit;
    font: inherit;
    text-align: center;
    text-decoration: none;
    cursor: pointer;
  }
  .coin {
    flex: none;
    width: 66px;
    height: 66px;
    border: 2px solid #e0368c;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: radial-gradient(circle at 35% 30%, #fcf6ba, #eee8aa 45%, #bf953f);
    color: #5c0233;
    box-shadow:
      0 4px 16px rgba(240, 46, 140, 0.4),
      inset 1px 1px 0 rgba(255, 255, 255, 0.9);
    transition: transform 0.15s ease;
  }
  .item:active .coin {
    transform: scale(0.94);
  }
  .words {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  strong {
    font-size: 17px;
    line-height: 1.15;
  }
  small {
    font-size: 15px;
    line-height: 1.25;
    color: var(--nv-mute);
    text-wrap: balance;
  }

  .which {
    position: relative;
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .back {
    position: absolute;
    inset-inline-start: -6px;
    min-height: 44px;
    padding-inline: 6px;
    border: 0;
    display: flex;
    align-items: center;
    gap: 4px;
    background: none;
    color: var(--nv-mute);
    font: inherit;
    font-size: 16px;
    cursor: pointer;
  }
  .back :global(svg) {
    transform: scaleX(-1);
  }
  :global([dir='rtl']) .back :global(svg) {
    transform: none;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
    gap: 10px;
  }
  .rikma {
    min-height: 56px;
    display: flex;
    align-items: center;
    gap: 9px;
    color: inherit;
    font-size: 16.5px;
    font-weight: 700;
    line-height: 1.2;
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  .none {
    margin: 0;
    text-align: center;
    color: var(--nv-mute);
  }

  :global(html.business) section {
    align-items: stretch;
    gap: 6px;
  }
  :global(html.business) h3 {
    padding-inline: 2px;
    font-size: 18px;
    line-height: 1.3;
    color: inherit;
  }
  :global(html.business) .items {
    grid-template-columns: minmax(0, 1fr);
  }
  :global(html.business) .inRikma .items {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  :global(html.business) .item {
    min-height: 50px;
    padding: 6px 14px;
    flex-direction: row;
    gap: 12px;
    border: 1px solid var(--nv-line);
    border-radius: 14px;
    background: var(--nv-card);
    text-align: start;
  }
  :global(html.business) .item:hover {
    border-color: var(--nv-hot);
  }
  :global(html.business) .coin {
    width: 26px;
    height: 26px;
    border: 0;
    background: none;
    color: var(--nv-hot);
    box-shadow: none;
  }
  :global(html.business) .coin :global(svg) {
    width: 24px;
    height: 24px;
  }
  @media (prefers-reduced-motion: reduce) {
    .coin {
      transition: none;
    }
  }
</style>
