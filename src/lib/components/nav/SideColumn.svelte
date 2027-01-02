<!--
  The same map on a wide screen: every room one click away (docs/inprogress/PLAN_TWO_SIDES.md §4.4).
  Always in the markup of a member's page and shown from 1280px up by CSS, so the page does not
  jump once it wakes. The page beside it learns its width from `--nav-w` (app.postcss).
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { t } from '$lib/translations';
  import { roomKey, sideKey, type Place, type Side } from '$lib/nav/siteMap';
  import { nav } from '$lib/nav/state.svelte';
  import NavIcon from './NavIcon.svelte';
  import Stone from './Stone.svelte';
  import coin from './art/coin.svg?no-inline';

  interface Props {
    sides: readonly Side[];
    place: Place | null;
    waiting: string;
    onfold: () => void;
    note?: Snippet;
  }
  let { sides, place, waiting, onfold, note }: Props = $props();
</script>

<nav class="nav-column" aria-label={$t('nav.ui.menu')} data-how="menu">
  <div class="masthead">
    <a class="logo" href="/hub" aria-label="1lev1, {$t('nav.side.home')}"><img src={coin} alt="" width="46" height="46" loading="lazy" /></a>
    <button type="button" class="find" aria-expanded={nav.open === 'all'} onclick={() => nav.toggle('all')}>
      <NavIcon name="search" size={19} /><span>{$t('nav.ui.where')}</span><kbd dir="ltr">Ctrl K</kbd>
    </button>
    {@render note?.()}
  </div>
  <button type="button" class="start" aria-expanded={nav.open === 'plus'} onclick={() => nav.toggle('plus')}>
    <span class="gem"><NavIcon name="plus" size={26} stroke={2.6} /></span>
    <span class="say">{$t('nav.ui.startShort')}</span>
  </button>
  {#each sides as s (s.id)}
    <div class="side" class:here={s.id === place?.side} role="group" aria-label={$t(sideKey(s.id))}>
      <a class="name" href={s.rooms[0].href} aria-current={s.id === 'home' && place?.room === 'home' ? 'page' : undefined}>
        <Stone side={s.id} size={26} icon />{$t(sideKey(s.id))}
      </a>
      {#each s.rooms as r (r.id)}
        {#if r.id !== 'home'}
          <a class="room" href={r.href} aria-current={r.id === place?.room ? 'page' : undefined}>
            {$t(roomKey(r.id))}
            {#if r.id === 'lev' && waiting}<span class="count" aria-label={$t('nav.ui.waiting', { count: waiting })}>{waiting}</span>{/if}
          </a>
        {/if}
      {/each}
    </div>
  {/each}
  <button type="button" class="fold" onclick={onfold}><NavIcon name="fold" size={19} />{$t('nav.ui.fold')}</button>
</nav>

<style>
  .nav-column {
    display: none;
  }
  @media (min-width: 1280px) {
    .nav-column {
      position: fixed;
      z-index: 48;
      inset-block: 0;
      inset-inline-start: 0;
      width: var(--nav-w);
      padding: 16px 14px 12px 20px;
      display: flex;
      flex-direction: column;
      gap: 7px;
      overflow-y: auto;
      overscroll-behavior: contain;
      scrollbar-width: thin;
      scrollbar-color: var(--nv-line) transparent;
      background: var(--nv-column);
      color: var(--nv-ink);
      font-size: 17px;
      line-height: 1.25;
    }
  }
  :global(.site-nav.open) .nav-column {
    z-index: 1001;
  }
  a,
  button {
    color: inherit;
    font: inherit;
    text-decoration: none;
  }
  button {
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }

  .masthead {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 9px;
  }
  .logo {
    flex: none;
  }
  .logo img {
    display: block;
    width: 46px;
    height: 46px;
  }
  .find {
    flex: 1;
    min-width: 0;
    height: 44px;
    padding-inline: 12px;
    display: flex;
    align-items: center;
    gap: 7px;
    border: 1px solid var(--nv-line);
    border-radius: 22px;
    background: var(--nv-field);
    color: var(--nv-mute);
    text-align: start;
  }
  .find span {
    flex: 1;
  }
  .find:hover {
    border-color: var(--nv-hot);
  }
  kbd {
    font: inherit;
    font-size: 13px;
  }

  .start {
    position: relative;
    flex: none;
    height: 50px;
    margin: 8px 0 4px;
    padding: 1.5px;
    border-radius: 25px;
    background: var(--metal);
  }
  .say {
    height: 100%;
    padding-inline-start: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 23.5px;
    background: var(--wine);
    color: #ffe7ad;
    font-size: 19px;
    font-weight: 700;
    box-shadow: inset 0 1px 0 rgba(255, 190, 220, 0.35);
  }
  .gem {
    position: absolute;
    inset-inline-start: -6px;
    top: -8px;
    width: 66px;
    height: 66px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #5c0233;
  }

  .name {
    min-height: 34px;
    display: flex;
    align-items: center;
    gap: 9px;
    font-family: var(--nv-title);
    font-size: 21px;
    font-weight: 700;
    color: var(--nv-hot);
  }
  .name[aria-current] {
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 5px;
  }
  .room {
    min-height: 33px;
    margin-inline-start: 23px;
    padding-inline: 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-radius: 17px;
  }
  .room:hover {
    background: color-mix(in srgb, var(--nv-hot) 12%, transparent);
  }
  .room[aria-current] {
    background: var(--plate);
    color: var(--plate-ink);
    font-weight: 700;
  }
  .count {
    min-width: 26px;
    padding-inline: 7px;
    border-radius: 10px;
    background: var(--nv-count);
    color: var(--nv-count-ink);
    font-size: 14px;
    font-weight: 700;
    line-height: 20px;
    text-align: center;
  }
  .fold {
    min-height: 40px;
    margin-top: auto;
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--nv-mute);
    font-size: 15px;
    text-align: start;
  }
  .fold:hover {
    color: var(--nv-hot);
  }

  /* Personal: the cord of the crown along the edge */
  :global(html:not(.business)) .nav-column::before {
    content: '';
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    width: 8px;
    background: url('./art/cord-v.webp?no-inline') repeat-y 0 0 / 8px 84px;
  }
  :global(html:not(.business)) .gem {
    background: url('./art/plus.webp?no-inline') center / contain no-repeat;
    filter: drop-shadow(0 3px 5px rgba(0, 0, 0, 0.5));
  }

  /* Business: a plain card with one line */
  :global(html.business) .nav-column {
    padding-inline: 14px;
    border-inline-end: 1px solid var(--nv-line);
  }
  :global(html.business) .logo {
    display: none;
  }
  :global(html.business) .find {
    border-radius: 12px;
  }
  :global(html.business) .start {
    height: 46px;
    padding: 0 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    border-radius: 23px;
    background: var(--nv-act);
    color: #fff;
  }
  :global(html.business) .gem {
    position: static;
    width: auto;
    height: auto;
    color: inherit;
  }
  :global(html.business) .say {
    height: auto;
    padding: 0;
    background: none;
    box-shadow: none;
    color: inherit;
    font-size: 18px;
  }
  :global(html.business) .name {
    padding-inline: 6px;
    gap: 11px;
    font-size: 17px;
    color: var(--nv-mute);
  }
  :global(html.business) .here .name {
    color: var(--nv-hot);
  }
  :global(html.business) .room {
    min-height: 34px;
    margin-inline-start: 28px;
    border-radius: 12px;
    color: var(--nv-sheet-ink);
  }
  :global(html.business) .room[aria-current] {
    background: var(--nv-soft);
    color: var(--nv-hot);
  }
</style>
