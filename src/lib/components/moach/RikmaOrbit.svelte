<!--
  The rikma's home in the personal theme (moach redesign step 4): the badge in
  the middle and the members on a ring around it. The doors are circles, each
  with what matters behind it: around the ring on a wide screen, in a scrolling
  honeycomb under it on a narrower one. On a phone a tap anywhere on a circle
  opens its door.

  Under each face: ● missions and ◆ resources that member gives. A tap opens
  a small card with the same in words.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { locale, t } from '$lib/translations';
  import { messagePreview } from '$lib/acts/agentTasks';
  import { nameOf } from '$lib/translation/memberName';
  import { sendToSer } from '$lib/send/sendToSer.js';
  import { executeAction } from '$lib/client/actionClient';
  import { goto } from '$app/navigation';
  import { useFormatMoney } from '$lib/money/context.svelte';
  import { getMoachStore } from '$lib/stores/moachStore.svelte.js';
  import { memberShares } from '$lib/revenue/memberShares';
  import { memberKey } from '$lib/revenue/coverSplit';
  import { coverLine } from '$lib/revenue/coverView';
  import { memberGives, monthIncome, ringLayout, waitingCandidates } from '$lib/moach/orbit';
  import AuthorityBadge from '$lib/components/ui/AuthorityBadge.svelte';
  import MeOrb from '$lib/components/me/MeOrb.svelte';
  import PluginGem from '$lib/components/plugins/PluginGem.svelte';
  import { addedTools, doorOfTool, navOf, doorTarget, type DoorId } from '$lib/moach/nav';
  import { readLastDoors } from '$lib/moach/lastDoors';
  import { builtinPlugin, pluginOfTool } from '$lib/plugins/builtin';
  import { customTool } from '$lib/plugins/toolset';
  import { unreadToolset } from '$lib/plugins/toolset';
  import type { Toolset } from '$lib/plugins/types';

  type Member = { id: string | number; attributes: Record<string, any> };
  type Forum = {
    id: string;
    title: string;
    channel?: string | null;
    lastMessage: { message: string; username: string } | null;
  };
  /** The part of the page's streamed pulse (main/+page.server.ts) shown here. */
  type Pulse = {
    waiting: { sentence: string; link: string; deadline?: string | null; silenceApproves?: boolean }[];
    totalWaiting: number;
  };

  let {
    projectId,
    projectName = '',
    logoSrc = '',
    members = [],
    uid = '',
    activeUserIds = new Set<string>(),
    viewing = new Set<string>(),
    toolBadges = {},
    pulse = null,
    imageUrl,
    toolset = unreadToolset(),
    onOpenTools
  }: {
    projectId: string;
    projectName?: string;
    logoSrc?: string;
    members?: Member[];
    uid?: string;
    activeUserIds?: Set<string>;
    viewing?: Set<string>;
    toolBadges?: Record<string, number>;
    pulse?: Promise<Pulse | null> | null;
    imageUrl: (url: string | undefined) => string;
    /** What this rikma has, so a circle opens only tools it kept. */
    toolset?: Toolset;
    onOpenTools: () => void;
  } = $props();

  // ── where each circle leads: the tool last visited behind its door ───────
  let nav = $derived(navOf(toolset));
  let lastTools = $state<Record<string, string>>({});
  $effect(() => {
    lastTools = readLastDoors(String(projectId));
  });
  const doorOf = (id: DoorId) => nav.doors.find((d) => d.id === id);
  /** The circle's link: the remembered tool, else the door's first. */
  const doorHref = (id: DoorId, fallback: string) => {
    const door = doorOf(id);
    return `/moach/${projectId}/${(door && doorTarget(door, lastTools)) || fallback}`;
  };
  /** The tool the member last visited behind this door, if it still stands there. */
  const visited = (id: DoorId) => {
    const tool = lastTools[id];
    return tool && doorOf(id)?.tools.includes(tool) ? tool : null;
  };
  /** The doors drawn here as circles. */
  const CIRCLES: readonly (DoorId | undefined)[] = ['agree', 'doing', 'value', 'people'];
  let added = $derived(addedTools(toolset).map((tool) => ({ tool, door: doorOfTool(tool, nav.doors)?.id })));
  /**
   * A door's quick links: first what the rikma chose to add behind it. Without the
   * one already shown as last visited, and only tools it kept.
   */
  const quick = (id: DoorId, tools: string[]) =>
    [...added.filter((a) => a.door === id).map((a) => a.tool), ...tools]
      .filter((tool) => tool !== visited(id) && (doorOf(id)?.tools.includes(tool) ?? true))
      .slice(0, 3);
  const toolName = (tool: string) => customTool(toolset, tool)?.name ?? $t(`moach.layout.${tool}`);

  /**
   * Shortcuts to what the rikma added. A tool whose circle is here is already a link
   * inside it, except on a phone, where a circle has no links: only there is it repeated.
   */
  const SHORTCUTS = 4;
  let loose = $derived(added.filter((a) => !CIRCLES.includes(a.door)));
  let placed = $derived(added.filter((a) => CIRCLES.includes(a.door)));
  const listingOf = (tool: string) => builtinPlugin(pluginOfTool(tool) ?? '')?.store;

  const NO_FACE = 'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png';
  /** Tailwind's `lg`: from here the circles stand around the ring, with more in each. */
  const WIDE = 1024;

  const money = useFormatMoney();
  const store: any = getMoachStore();
  let innerWidth = $state(0);
  let side = $state(370);
  let wide = $derived(innerWidth >= WIDE);
  let openingsShown = $derived(wide ? 2 : 1);

  // ── the rikma's work and value, through the same cache the tools use ──────
  $effect(() => {
    const pid = projectId;
    untrack(() => {
      for (const [section, qid] of [
        ['missions', 'getProjectMissions'],
        ['financials', 'getProjectFinancials']
      ]) {
        if (store.isDataFresh(pid, section)) continue;
        sendToSer({ pid }, qid, null, null, false, fetch)
          .then((res: any) => {
            const attrs = res?.data?.project?.data?.attributes;
            if (attrs) store.updateProjectData(pid, section, attrs);
          })
          .catch((e: unknown) => console.error(`[RikmaOrbit] ${section} failed`, e));
      }
    });
  });
  let missions = $derived(store.state.projects[projectId]?.missions ?? null);
  let financials = $derived(store.state.projects[projectId]?.financials ?? null);

  let gives = $derived(missions && financials ? memberGives(missions, financials) : null);
  let running = $derived(missions?.mesimabetahaliches?.data?.length ?? null);
  let openings = $derived<{ key: string; name: string }[]>([
    ...(missions?.open_missions?.data ?? []).map((m: any) => ({ key: `m${m.id}`, name: m.attributes?.name ?? '' })),
    ...(missions?.open_mashaabims?.data ?? []).map((r: any) => ({ key: `r${r.id}`, name: r.attributes?.name ?? '' }))
  ]);
  let candidates = $derived(waitingCandidates(missions));
  let income = $derived(financials ? monthIncome(financials.sales) : null);
  /** What earlier splits covered (`getSplitCover`); null until read, and where money goes by the shares alone. */
  let covered = $state.raw<Record<string, number> | null>(null);
  $effect(() => {
    const pid = String(projectId);
    covered = null;
    executeAction('getSplitCover', { projectId: pid }, { showErrorToast: false, skipUpdateStrategy: true }).then((res: any) => {
      if (pid === String(projectId) && res?.success) covered = res.data?.covered ?? null;
    });
  });
  let mine = $derived.by(() => {
    if (!financials) return null;
    const { net, rows } = memberShares({
      users: members as any,
      fmiData: financials.finnished_missions?.data ?? [],
      rikmashes: financials.rikmashes?.data ?? [],
      stipendPayments: financials.stipend_payments?.data ?? []
    });
    return net > 0 ? (rows.find((r) => String(r.uid) === String(uid)) ?? null) : null;
  });
  let myShare = $derived(mine ? Math.round(mine.p * 10) / 10 : null);
  let myMissing = $derived(mine && covered ? coverLine(mine.total, covered[memberKey(uid)]).missing : 0);
  /** Whoever has a timer running, for the "doing" circle. */
  let workingNow = $derived(members.filter((m) => activeUserIds.has(String(m.id))));

  // ── conversations ────────────────────────────────────────────────────────
  let forums = $state<Forum[] | null>(null);
  let forumsFailed = $state(false);
  let opening = $state(false);
  $effect(() => {
    const pid = String(projectId);
    forums = null;
    forumsFailed = false;
    executeAction('getUserForums', { projectId: pid }, { skipUpdateStrategy: true })
      .catch(() => null)
      .then((res: any) => {
        if (pid !== String(projectId)) return;
        if (res?.success) forums = res.data?.forums ?? [];
        else forumsFailed = true;
      });
  });
  let recent = $derived((forums ?? []).filter((f) => f.lastMessage).slice(0, 3));
  async function openGeneral() {
    const known = forums?.find((f) => f.channel === 'rikma');
    if (known) return goto(`/forum/${known.id}`);
    opening = true;
    const res: any = await executeAction('ensureProjectForum', { projectId: String(projectId) }).catch(() => null);
    opening = false;
    if (res?.success && res.data?.forumId) goto(`/forum/${res.data.forumId}`);
    else forumsFailed = true;
  }

  // ── the ring ─────────────────────────────────────────────────────────────
  let ring = $derived(ringLayout(members.length));
  let onRing = $derived.by(() => {
    if (!ring.overflow) return members;
    // Not everyone fits: whoever is here now comes first.
    const rank = (m: Member) => (activeUserIds.has(String(m.id)) ? 0 : viewing.has(String(m.id)) ? 1 : 2);
    return [...members].sort((a, b) => rank(a) - rank(b)).slice(0, ring.shown);
  });
  let selected = $state<string | null>(null);
  let selectedAt = $derived(onRing.findIndex((m) => String(m.id) === selected));
  let ringEl = $state<HTMLElement | null>(null);

  function closeCard(e: MouseEvent) {
    const el = e.target as Element | null;
    if (selected && !el?.closest?.('[data-ring-face], [data-ring-card]')) selected = null;
  }
  function onKey(e: KeyboardEvent) {
    if (!selected || e.key !== 'Escape') return;
    const id = selected;
    selected = null;
    ringEl?.querySelector<HTMLElement>(`[data-ring-face="${id}"]`)?.focus();
  }

  function when(iso: string) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat($locale || undefined, { weekday: 'short', day: 'numeric', month: 'short' }).format(d);
  }
  const missionsText = (n: number) =>
    n === 1 ? $t('moach.orbit.missionOne') : $t('moach.orbit.missions', { count: n });
  const resourcesText = (n: number) =>
    n === 1 ? $t('moach.orbit.resourceOne') : $t('moach.orbit.resources', { count: n });
</script>

<svelte:window bind:innerWidth onclick={closeCard} onkeydown={onKey} />

{#snippet toolLink(tool: string)}
  <a class="orb-link" href="/moach/{projectId}/{tool}"
    ><bdi>{toolName(tool)}</bdi>{(toolBadges[tool] ?? 0) > 0 ? ` (${toolBadges[tool]})` : ''}</a
  >
{/snippet}

{#snippet shortcut(tool: string, phoneOnly: boolean)}
  <a class={['pill plugin', phoneOnly && 'phone']} href="/moach/{projectId}/{tool}">
    <PluginGem hue={listingOf(tool)?.shelf} glyph={listingOf(tool)?.glyph ?? 'puzzle'} size={22} />
    <bdi>{toolName(tool)}</bdi>
  </a>
{/snippet}

<!-- The tab last visited behind a door, so the circle is recognised at a glance; phone included. -->
{#snippet lastVisited(id: DoorId)}
  {@const tool = visited(id)}
  {#if tool}
    <div class="last-row">
      <a class="orb-chip link last" href="/moach/{projectId}/{tool}" title={$t('moach.orbit.lastVisited')}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
          ><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2" /></svg
        >
        <bdi>{toolName(tool)}</bdi>
      </a>
    </div>
  {/if}
{/snippet}

<div class="stage">
  <svg class="spokes hidden lg:block ltr:-scale-x-100" viewBox="0 0 1280 540" aria-hidden="true">
    <path d="M640 180 L1130 150 M640 180 L970 385 M640 180 L140 140 M640 180 L330 300 M640 180 L125 400" />
  </svg>

  <!-- The badge and the members around it -->
  <div class="cluster" bind:clientWidth={side} bind:this={ringEl} data-moach-tour="members">
    <span class="track" aria-hidden="true"></span>
    <div class="badge" data-moach-tour="badge">
      <AuthorityBadge {logoSrc} {projectName} memberCount={members.length} size={Math.round(side * 0.54)} />
    </div>

    {#each onRing as member, i (member.id)}
      {@const id = String(member.id)}
      {@const p = ring.points[i]}
      {@const working = activeUserIds.has(id)}
      {@const here = viewing.has(id)}
      {@const g = gives?.[id]}
      <button
        type="button"
        class="face"
        class:working
        class:selected={selected === id}
        style="left:{p.x}%;top:{p.y}%;width:{ring.size}%"
        data-ring-face={id}
        aria-expanded={selected === id}
        aria-label={[
          $nameOf(member.attributes),
          working ? $t('moach.layout.activeNow') : '',
          here ? $t('moach.presence.viewing') : '',
          g?.missions ? missionsText(g.missions) : '',
          g?.resources ? resourcesText(g.resources) : ''
        ]
          .filter(Boolean)
          .join(' · ')}
        title={$nameOf(member.attributes)}
        onclick={() => (selected = selected === id ? null : id)}
      >
        <img src={imageUrl(member.attributes.profilePic?.data?.attributes?.url) || NO_FACE} alt="" />
        {#if working}<span class="mark timer" aria-hidden="true"></span>{/if}
        {#if here}<span class="mark here" aria-hidden="true"></span>{/if}
        {#if g && (g.missions || g.resources)}
          <span class="hint" dir="ltr" aria-hidden="true">
            {#if g.missions}<i class="m">●{g.missions}</i>{/if}
            {#if g.resources}<i class="r">◆{g.resources}</i>{/if}
          </span>
        {/if}
      </button>
    {/each}
    {#if ring.overflow}
      {@const p = ring.points[ring.points.length - 1]}
      <a
        class="face more"
        style="left:{p.x}%;top:{p.y}%;width:{ring.size}%"
        href="/project/{projectId}"
        title={$t('moach.orbit.allMembers')}
        aria-label={$t('moach.orbit.allMembers')}><span dir="ltr">+{ring.overflow}</span></a
      >
    {/if}

    {#if selectedAt >= 0}
      {@const member = onRing[selectedAt]}
      {@const id = String(member.id)}
      {@const p = ring.points[selectedAt]}
      {@const g = gives?.[id]}
      <div
        class="card"
        class:above={p.y > 55}
        style="left:{Math.min(70, Math.max(30, p.x))}%;top:{p.y}%"
        data-ring-card
        role="group"
        aria-label={$nameOf(member.attributes)}
      >
        <p class="name" dir="auto">{$nameOf(member.attributes)}</p>
        {#if activeUserIds.has(id)}<p class="m">{$t('moach.layout.activeNow')}</p>{/if}
        {#if viewing.has(id)}<p class="muted">{$t('moach.presence.viewing')}</p>{/if}
        {#if !gives}
          <p class="muted">{$t('common.loading')}</p>
        {:else if g?.missions || g?.resources}
          {#if g.missions}<p class="m">● {missionsText(g.missions)}</p>{/if}
          {#if g.resources}<p class="r">◆ {resourcesText(g.resources)}</p>{/if}
        {:else}
          <p class="muted">{$t('moach.orbit.givesNothingYet')}</p>
        {/if}
        {#if g?.missions || g?.resources}
          <a href="/moach/{projectId}/split?member={id}">{$t('moach.give.seeAll')}</a>
        {/if}
        <a href="/user/{id}">{$t('moach.orbit.profile')}</a>
      </div>
    {/if}
  </div>

  <!-- The doors, as circles. `dark`: this page is dark in both modes. -->
  <div class="hive dark" data-moach-tour="nav">
    <div class="below">
      <a class="create" href="/moach/{projectId}/create" data-moach-tour="create">+ {$t('moach.layout.create')}</a>
      <a class="pill extra" href="/moach/{projectId}/docs">{$t('moach.layout.docs')}</a>
      <a class="pill extra" href="/moach/{projectId}/context">{$t('moach.layout.context')}</a>
      <button
        type="button"
        class="pill"
        onclick={onOpenTools}
        title="{$t('moach.nav.allTools')} (Ctrl K)"
        data-moach-tour="allTools">{$t('moach.nav.allTools')}</button
      >
      {#each placed.slice(0, SHORTCUTS) as { tool } (tool)}{@render shortcut(tool, true)}{/each}
      {#each loose.slice(0, SHORTCUTS) as { tool } (tool)}{@render shortcut(tool, false)}{/each}
      {#if loose.length > SHORTCUTS}
        <button type="button" class="pill" onclick={onOpenTools}
          ><bdi dir="ltr">+{loose.length - SHORTCUTS}</bdi> {$t('moach.nav.door.plugins')}</button
        >
      {/if}
    </div>

    <div class="slot agree" data-moach-tour="door-agree">
      {#await pulse}
        <MeOrb title={$t('moach.nav.door.agree')} accent="#ff0092" href={doorHref('agree', 'votes')}>
          {@render lastVisited('agree')}
          <p class="orb-empty">{$t('moach.pulse.loading')}</p>
          {#snippet actions()}{#each quick('agree', ['votes', 'wishes']) as tool (tool)}{@render toolLink(tool)}{/each}{/snippet}
        </MeOrb>
      {:then state}
        {@const first = state?.waiting[0]}
        <MeOrb
          title={$t('moach.nav.door.agree')}
          accent="#ff0092"
          href={doorHref('agree', 'votes')}
          count={state?.totalWaiting || null}
        >
          {@render lastVisited('agree')}
          {#if !state}
            <p class="orb-empty">{$t('moach.pulse.failed')}</p>
          {:else if !first}
            <p class="orb-empty">{$t('moach.pulse.nothingWaiting')}</p>
          {:else}
            <p class="first" dir="auto">{first.sentence}</p>
            {#if first.deadline && first.silenceApproves}
              <p class="orb-empty">{$t('moach.pulse.silenceApproves', { when: when(first.deadline) })}</p>
            {/if}
            <a class="orb-chip hot link" href={first.link}>{$t('moach.pulse.answer')}</a>
          {/if}
          {#snippet actions()}{#each quick('agree', ['votes', 'wishes']) as tool (tool)}{@render toolLink(tool)}{/each}{/snippet}
        </MeOrb>
      {/await}
    </div>

    <div class="slot chats" data-moach-tour="door-chats">
      <MeOrb title={$t('moach.nav.door.chats')} accent="#4aa8ff" featured href="/forum?project={projectId}">
        {#if forumsFailed}
          <p class="orb-empty">{$t('common.rikmaChats.failed')}</p>
        {:else if !forums}
          <p class="orb-empty">{$t('common.loading')}</p>
        {:else if !recent.length}
          <p class="orb-empty">{$t('common.rikmaChats.empty')}</p>
        {:else}
          <ul class="threads">
            {#each recent as f (f.id)}
              <li>
                <a href="/forum/{f.id}">
                  <b dir="auto">{f.channel === 'rikma' ? $t('moach.orbit.general') : f.title}</b>
                  <span dir="auto">{$nameOf(f.lastMessage)}: {messagePreview(f.lastMessage?.message)}</span>
                </a>
              </li>
            {/each}
          </ul>
        {/if}
        {#snippet actions()}
          <button type="button" class="orb-link" disabled={opening} onclick={openGeneral}
            >{$t('moach.orbit.general')}</button
          >
        {/snippet}
      </MeOrb>
    </div>

    <div class="slot doing" data-moach-tour="door-doing">
      <MeOrb title={$t('moach.nav.door.doing')} accent="#12b886" href={doorHref('doing', 'progress')}>
        {@render lastVisited('doing')}
        {#if running != null}
          <p class="orb-stat">{running}</p>
          <p class="orb-stat-label">{$t('moach.orbit.inProgress')}</p>
        {/if}
        {#if workingNow.length}
          <span class="orb-chip clip" dir="auto"
            >⏱ {$nameOf(workingNow[0].attributes)}{workingNow.length > 1 ? ` +${workingNow.length - 1}` : ''}</span
          >
        {/if}
        {#snippet actions()}{#each quick('doing', ['acts', 'timers']) as tool (tool)}{@render toolLink(tool)}{/each}{/snippet}
      </MeOrb>
    </div>

    <div class="slot value" data-moach-tour="door-value">
      <MeOrb title={$t('moach.nav.door.value')} accent="#d4af37" href={doorHref('value', 'sales')}>
        {@render lastVisited('value')}
        {#if income != null}
          <p class="orb-stat amount">{money(income, null, { fraction: 'whole' })}</p>
          <p class="orb-stat-label">{$t('moach.orbit.monthIncome')}</p>
        {/if}
        {#if myShare != null}
          <span class="orb-chip">{$t('moach.orbit.myShare', { percent: myShare })}</span>
        {/if}
        {#if myMissing >= 1}
          <span class="orb-chip">{$t('moach.orbit.notCovered', { amount: money(myMissing, null, { fraction: 'whole' }) })}</span>
        {/if}
        {#snippet actions()}{#each quick('value', ['sales', 'split']) as tool (tool)}{@render toolLink(tool)}{/each}{/snippet}
      </MeOrb>
    </div>

    <div class="slot people" data-moach-tour="door-people">
      <MeOrb title={$t('moach.nav.door.people')} accent="#c8155f" href={doorHref('people', 'open')}>
        {@render lastVisited('people')}
        {#if missions}
          {#if candidates}
            <a class="orb-chip hot link" href="/moach/{projectId}/open"
              >{candidates === 1
                ? $t('moach.orbit.candidateOne')
                : $t('moach.orbit.candidates', { count: candidates })}</a
            >
          {/if}
          {#if openings.length}
            <p class="orb-stat-label">{$t('moach.orbit.lookingFor')}</p>
            {#each openings.slice(0, openingsShown) as o (o.key)}
              <span class="orb-chip clip" dir="auto">{o.name}</span>
            {/each}
            {#if openings.length > openingsShown}
              <span class="orb-chip muted" dir="ltr">+{openings.length - openingsShown}</span>
            {/if}
          {:else if !candidates}
            <p class="orb-empty">{$t('moach.orbit.lookingForNone')}</p>
          {/if}
        {/if}
        {#snippet actions()}{#each quick('people', ['resources', 'prospects']) as tool (tool)}{@render toolLink(tool)}{/each}{/snippet}
      </MeOrb>
    </div>
  </div>
</div>

<style>
  .stage {
    position: relative;
    width: 100%;
    color: #ede5d8;
  }
  .spokes {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: none;
    stroke: rgb(238 232 170 / 0.14);
    stroke-width: 1;
    pointer-events: none;
  }

  /* ── the badge and the ring ── */
  .cluster {
    position: relative;
    width: min(370px, 100%);
    aspect-ratio: 1;
    margin-inline: auto;
    container-type: inline-size;
    z-index: 2;
  }
  .track {
    position: absolute;
    inset: 10%;
    border-radius: 50%;
    border: 1.5px dashed rgb(238 232 170 / 0.28);
  }
  .badge {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
  }
  .face {
    position: absolute;
    z-index: 11;
    aspect-ratio: 1;
    padding: 0;
    transform: translate(-50%, -50%);
    border: 0;
    border-radius: 50%;
    background: #201d19;
    box-shadow:
      0 0 0 2px #eee8aa,
      0 4px 12px rgb(0 0 0 / 0.6);
    cursor: pointer;
    transition: transform 0.2s;
  }
  .face:hover,
  .face.selected {
    transform: translate(-50%, -50%) scale(1.1);
    z-index: 12;
  }
  .face.working {
    box-shadow:
      0 0 0 4px #4ade80,
      0 0 22px rgb(74 222 128 / 0.5);
  }
  .face:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 4px;
  }
  .face img {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    object-fit: cover;
  }
  .face.more {
    display: grid;
    place-items: center;
    color: #eee8aa;
    font-size: 13px;
    font-weight: 700;
    border: 1px dashed rgb(238 232 170 / 0.6);
  }
  .mark {
    position: absolute;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 2px solid #0f172a;
  }
  .mark.timer {
    top: -3px;
    inset-inline-start: -3px;
    background: #22c55e;
  }
  /* Viewing now — deliberately not green: green is a running timer. */
  .mark.here {
    top: -3px;
    inset-inline-end: -3px;
    background: #38bdf8;
  }
  .hint {
    position: absolute;
    top: calc(100% - 5px);
    left: 50%;
    transform: translateX(-50%);
    display: inline-flex;
    gap: 3px;
    padding: 0 5px;
    border-radius: 999px;
    border: 1px solid rgb(238 232 170 / 0.25);
    background: #0e0d0c;
    font-size: 11px;
    font-weight: 700;
    line-height: 15px;
    white-space: nowrap;
  }
  .hint i {
    font-style: normal;
  }
  .m {
    color: #4ff0c0;
  }
  .r {
    color: #eee8aa;
  }
  .card {
    position: absolute;
    z-index: 20;
    width: max-content;
    min-width: 150px;
    max-width: 220px;
    margin-top: 11cqi;
    padding: 10px 14px;
    transform: translateX(-50%);
    border-radius: 14px;
    border: 1px solid rgb(238 232 170 / 0.35);
    background: #171512;
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.65);
    font-size: 13px;
    line-height: 1.5;
    text-align: start;
  }
  .card.above {
    margin-top: -9cqi;
    transform: translate(-50%, -100%);
  }
  .card p {
    margin: 0;
  }
  .card .name {
    font-size: 15px;
    font-weight: 800;
    color: #fff;
  }
  .card .muted {
    color: #b7ae9f;
  }
  .card a {
    display: inline-block;
    margin-top: 6px;
    padding-block: 4px;
    font-weight: 700;
    color: #eee8aa;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  /* ── the circles ──
     Placed on a 1280×540 stage, in percent. The badge stays at the top of the
     middle so that a short laptop screen still opens on it; two circles on the
     start side, three on the end side, none touching. */
  @media (min-width: 1024px) {
    .stage {
      aspect-ratio: 1280 / 540;
    }
    .cluster {
      position: absolute;
      width: 27.4%;
      top: 0.9%;
      inset-inline-start: 36.3%;
      margin: 0;
    }
    .slot {
      position: absolute;
      z-index: 1;
    }
    .doing {
      width: 16.3%;
      top: 54.8%;
      inset-inline-end: 1.6%;
    }
    .chats {
      width: 22.7%;
      top: 0.9%;
      inset-inline-start: 0.4%;
    }
    .people {
      width: 18.4%;
      top: 49.4%;
      inset-inline-start: 15%;
    }
    .agree {
      width: 21.1%;
      top: 0.9%;
      inset-inline-end: 0.4%;
    }
    .value {
      width: 16.4%;
      top: 36.1%;
      inset-inline-end: 17.6%;
    }
    .below {
      position: absolute;
      z-index: 1;
      top: 72%;
      inset-inline: 34%;
    }
  }

  .first {
    margin: 0;
    font-size: 0.95em;
    font-weight: 700;
    line-height: 1.3;
    text-align: center;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    overflow: hidden;
  }
  .slot .amount {
    font-size: 1.5em;
  }
  /* The last-visited tab: its own row, on top of what the circle holds. */
  .last-row {
    display: flex;
    justify-content: center;
    width: 100%;
  }
  .last svg {
    flex: none;
    width: 0.95em;
    height: 0.95em;
  }
  .last bdi {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .slot .clip {
    display: block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .threads {
    width: 100%;
    margin: 0;
    padding: 0;
    list-style: none;
    text-align: center; /* lines mix scripts: each would pick its own side */
  }
  .threads a {
    display: block;
    padding: 2px 6px;
    border-radius: 10px;
    font-size: 0.82em;
    line-height: 1.35;
  }
  .threads a:hover {
    background: rgb(255 255 255 / 0.08);
  }
  .threads b,
  .threads span {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .threads span {
    color: #b7ae9f;
  }
  .slot button {
    font-family: inherit;
  }
  .below {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  .create {
    padding: 8px 20px;
    border-radius: 999px;
    background: #eee8aa;
    color: #171512;
    font-weight: 800;
    box-shadow: 0 0 24px rgb(238 232 170 / 0.3);
  }
  .create:hover {
    background: #c8155f;
    color: #eee8aa;
  }
  .pill {
    padding: 6px 14px;
    border-radius: 999px;
    border: 1px solid rgb(238 232 170 / 0.4);
    background: rgb(14 13 12 / 0.7);
    font-family: inherit;
    color: #eee8aa;
    font-size: 13px;
    font-weight: 700;
  }
  .plugin {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding-block: 4px;
    padding-inline-start: 6px;
  }
  .pill:hover {
    background: rgb(238 232 170 / 0.15);
  }
  /* A circle narrows towards its links: a third one goes to a second line. */
  .slot :global(.orb-actions) {
    flex-wrap: wrap;
    max-width: 70%;
    row-gap: 0.2em;
  }
  @media (min-width: 640px) {
    .plugin.phone {
      display: none;
    }
  }
  /* Narrower: a honeycomb under the ring. Two circles, one between them, two. */
  @media (max-width: 1023.98px) {
    .hive {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      column-gap: 10px;
      width: 100%;
      margin: 14px auto 8px;
    }
    .below {
      grid-column: 1 / -1;
      margin-bottom: 16px;
    }
    .slot {
      grid-column: span 2;
    }
    .doing {
      grid-column: 2 / span 2;
    }
    /* The rows sink into each other, as far as the circles do not touch. */
    .doing,
    .value,
    .people {
      margin-top: -8%;
    }
    .threads li:nth-child(n + 3) {
      display: none;
    }
  }
  /* A tablet has room for three and two. */
  @media (min-width: 640px) and (max-width: 1023.98px) {
    .hive {
      grid-template-columns: repeat(6, minmax(0, 1fr));
      max-width: 760px;
    }
    .doing {
      grid-column: auto / span 2;
      margin-top: 0;
    }
    .value {
      grid-column: 2 / span 2;
    }
  }
  /* On a phone the circle is small: one thing in each, and all of it is the link. */
  @media (max-width: 639.98px) {
    .extra,
    .slot :global(.orb-actions),
    .people .muted,
    .threads li:nth-child(n + 2) {
      display: none;
    }
    .slot :global(.orb-title) {
      font-size: 15px;
    }
    .slot :global(a.orb-title::after) {
      content: '';
      position: absolute;
      inset: 0;
    }
    .slot :global(.orb-body a) {
      position: relative;
      z-index: 1;
    }
    .slot .first {
      -webkit-line-clamp: 2;
      line-clamp: 2;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .face {
      transition: none;
    }
  }
</style>
