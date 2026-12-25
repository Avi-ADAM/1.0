<!--
  What each member brought to the rikma (moach redesign step 6): the badge in
  the middle, the members around it, and outside each one the missions ● and
  resources ◆ they gave. The lines to the badge are as thick as what they
  carry. Tapping a face shows that member's card.

  It draws the rows and the shares the pie draws (`memberShares`); nothing is
  computed differently here.
-->
<script lang="ts">
  import { nameOf } from '$lib/translation/memberName';
  import { t } from '$lib/translations';
  import { useFormatMoney } from '$lib/money/context.svelte';
  import AuthorityBadge from '$lib/components/ui/AuthorityBadge.svelte';
  import {
    BADGE_R,
    FACE_R,
    MAP,
    MAP_SEATS,
    dotPlaces,
    flowLines,
    mapSeats,
    memberContributions,
    type Contribution,
    type Item
  } from '$lib/moach/contribution';

  type Member = {
    uid: string | number;
    username: string;
    /** A rikma holding a share here, not a person. */
    rikmaId?: string;
    total: number;
    p: number;
    color: string;
    photo: string | null;
    initial: string;
    /** What of it is covered (`coverLine`), where the rikma covers first. */
    line?: { missing: number } | null;
  };

  let {
    projectId,
    projectName = '',
    logoSrc = '',
    members,
    net,
    others = 0,
    fmiData = [],
    rikmashes = [],
    stipendPayments = [],
    running = [],
    focus = $bindable(null),
    onDetails
  }: {
    projectId: string;
    projectName?: string;
    logoSrc?: string;
    /** Sorted, largest share first — the pie's own list. */
    members: Member[];
    net: number;
    others?: number;
    fmiData?: any[];
    rikmashes?: any[];
    stipendPayments?: any[];
    running?: any[];
    /** The member whose card is open. */
    focus?: string | null;
    /** Open the full breakdown on this member. */
    onDetails: (uid: string | number) => void;
  } = $props();

  const fmt = useFormatMoney();
  const NONE: Contribution = { items: [], work: 0, resources: 0, funding: 0 };
  const PARTS = [
    { id: 'work', color: '#02ffbb' },
    { id: 'resources', color: '#eee8aa' },
    { id: 'funding', color: '#74bfff' }
  ] as const;

  let only = $state<'all' | 'mission' | 'resource'>('all');
  let hovered = $state<string | null>(null);
  let side = $state(600);

  let by = $derived(memberContributions({ fmiData, rikmashes, stipendPayments, running }));
  let ringMembers = $derived(members.slice(0, MAP_SEATS));
  let chosen = $derived(members.find((m) => String(m.uid) === String(focus)) ?? members[0] ?? null);
  let mine = $derived(chosen ? (by[String(chosen.uid)] ?? NONE) : NONE);
  let missions = $derived(mine.items.filter((i) => i.kind === 'mission'));
  let resources = $derived(mine.items.filter((i) => i.kind === 'resource'));

  const partShown = (id: string) =>
    only === 'all' || (only === 'mission' && id === 'work') || (only === 'resource' && id === 'resources');

  let drawn = $derived.by(() => {
    const { seats, size } = mapSeats(ringMembers.length);
    const all = ringMembers.map((m) => by[String(m.uid)] ?? NONE);
    const heaviest = Math.max(0, ...all.flatMap((c) => PARTS.map((p) => c[p.id])));
    const biggest = Math.max(0, ...all.flatMap((c) => c.items.map((i) => i.total)));
    return ringMembers.map((member, i) => {
      const seat = seats[i];
      const c = all[i];
      const items = c.items.filter((it) => only === 'all' || it.kind === only);
      const { places, more } = dotPlaces(items.length, seat.angle, ringMembers.length);
      const shown = more ? places.length - 1 : places.length;
      return {
        member,
        seat,
        size,
        more,
        morePlace: more ? places[shown] : null,
        dots: items.slice(0, shown).map((item, j) => ({
          item,
          x: places[j].x,
          y: places[j].y,
          r: item.running || biggest <= 0 ? 5.5 : 5.5 + 5 * Math.sqrt(Math.max(0, item.total) / biggest)
        })),
        lines: flowLines(
          PARTS.filter((p) => partShown(p.id)).map((p) => ({ ...p, value: c[p.id] })),
          seat.angle,
          size,
          heaviest
        )
      };
    });
  });

  const pct = (p: number) => (Math.abs(p) >= 10 ? p.toFixed(1) : p.toFixed(2)).replace(/\.?0+$/, '');
  const share = (value: number) => (net > 0 ? (100 * value) / net : 0);
  const hoursText = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });
  const dotKey = (uid: string | number, item: Item) => `${uid}:${item.key}`;
</script>

{#snippet rowsOf(list: Item[], uid: string | number)}
  <ul>
    {#each list as item (item.key)}
      <li onmouseenter={() => (hovered = dotKey(uid, item))} onmouseleave={() => (hovered = null)}>
        <b class={item.kind === 'mission' ? 'm' : 'r'} aria-hidden="true"
          >{item.kind === 'resource' ? '◆' : item.running ? '○' : '●'}</b
        >
        <span class="what">
          {#if item.missionId}
            <a href="/moach/{projectId}/progress/{item.missionId}" dir="auto">{item.name}</a>
          {:else}
            <span dir="auto">{item.name}</span>
          {/if}
          {#if item.running}
            <small>{$t('moach.give.runningNote')}</small>
          {:else if item.hours > 0}
            <small
              >{$t('moach.give.hours', { hours: hoursText(item.hours) })}{item.cycles > 1
                ? ` · ${$t('moach.give.cycles', { count: item.cycles })}`
                : ''}</small
            >
          {/if}
        </span>
        {#if !item.running}<span class="amt">{fmt(item.total)}</span>{/if}
      </li>
    {/each}
  </ul>
{/snippet}

<div class="cm">
  <div class="filter" role="group" aria-label={$t('moach.give.filter')}>
    {#each ['all', 'mission', 'resource'] as const as f (f)}
      <button type="button" class:on={only === f} aria-pressed={only === f} onclick={() => (only = f)}>
        {#if f === 'mission'}<b class="m" aria-hidden="true">●</b>{:else if f === 'resource'}<b class="r" aria-hidden="true">◆</b>{/if}
        {$t(`moach.give.${f}`)}
      </button>
    {/each}
  </div>

  <div class="map" bind:clientWidth={side}>
    <svg viewBox="0 0 {MAP} {MAP}" aria-hidden="true">
      <circle class="track" cx={MAP / 2} cy={MAP / 2} r={FACE_R} />
      {#each drawn as d (d.member.uid)}
        <g class="one" class:on={chosen?.uid === d.member.uid}>
          {#each d.lines as l (l.id)}
            <line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={l.color} stroke-width={l.width} stroke-linecap="round" />
          {/each}
          {#each d.dots as dot (dot.item.key)}
            {@const r = hovered === dotKey(d.member.uid, dot.item) ? dot.r + 4 : dot.r}
            <line
              class="stem"
              x1={d.seat.x}
              y1={d.seat.y}
              x2={dot.x}
              y2={dot.y}
              stroke={dot.item.kind === 'mission' ? '#02ffbb' : '#eee8aa'}
            />
            <!-- The face button and the card's list say the same to a keyboard and a screen reader. -->
            <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
            <g class="dot" onclick={() => (focus = String(d.member.uid))}>
              <title>{dot.item.name}</title>
              {#if dot.item.kind === 'mission'}
                <circle cx={dot.x} cy={dot.y} {r} class="mission" class:running={dot.item.running} />
              {:else}
                <rect
                  x={dot.x - r * 0.85}
                  y={dot.y - r * 0.85}
                  width={r * 1.7}
                  height={r * 1.7}
                  rx="2"
                  class="resource"
                  transform="rotate(45 {dot.x} {dot.y})"
                />
              {/if}
            </g>
          {/each}
          {#if d.morePlace}
            <text x={d.morePlace.x} y={d.morePlace.y} text-anchor="middle" dominant-baseline="central" direction="ltr"
              >+{d.more}</text
            >
          {/if}
        </g>
      {/each}
    </svg>

    <div class="badge">
      <AuthorityBadge {logoSrc} {projectName} size={Math.round((side * BADGE_R * 2) / MAP)} />
    </div>

    {#each drawn as d (d.member.uid)}
      <button
        type="button"
        class="face"
        class:on={chosen?.uid === d.member.uid}
        class:roomy={drawn.length <= 10}
        style="left:{(100 * d.seat.x) / MAP}%;top:{(100 * d.seat.y) / MAP}%;width:{(100 * d.size) / MAP}%;--c:{d.member.color}"
        aria-pressed={chosen?.uid === d.member.uid}
        aria-label="{$nameOf(d.member)} · {pct(d.member.p)}%"
        title={$nameOf(d.member)}
        onclick={() => (focus = String(d.member.uid))}
      >
        <span class="pic">
          {#if d.member.photo}<img src={d.member.photo} alt="" />{:else}{d.member.initial}{/if}
        </span>
        <span class="p" dir="ltr">{pct(d.member.p)}%</span>
      </button>
    {/each}
  </div>

  <p class="key">
    <span><b class="m" aria-hidden="true">●</b> {$t('moach.give.keyMission')}</span>
    <span><b class="m" aria-hidden="true">○</b> {$t('moach.give.keyRunning')}</span>
    <span><b class="r" aria-hidden="true">◆</b> {$t('moach.give.keyResource')}</span>
    <span>{$t('moach.give.keyLine')}</span>
    {#if members.length > MAP_SEATS}
      <span>{$t('moach.give.notAll', { count: members.length - MAP_SEATS })}</span>
    {/if}
    {#if others > 0}
      <span>{$t('moach.split.formerPartners')}: <bdi>{pct(share(others))}%</bdi></span>
    {/if}
  </p>

  {#if chosen}
    <section class="card" aria-label={$nameOf(chosen)}>
      <header>
        <span class="pic" style="--c:{chosen.color}">
          {#if chosen.photo}<img src={chosen.photo} alt="" />{:else}{chosen.initial}{/if}
        </span>
        <div>
          <h3 dir="auto">{$nameOf(chosen)}</h3>
          <p class="muted">
            {fmt(chosen.total)}{#if chosen.line && chosen.total > 0}
              · {chosen.line.missing > 0
                ? $t('moach.cover.missingOf', { amount: fmt(chosen.line.missing) })
                : $t('moach.cover.allCovered')}{/if}
          </p>
        </div>
        <b class="big" dir="ltr">{pct(chosen.p)}%</b>
      </header>

      <div class="bar" aria-hidden="true">
        {#each PARTS as part (part.id)}
          {#if mine[part.id] > 0}<span style="width:{share(mine[part.id])}%;background:{part.color}"></span>{/if}
        {/each}
      </div>
      <p class="parts" aria-live="polite">
        {#each PARTS as part (part.id)}
          {#if mine[part.id]}
            <span
              ><i style="background:{part.color}" aria-hidden="true"></i>{$t(`moach.give.${part.id}`)}:
              <bdi dir="ltr">{pct(share(mine[part.id]))}%</bdi></span
            >
          {/if}
        {/each}
        {#if !mine.work && !mine.resources && !mine.funding}<span>{$t('moach.split.noShareYet')}</span>{/if}
      </p>

      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div class="lists d" tabindex="0" role="group" aria-label={$t('moach.give.title')}>
        {#if missions.length}
          <h4 class="m">{$t('moach.give.mission')} · {missions.length}</h4>
          {@render rowsOf(missions, chosen.uid)}
        {/if}
        {#if resources.length}
          <h4 class="r">{$t('moach.give.resource')} · {resources.length}</h4>
          {@render rowsOf(resources, chosen.uid)}
        {/if}
        {#if !mine.items.length}<p class="muted">{$t('moach.orbit.givesNothingYet')}</p>{/if}
      </div>

      <footer>
        <a href={chosen.rikmaId ? `/project/${chosen.rikmaId}` : `/user/${chosen.uid}`}>{$t(chosen.rikmaId ? 'moach.give.rikmaPage' : 'moach.orbit.profile')}</a>
        {#if mine.work || mine.resources || mine.funding}
          <button type="button" onclick={() => onDetails(chosen.uid)}>{$t('moach.give.details')}</button>
        {/if}
      </footer>
    </section>
  {/if}
</div>

<style>
  .cm {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem 1.5rem;
    color: #ede5d8;
  }
  .m {
    color: #02ffbb;
  }
  .r {
    color: #eee8aa;
  }
  .filter {
    display: flex;
    justify-self: center;
    padding: 3px;
    border-radius: 9999px;
    border: 1px solid rgb(255 255 255 / 0.1);
    background: rgb(32 29 25 / 0.8);
    font-size: 0.85rem;
  }
  .filter button {
    min-height: 2.1rem;
    padding: 0.25rem 0.9rem;
    border-radius: 9999px;
    color: #b8ae9d;
  }
  .filter .on {
    background: #eee8aa;
    color: #171512;
    font-weight: 700;
  }
  .filter .on b {
    color: inherit;
  }
  .map {
    position: relative;
    width: 100%;
    max-width: 600px;
    aspect-ratio: 1;
    margin-inline: auto;
  }
  .map svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .track {
    fill: none;
    stroke: rgb(238 232 170 / 0.22);
    stroke-dasharray: 3 7;
  }
  .one {
    opacity: 0.5;
    transition: opacity 0.2s;
  }
  .one.on {
    opacity: 1;
  }
  .stem {
    opacity: 0.22;
  }
  .one.on .stem {
    opacity: 0.45;
  }
  .dot {
    cursor: pointer;
  }
  .mission {
    fill: #02ffbb;
    stroke: #02ffbb;
    stroke-width: 2;
  }
  .mission.running {
    fill: #0e0d0c;
    stroke-dasharray: 3 3;
  }
  .resource {
    fill: #eee8aa;
  }
  .map text {
    fill: #ede5d8;
    font-size: 13px;
    font-weight: 700;
  }
  .badge {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    pointer-events: none;
  }
  .face {
    position: absolute;
    aspect-ratio: 1;
    transform: translate(-50%, -50%);
    border-radius: 9999px;
    opacity: 0.8;
  }
  /* A phone's map shrinks; a face stays big enough for a finger while there is room. */
  .face.roomy {
    min-width: 2.4rem;
  }
  .face:hover,
  .face.on {
    opacity: 1;
  }
  .pic {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    overflow: hidden;
    border-radius: 9999px;
    background: var(--c);
    color: #fff;
    font-weight: 800;
    box-shadow: 0 0 0 2px #eee8aa;
  }
  .pic img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .face.on .pic {
    box-shadow:
      0 0 0 3px #070606,
      0 0 0 6px #ff0092,
      0 0 24px rgb(255 0 146 / 0.6);
  }
  .face:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 6px;
  }
  .face .p {
    position: absolute;
    inset-inline: -1rem;
    top: calc(100% - 0.45rem);
    width: fit-content;
    margin-inline: auto;
    padding: 0 0.35rem;
    border-radius: 9999px;
    border: 1px solid rgb(238 232 170 / 0.35);
    background: #0e0d0c;
    color: #ede5d8;
    font-size: 0.68rem;
    font-weight: 700;
    line-height: 1.35;
    white-space: nowrap;
  }
  .key {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.25rem 1rem;
    font-size: 0.78rem;
    color: #b8ae9d;
  }
  .card {
    align-self: start;
    min-width: 0;
    padding: 1.1rem 1.2rem;
    border-radius: 1.25rem;
    border: 1px solid rgb(255 0 146 / 0.35);
    background: #0e0d0c;
    text-align: start;
  }
  .card header {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .card header .pic {
    flex-shrink: 0;
    width: 3.25rem;
    height: 3.25rem;
    font-size: 1.25rem;
  }
  .card header div {
    min-width: 0;
    flex: 1;
  }
  .card h3 {
    width: fit-content;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 1.15rem;
    font-weight: 800;
    color: #eee8aa;
  }
  .muted {
    font-size: 0.85rem;
    color: #b8ae9d;
  }
  .big {
    font-size: 1.5rem;
    color: #fff;
  }
  .bar {
    display: flex;
    height: 10px;
    margin-top: 0.9rem;
    overflow: hidden;
    border-radius: 9999px;
    background: #2a2621;
  }
  .parts {
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem 0.9rem;
    margin-top: 0.4rem;
    font-size: 0.8rem;
    color: #cfc6b6;
  }
  .parts i {
    display: inline-block;
    width: 0.55rem;
    height: 0.55rem;
    margin-inline-end: 0.3rem;
    border-radius: 9999px;
  }
  .lists {
    max-height: 22rem;
    padding-inline-end: 0.4rem;
    margin-top: 0.75rem;
    overflow-y: auto;
  }
  .lists h4 {
    font-family: inherit;
    margin-top: 0.5rem;
    font-size: 0.85rem;
    font-weight: 700;
  }
  .lists li {
    display: flex;
    align-items: flex-start;
    gap: 0.6rem;
    padding: 0.5rem 0.25rem;
    border-top: 1px solid rgb(255 255 255 / 0.07);
    font-size: 0.9rem;
  }
  .lists li:hover {
    background: rgb(255 255 255 / 0.05);
  }
  .what {
    display: grid;
    justify-items: start;
    min-width: 0;
    flex: 1;
    overflow-wrap: anywhere;
  }
  .what a:hover {
    text-decoration: underline;
  }
  .what small {
    color: #b8ae9d;
    font-size: 0.75rem;
  }
  .amt {
    flex-shrink: 0;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .card footer {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.9rem;
  }
  .card footer > * {
    padding: 0.4rem 0.9rem;
    border-radius: 9999px;
    border: 1px solid rgb(238 232 170 / 0.4);
    color: #eee8aa;
    font-family: inherit;
    font-size: 0.8rem;
    font-weight: 700;
  }
  .card footer > *:hover {
    background: rgb(238 232 170 / 0.12);
  }
  @media (min-width: 1024px) {
    .cm {
      grid-template-columns: 22rem minmax(0, 1fr);
      grid-template-rows: auto auto 1fr;
    }
    .card {
      grid-column: 1;
      grid-row: 1 / span 3;
    }
    .filter,
    .map,
    .key {
      grid-column: 2;
    }
  }
</style>
