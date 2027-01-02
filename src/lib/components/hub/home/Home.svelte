<!--
  The home (docs/inprogress/PLAN_TWO_SIDES.md, stage 4): what waits for me, what I am doing, what
  I buy and sell, my rikmas and what was found for me. A few rows of each, and the way to the page
  that has the whole of it.

  Four rules hold it together. The order never changes. A thing is listed once, and what waits for
  me only in the first section. A section with nothing in it is not there. A row does nothing that
  its own page does not do.
-->
<script lang="ts">
  import { t } from '$lib/translations';
  import NavIcon from '$lib/components/nav/NavIcon.svelte';
  import RikmaFace from '$lib/components/nav/RikmaFace.svelte';
  import Stone from '$lib/components/nav/Stone.svelte';
  import CustomPurchaseCta from '$lib/components/hub/CustomPurchaseCta.svelte';
  import DemandMapTeaser from '$lib/components/hub/DemandMapTeaser.svelte';
  import FirstSteps from '$lib/components/hub/FirstSteps.svelte';
  import HubBriefSentence from '$lib/components/hub/HubBriefSentence.svelte';
  import HubHeader from '$lib/components/hub/HubHeader.svelte';
  import HubNotices from '$lib/components/hub/HubNotices.svelte';
  import HubSkeleton from '$lib/components/hub/HubSkeleton.svelte';
  import KpiBar from '$lib/components/hub/KpiBar.svelte';
  import { pickTrade, type HubTradeItem } from '$lib/digest/hubSummary';
  import type { SuggestionItem } from '$lib/digest/suggestions';
  import { WHATS_NEW_KINDS } from '$lib/digest/whatsNew';
  import type { PageData } from '../../../../routes/(reg)/hub/$types';
  import { arrived } from './arrived.svelte';
  import HomeDoing from './HomeDoing.svelte';
  import HomeRow from './HomeRow.svelte';
  import HomeSection from './HomeSection.svelte';

  let { streamed }: { streamed: PageData['streamed'] } = $props();

  const counted = arrived(() => streamed.summary);
  const brief = arrived(() => streamed.brief);
  const wishes = arrived(() => streamed.wishes);
  const shift = arrived(() => streamed.shift);
  const demand = arrived(() => streamed.demand);

  const summary = $derived(counted.value);
  const today = $derived(brief.value?.payload.sections);

  /** In the heart these wait too, and here each has a section of its own. */
  const ELSEWHERE = ['sale', 'buy', 'meData', 'huca'];

  const isNew = $derived(
    !!summary && summary.topFive.length === 0 && Object.values(summary.kpi).every((n) => n === 0)
  );

  // An enquiry nobody answered comes before the deals that already move.
  const leads = $derived(today?.leads?.projects.slice(0, 2) ?? []);
  const trade = $derived(pickTrade([...(summary?.trade ?? []), ...(wishes.value ?? [])], 2));
  const tradeAll = $derived(
    trade.some((d) => d.kind === 'buy')
      ? { href: '/deals?view=bought', name: $t('hub.home.all.bought') }
      : leads.length || trade.some((d) => d.kind === 'sale')
        ? { href: '/deals?view=sold', name: $t('hub.home.all.sold') }
        : { href: '/concierge', name: $t('hub.home.all.wishes') }
  );
  const tradeHref = (d: HubTradeItem) => (d.kind === 'wish' ? `/concierge/${d.id}` : `/deals/${d.id}`);

  const news = $derived(
    WHATS_NEW_KINDS.filter((k) => today?.whatsNew.byKind[k]).map((k) => ({ k, n: today!.whatsNew.byKind[k] }))
  );

  const found = $derived(today?.suggestions.top.slice(0, 2) ?? []);
  const why = (x: SuggestionItem) => (x.why ? $t(`hub.home.why.${x.why.by}`, { count: x.why.count }) : '');

  /** Parts of the brief that could not be read: said, not shown as nothing. */
  const unread = $derived((brief.value?.failed ?? []).some((part) => part !== 'hub'));
</script>

{#snippet quick()}
  <ul class="rows">
    {#each summary?.topFive.slice(0, 4) ?? [] as f (`${f.type}-${f.id}`)}
      <HomeRow
        href={`/lev?focus=${f.type}&project=${f.projectId}`}
        title={f.title || $t(`common.feedTypes.${f.type}`)}
        sub={f.title ? $t(`common.feedTypes.${f.type}`) : ''}
        rikma={f.projectName}
      />
    {/each}
  </ul>
{/snippet}

{#if counted.error && !summary}
  <p class="p-8 text-center text-red-400 business-day:text-red-700">
    {$t('common.pageLoadError', { message: (counted.error as Error)?.message ?? '' })}
  </p>
{:else if !summary}
  <HubSkeleton />
{:else}
  <HubHeader username={summary.username} profilePic={summary.profilePic} />

  <div class="home">
    <div class="column">
      {#if isNew}
        <FirstSteps username={summary.username} />
      {:else}
        <HubBriefSentence {summary} brief={streamed.brief} plain>
          {#snippet details()}
            <KpiBar {...summary.kpi} />
          {/snippet}
        </HubBriefSentence>
      {/if}

      <!-- The heart's items take their time: until they are here, the votes this page already counted. -->
      <HubNotices
        pending={streamed.notices}
        deals={streamed.deals}
        leaveOut={ELSEWHERE}
        fallback={summary.topFive.length ? quick : undefined}
        limit={4}
      >
        {#snippet frame(rows)}
          <HomeSection
            title={$t('hub.home.waiting')}
            count={summary.kpi.votes}
            all={{ href: '/lev', name: $t('hub.home.all.heart') }}
          >
            {@render rows()}
          </HomeSection>
        {/snippet}
      </HubNotices>

      {#if today}<HomeDoing work={today} shift={shift.value} />{/if}
    </div>

    <div class="column">
      {#if trade.length || leads.length}
        <HomeSection title={$t('hub.home.trade')} all={tradeAll}>
          <ul class="rows">
            {#each leads as lead (lead.projectId)}
              <HomeRow
                href={lead.url}
                title={`${$t('hub.brief.leads')}: ${lead.attention}`}
                rikma={lead.projectName}
                note={lead.unanswered ? `${lead.unanswered} ${$t('hub.brief.leadsUnanswered')}` : ''}
              >
                {#snippet picture()}<Stone side="doing" size={34} />{/snippet}
              </HomeRow>
            {/each}
            {#each trade as d (`${d.kind}-${d.id}`)}
              <HomeRow
                href={tradeHref(d)}
                title={d.name || $t(`hub.home.kind.${d.kind}`)}
                sub={$t(`hub.home.kind.${d.kind}`)}
                rikma={d.rikma}
                state={$t(`hub.home.stage.${d.stage}`)}
              >
                {#snippet picture()}<Stone side={d.kind === 'sale' ? 'doing' : 'buy'} size={34} />{/snippet}
              </HomeRow>
            {/each}
          </ul>
        </HomeSection>
      {/if}

      {#if summary.rikmas.length}
        <HomeSection title={$t('nav.ui.myRikmas')} all={{ href: '/moach', name: $t('hub.home.all.rikmas') }}>
          <div class="rikmas">
            <ul>
              {#each summary.rikmas as r (r.id)}
                <li>
                  <a href="/moach/{r.id}">
                    <RikmaFace name={r.name} pic={r.pic} size={54} />
                    <span dir="auto">{r.name}</span>
                  </a>
                </li>
              {/each}
            </ul>
            {#if news.length}
              <p>
                {$t('hub.home.news')}: {#each news as { k, n }, i (k)}{#if i},&nbsp;{/if}{$t(`hub.brief.kinds.${k}`)}&nbsp;{n}{/each}
              </p>
            {/if}
          </div>
        </HomeSection>
      {/if}

      {#if found.length}
        <HomeSection
          title={$t('hub.home.found')}
          all={{ href: '/lev?focus=meData,huca', name: $t('hub.home.all.found') }}
        >
          <ul class="rows">
            {#each found as x (x.id)}
              <HomeRow
                href={x.url}
                title={x.title}
                sub={$t(`hub.home.kind.${x.kind}`)}
                rikma={x.projectName}
                note={why(x)}
              >
                {#snippet picture()}<span class="face"><NavIcon name={x.kind} size={21} /></span>{/snippet}
              </HomeRow>
            {/each}
          </ul>
          <p class="beside">
            <a href="/hub/opportunities">{$t('hub.opps.title')}</a>
            <a href="/lev?focus=myapp">{$t('nav.page.myRequests')}</a>
          </p>
        </HomeSection>
      {/if}

      {#if unread}<p class="unread">{$t('hub.brief.partial')}</p>{/if}

      {#if !isNew}<CustomPurchaseCta />{/if}
      <!-- What the community seeks and offers right now: for a new member, the way in. -->
      {#if demand.value}<DemandMapTeaser demand={demand.value} />{/if}
    </div>
  </div>
{/if}

<style>
  .home {
    --h-title: var(--body-font);
    --h-ink: #fff;
    --h-mute: rgb(255 255 255 / 0.76);
    --h-accent: #eee8aa;
    --h-line: rgb(255 255 255 / 0.14);
    --h-row: rgb(255 255 255 / 0.07);
    --h-row-on: rgb(255 255 255 / 0.11);
    --h-count: #eee8aa;
    --h-count-ink: #3a2a08;
    --h-fill: linear-gradient(135deg, #b80069, #d81b6e);
    --h-fill-ink: #fff;
    --h-urgent: #fca5a5;
    display: grid;
    grid-template-columns: minmax(0, 1fr); /* A long line is cut, and never pushes the page wider. */
    gap: 1.25rem;
    align-items: start;
  }
  :global(html.personal:is(:lang(he), :lang(en), :lang(es), :lang(fr))) .home {
    --h-title: 'Sababa', 'David', serif;
  }
  :global(html.business) .home {
    --h-ink: #221f28;
    --h-mute: #5d5665;
    --h-accent: #1d4ed8;
    --h-line: #ddd6c6;
    --h-card: #fff;
    --h-row-on: none;
    --h-count: #f5eacb;
    --h-count-ink: #7a5a06;
    --h-fill: #e2ebfe;
    --h-fill-ink: #1d4ed8;
    --h-urgent: #b91c1c;
    --nv-line: var(--h-line);
    --nv-soft: var(--h-fill);
    --nv-hot: var(--h-accent);
  }
  :global(html.business.dark) .home {
    --h-ink: #e8eef7;
    --h-mute: #a3b3c9;
    --h-accent: #93c5fd;
    --h-line: rgb(163 179 201 / 0.24);
    --h-card: #111b2e;
    --h-count: #e3b85c;
    --h-count-ink: #201500;
    --h-fill: #1c2f55;
    --h-fill-ink: #bfdbfe;
    --h-urgent: #fca5a5;
  }

  .column {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
  }
  @media (min-width: 1024px) {
    .home {
      grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
      gap: 2rem;
    }
  }

  .home :global(.rows),
  .rikmas ul {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
    background: none;
  }
  :global(html.business) .home :global(.rows) {
    gap: 0;
  }
  .home :global(.face) {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: var(--face, #33425a);
    color: #fff;
  }

  /* What waits keeps the heart's own row; in Business it lies flat in the card like the rest. */
  .home :global(.nr-sentence) {
    font-size: 16px;
  }
  .home :global(:is(.nr-detail, .nr-terms li, .nr-clock, .nr-expand, .nr-approve)) {
    font-size: 14px;
  }
  :global(html.business) .home :global(.hn) {
    gap: 0;
  }
  :global(html.business) .home :global(.nr) {
    padding: 11px 0;
    border: 0;
    border-radius: 0;
    background: none;
    color: var(--h-ink);
  }
  :global(html.business) .home :global(.hn-list > li + li) {
    border-top: 1px solid var(--h-line);
  }

  .rikmas {
    padding: 12px 8px;
    border-radius: 16px;
    background: var(--h-row);
  }
  .rikmas ul {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .rikmas li {
    background: none;
  }
  .rikmas a {
    display: grid;
    justify-items: center;
    gap: 6px;
    color: var(--h-ink);
    font-size: 15px;
    line-height: 1.25;
    text-align: center;
    text-decoration: none;
  }
  .rikmas a span {
    max-width: 100%;
    overflow: hidden;
    overflow-wrap: anywhere;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
  .rikmas a:hover span {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .rikmas p {
    margin: 12px 6px 0;
    color: var(--h-mute);
    font-size: 15px;
    line-height: 1.4;
  }
  :global(html.business) .rikmas {
    padding-inline: 0;
    background: none;
  }

  .beside {
    display: flex;
    flex-wrap: wrap;
    gap: 0 18px;
    margin: 0;
    padding-inline: 4px;
  }
  .beside a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    color: var(--h-mute);
    font-size: 15px;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  :global(html.business) .beside {
    padding: 0;
    border-top: 1px solid var(--h-line);
  }
  .unread {
    margin: 0;
    padding-inline: 4px;
    color: var(--h-mute);
    font-size: 14px;
  }
</style>
