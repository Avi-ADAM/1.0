<script lang="ts">
  import { provideRikmaCurrency } from '$lib/money/context.svelte';
  import Money from '$lib/components/money/Money.svelte';
  import { goto } from '$app/navigation';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import type { EntityIconKind } from '$lib/celim/icons/entityIcons';
  import MatanotPublicView from '$lib/components/products/MatanotPublicView.svelte';
  import { toast } from 'svelte-sonner';
  import ChatSmall from '$lib/components/footer/chatSmall.svelte';
  import { forum, nowChatId, isChatOpen, initialForum } from '$lib/stores/pendMisMes.js';
  import { addVote, rejectSheirutpend } from '$lib/client/actionClient';
  import QuotePanel from '$lib/components/deals/QuotePanel.svelte';
  import DealStages from '$lib/components/deals/DealStages.svelte';
  import { isRtl, t } from '$lib/translations';
  import { lang } from '$lib/stores/lang.js';
  import { providerCanApprove } from '$lib/sheirut/quoteState';
  import { rikmaHref } from '$lib/notices/links';

  let { data } = $props();
  provideRikmaCurrency(() => data.currency);

  /** The list this request belongs to: what I buy, or what my rikma sells. */
  const room = $derived(data.kind === 'buy' ? 'bought' : 'sold');
  const back = $derived(`/deals?view=${room}`);

  const KIND_ICON: Record<string, EntityIconKind> = {
    monthly: 'calendar', yearly: 'date', total: 'star', unlimited: 'endless', daily: 'sunrise'
  };
  const KIND_LABEL: Record<string, string> = {
    monthly: 'deals.kindMonthly', yearly: 'deals.kindYearly', total: 'deals.kindTotal',
    unlimited: 'deals.kindUnlimited', daily: 'deals.kindDaily'
  };

  function fmt(iso?: string | null) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString($lang);
  }

  const isComplexProduct = $derived(data.pricingMode && data.pricingMode !== 'fixed');

  const matanotForView = $derived(
    isComplexProduct
      ? {
          id: data.productId ?? '',
          name: data.productName,
          pricingMode: data.pricingMode,
          estimatedPrice: data.estimatedPrice,
          marginPct: data.marginPct,
          matanot_recipe_missions: { data: data.matanot_recipe_missions ?? [] },
          matanot_recipe_resources: { data: data.matanot_recipe_resources ?? [] }
        }
      : null
  );

  let isCreatingChat = $state(false);
  let localForumId = $state(data.forumId ?? null);
  let isProcessing = $state(false);
  let localVoteCount = $state(data.voteCount ?? 0);
  let localAlreadyVoted = $state(data.alreadyVoted ?? false);

  /* Price quotes: the panel shows while the request is open; the seller's
   * approve waits until there is a price and it is theirs to answer. */
  const quote = $derived(data.quote && !data.quote.closed ? data.quote : null);
  const approveBlocked = $derived(
    !!quote && quote.side === 'provider' && !providerCanApprove(quote.state)
  );
  const approveBlockedWhy = $derived(
    !quote
      ? ''
      : quote.state.openPrice
        ? $t('deals.quote.approveBlockedOpen')
        : $t('deals.quote.approveBlockedCustomer')
  );

  async function handleApprove() {
    if (isProcessing || localAlreadyVoted) return;
    isProcessing = true;
    try {
      const result = await addVote({
        type: 'sheirutpend',
        id: data.id,
        projectId: String(data.projectId)
      });
      if (!result.success) throw new Error(result.error?.message || 'Failed');

      localAlreadyVoted = true;
      localVoteCount += 1;

      if (data.memberCount === 1 || result.data?._deleted) {
        toast.success($t('deals.request.createdToast'));
        await goto(back);
      } else {
        toast.success($t('deals.request.voteToast', { done: localVoteCount, total: data.memberCount }));
      }
    } catch (err: any) {
      console.error(err);
      toast.error($t('deals.request.approveError'));
    } finally {
      isProcessing = false;
    }
  }

  async function handleReject() {
    if (isProcessing) return;
    isProcessing = true;
    try {
      const result = await rejectSheirutpend({
        id: data.id,
        projectId: String(data.projectId)
      });
      if (!result.success) throw new Error(result.error?.message || 'Failed');
      toast.success($t('deals.request.rejectedToast'));
      await goto(back);
    } catch (err: any) {
      console.error(err);
      toast.error($t('deals.request.rejectError'));
    } finally {
      isProcessing = false;
    }
  }

  async function handleOpenChat() {
    if (isCreatingChat) return;

    if (!localForumId) {
      isCreatingChat = true;
      try {
        const response = await fetch('/api/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actionKey: 'ensureSheirutpendForum',
            params: {
              projectId: String(data.projectId),
              sheirutpendId: String(data.id)
            }
          })
        });

        const result = await response.json();
        if (!result.success) throw new Error(result.error?.message || 'Failed to create chat');

        localForumId = result.data?.forumId ?? result.forumId;
        if (!localForumId) throw new Error('No forum ID returned');
      } catch (err: any) {
        console.error(err);
        toast.error($t('deals.request.chatError'));
        return;
      } finally {
        isCreatingChat = false;
      }
    }

    const md = {
      pid: Number(data.projectId),
      projectName: data.projectName,
      projectPic: data.projectPic,
      title: data.productName,
      requestUrl: `/deals/request/${data.id}`
    };

    const tempF = $forum;
    tempF[localForumId] = {
      loading: false,
      messages: tempF[localForumId]?.messages || [],
      md
    };
    forum.set(tempF);
    initialForum(false, [String(localForumId)], 0);
    nowChatId.set(localForumId);
    isChatOpen.set(true);
  }
</script>

<svelte:head>
  <title>{data.productName} · {$t('deals.request.pageTitle')}</title>
</svelte:head>

<main class="page-wrap" dir={$isRtl ? 'rtl' : 'ltr'}>
  <a class="back-btn" href={back}>
    <span class="inline-block rtl:-scale-x-100" aria-hidden="true">←</span>
    {$t(`nav.room.${room}`)}
  </a>

  <DealStages stages={data.stages ?? []} />

  <div class="hero">
    {#if data.projectPic}
      <img src={data.projectPic} alt={data.projectName} class="proj-pic" />
    {/if}
    <div>
      <div class="pending-badge">
        {#if data.dealId}
          ✓ {$t('deals.requestSettled.badge')}
        {:else if data.kind === 'buy'}
          <EntityIcon kind="waiting" size={14} /> {$t('deals.request.waitingSeller')}
        {:else if localAlreadyVoted && data.memberCount === 1}
          ✓ {$t('deals.request.approved')}
        {:else if localAlreadyVoted}
          ✓ {$t('deals.request.voteRecorded')}
        {:else}
          <EntityIcon kind="waiting" size={14} /> {$t('deals.request.waitingYou')}
        {/if}
      </div>
      <h1 class="product-name">{data.productName}</h1>
      <div class="project-name">
        {#if data.projectId}<a class="name-link" href={rikmaHref(data.projectId, data.isSeller)}>{data.projectName}</a>{:else}{data.projectName}{/if}
      </div>
    </div>
  </div>

  {#if quote && !data.dealId}
    <QuotePanel
      sheirutpendId={String(data.id)}
      side={quote.side}
      quote={quote.state}
      silenceAt={quote.silenceAt ?? null}
      productName={data.productName}
      projectName={data.projectName}
    />
  {/if}

  <div class="cards-row">
    <!-- Details card -->
    <div class="info-card">
      <div class="card-title">{$t('deals.request.detailsTitle')}</div>
      <div class="rows">
        <div class="row">
          <span class="rl">{$t('deals.request.type')}</span>
          <span class="rv">
              <EntityIcon kind={KIND_ICON[data.productKindOf] ?? 'product'} size={14} />
              {KIND_LABEL[data.productKindOf] ? $t(KIND_LABEL[data.productKindOf]) : '-'}
            </span>
        </div>
        <div class="row">
          <span class="rl">{$t('deals.metaQuantity')}</span>
          <span class="rv">{quote?.state.quant ?? data.quant}</span>
        </div>
        <div class="row">
          <span class="rl">{$t('deals.quote.unitPrice')}</span>
          <span class="rv"
            >{#if quote?.state.openPrice}{$t('deals.quote.byQuote')}{:else}<Money
                amount={quote?.state.price ?? data.price}
              />{/if}</span
          >
        </div>
        <div class="row total-row">
          <span class="rl">{$t('deals.metaTotal')}</span>
          <span class="rv gold"
            >{#if quote?.state.openPrice}{$t('deals.quote.byQuote')}{:else}<Money
                amount={quote?.state.total ?? data.total}
              />{/if}</span
          >
        </div>
        {#if data.startDate}
          <div class="row">
            <span class="rl">{$t('deals.request.startDate')}</span>
            <span class="rv">{fmt(data.startDate)}</span>
          </div>
        {/if}
        {#if data.finnishDate}
          <div class="row">
            <span class="rl">{$t('deals.request.endDate')}</span>
            <span class="rv">{fmt(data.finnishDate)}</span>
          </div>
        {/if}
        <div class="row">
          <span class="rl">{$t('deals.request.submitted')}</span>
          <span class="rv">{fmt(data.createdAt)}</span>
        </div>
      </div>
    </div>

    <!-- Requester / status card -->
    <div class="info-card">
      <div class="card-title">{data.kind === 'buy' ? $t('deals.request.buyer') : $t('deals.request.requester')}</div>
      <div class="rows">
        {#if data.requesterPic}
          <img src={data.requesterPic} alt={data.requesterName} class="avatar" />
        {:else}
          <div class="avatar-placeholder">{(data.requesterName || '?').charAt(0)}</div>
        {/if}
        <div class="row">
          <span class="rl">{$t('common.name')}</span>
          <a href="/user/{data.requesterId}" class="rv user-link">{data.requesterName || '-'}</a>
        </div>
      </div>

      {#if data.dealId}
        <!-- Settled: the request became a deal. Nothing here waits for anyone. -->
        <div class="status-box settled">
          <div class="status-icon">✓</div>
          <div class="status-text">
            {$t('deals.requestSettled.text')}
            <a class="deal-link" href="/deals/{data.dealId}">{$t('deals.requestSettled.open')} <span class="inline-block ltr:-scale-x-100" aria-hidden="true">←</span></a>
          </div>
        </div>
      {:else if data.kind === 'buy'}
        <div class="status-box">
          <div class="status-icon"><EntityIcon kind="waiting" size={20} /></div>
          <div class="status-text">{$t('deals.request.buyReceived')}</div>
        </div>
      {:else}
        <div class="seller-actions">
          {#if data.memberCount > 1}
            <div class="vote-progress">
              <div class="vote-bar-wrap">
                <div class="vote-bar" style="width: {Math.round((localVoteCount / data.memberCount) * 100)}%"></div>
              </div>
              <span class="vote-label"
                >{$t('deals.request.votes', { done: localVoteCount, total: data.memberCount })}</span
              >
            </div>
          {/if}
          {#if approveBlocked}
            <div class="vote-label">{approveBlockedWhy}</div>
          {/if}
          <div class="seller-btns">
            {#if data.canRefuse !== false}
              <button
                class="btn-reject"
                onclick={handleReject}
                disabled={isProcessing}
              >
                {$t('deals.request.reject')}
              </button>
            {/if}
            <button
              class="btn-approve"
              onclick={handleApprove}
              disabled={isProcessing || localAlreadyVoted || approveBlocked}
              title={approveBlocked ? approveBlockedWhy : undefined}
            >
              {#if isProcessing}
                {$t('deals.request.processing')}
              {:else if localAlreadyVoted}
                {$t('deals.request.approvedByYou')}
              {:else if data.memberCount === 1}
                {$t('deals.request.approveAndCreate')}
              {:else}
                {$t('common.approve')}
              {/if}
            </button>
          </div>
        </div>
      {/if}
    </div>
  </div>

  <!-- BOM / Recipe section for complex products -->
  {#if isComplexProduct && matanotForView}
    <div class="bom-section">
      <MatanotPublicView matanot={matanotForView} />
    </div>
  {/if}

  <div class="actions">
    <!-- Chat button -->
    <button class="btn-chat" onclick={handleOpenChat} disabled={isCreatingChat}>
      <svg xmlns="http://www.w3.org/2000/svg" class="btn-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
      </svg>
      {isCreatingChat ? $t('deals.request.openingChat') : $t('deals.request.chat')}
    </button>
    <a class="btn-primary" href={back}>{$t(`nav.room.${room}`)}</a>
    <a href="/gift/{data.productId ?? ''}" class="btn-secondary">{$t('deals.request.toProduct')}</a>
  </div>
</main>

{#if $isChatOpen}
  <div class="chat-overlay">
    <button class="chat-overlay-close" onclick={() => isChatOpen.set(false)}>✕</button>
    <ChatSmall un={data.un ?? ''} />
  </div>
{/if}

<style>
  .page-wrap {
    max-width: 820px;
    margin: 0 auto;
    padding: 24px 16px 80px;
  }
  .back-btn {
    background: none;
    border: none;
    color: var(--tm);
    font-size: 13px;
    cursor: pointer;
    padding: 0;
    margin-bottom: 24px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    text-decoration: none;
  }
  .back-btn:hover { color: var(--text); }

  .hero {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 28px;
  }
  .proj-pic {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid var(--border);
    flex-shrink: 0;
  }
  .pending-badge {
    font-size: 11px;
    font-weight: 700;
    padding: 4px 12px;
    border-radius: 20px;
    background: var(--gold-d);
    color: var(--gold-l);
    border: 1px solid var(--border-g);
    display: inline-block;
    margin-bottom: 8px;
  }
  .product-name {
    font-size: 24px;
    font-weight: 800;
    color: var(--text);
    margin: 0 0 4px;
  }
  .project-name {
    font-size: 14px;
    color: var(--tm);
  }

  .cards-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    margin-bottom: 28px;
  }
  @media (max-width: 600px) {
    .cards-row { grid-template-columns: 1fr; }
  }

  .info-card {
    background: var(--s1);
    border: 1px solid var(--border);
    border-radius: var(--rl);
    padding: 20px;
  }
  .card-title {
    font-size: 12px;
    font-weight: 700;
    color: var(--tm);
    letter-spacing: 0.5px;
    margin-bottom: 16px;
    text-transform: uppercase;
  }
  .rows { display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; justify-content: space-between; align-items: center; }
  .rl { font-size: 12px; color: var(--td); }
  .rv { font-size: 13px; font-weight: 700; color: var(--text); }
  .rv.gold { color: var(--gold-l); }
  .total-row {
    border-top: 1px solid var(--border);
    padding-top: 10px;
    margin-top: 4px;
  }

  .user-link {
    color: var(--text);
    text-decoration: none;
    transition: color 0.15s;
  }
  .user-link:hover { color: var(--gold-l); text-decoration: underline; }

  .avatar {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid var(--border);
    margin-bottom: 10px;
  }
  .avatar-placeholder {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: var(--gold-d);
    color: var(--gold-l);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    font-weight: 700;
    margin-bottom: 10px;
  }

  .status-box {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    margin-top: 16px;
    padding: 14px;
    background: var(--s2);
    border-radius: 10px;
    border: 1px solid var(--border);
  }
  .status-icon { font-size: 22px; flex-shrink: 0; }
  .status-text { font-size: 13px; color: var(--tm); line-height: 1.6; }
  .status-box.settled { border-color: var(--border-g); }
  .status-box.settled .status-icon { color: var(--gold-l); }
  .status-box.settled .status-text { color: var(--text); }
  .deal-link {
    display: inline-block;
    margin-top: 6px;
    color: var(--gold-l);
    font-weight: 700;
    text-decoration: none;
  }
  .deal-link:hover,
  .deal-link:focus-visible { text-decoration: underline; text-underline-offset: 3px; }

  .bom-section {
    background: var(--s1);
    border: 1px solid var(--border);
    border-radius: var(--rl);
    padding: 20px;
    margin-bottom: 28px;
  }

  .actions {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    align-items: center;
  }
  .btn-chat {
    padding: 10px 20px;
    background: var(--s2);
    color: #3b82f6;
    border: 2px solid #3b82f6;
    border-radius: 10px;
    font-weight: 700;
    font-size: 14px;
    cursor: pointer;
    transition: background 0.2s;
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .btn-chat:hover { background: #eff6ff; }
  .btn-chat:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-icon { width: 18px; height: 18px; }
  .btn-primary {
    padding: 10px 24px;
    background: linear-gradient(135deg, var(--gold), var(--pink));
    color: #fff;
    border: none;
    border-radius: 10px;
    font-weight: 700;
    font-size: 14px;
    cursor: pointer;
    transition: opacity 0.2s;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
  }
  .btn-primary:hover { opacity: 0.85; }
  :global(html.business) .btn-primary { background: var(--pink); }
  .btn-secondary {
    padding: 10px 24px;
    background: var(--s2);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 10px;
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
    transition: background 0.2s;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
  }
  .btn-secondary:hover { background: var(--s3); }

  .chat-overlay {
    position: fixed;
    bottom: calc(var(--foot-now, 0px) + 12px);
    max-height: calc(100dvh - var(--foot-h, 0px) - 24px);
    inset-inline-start: calc(24px + var(--nav-w));
    width: 340px;
    height: 500px;
    background: var(--s1, #fff);
    border: 1px solid var(--border, #e5e7eb);
    border-radius: 16px;
    box-shadow: 0 8px 40px rgba(0, 0, 0, 0.18);
    z-index: 1000;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .chat-overlay-close {
    position: absolute;
    top: 8px;
    inset-inline-end: 8px;
    background: none;
    border: none;
    font-size: 16px;
    cursor: pointer;
    color: var(--tm, #6b7280);
    z-index: 1;
    padding: 4px 8px;
    border-radius: 6px;
    line-height: 1;
  }
  .chat-overlay-close:hover { background: var(--s2, #f3f4f6); }
  @media (max-width: 600px) {
    .chat-overlay { width: 100%; bottom: 0; inset-inline-start: 0; border-radius: 16px 16px 0 0; height: 60vh; }
    .chat-overlay-close { top: 10px; }
  }

  .seller-actions {
    margin-top: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .vote-progress {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .vote-bar-wrap {
    height: 6px;
    background: var(--s3, #e5e7eb);
    border-radius: 99px;
    overflow: hidden;
  }
  .vote-bar {
    height: 100%;
    background: linear-gradient(90deg, var(--gold, #f59e0b), var(--pink, #ec4899));
    border-radius: 99px;
    transition: width 0.3s ease;
  }
  .vote-label {
    font-size: 11px;
    color: var(--tm, #6b7280);
    font-weight: 600;
  }
  .seller-btns {
    display: flex;
    gap: 10px;
  }
  .btn-reject {
    flex: 1;
    padding: 10px 16px;
    background: var(--s1, #fff);
    color: #ef4444;
    border: 2px solid #ef4444;
    border-radius: 10px;
    font-weight: 700;
    font-size: 14px;
    cursor: pointer;
    transition: background 0.15s;
  }
  .btn-reject:hover:not(:disabled) { background: #fef2f2; }
  .btn-reject:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-approve {
    flex: 2;
    padding: 10px 20px;
    background: linear-gradient(135deg, var(--gold, #f59e0b), var(--pink, #ec4899));
    color: #fff;
    border: none;
    border-radius: 10px;
    font-weight: 700;
    font-size: 14px;
    cursor: pointer;
    transition: opacity 0.15s;
  }
  .btn-approve:hover:not(:disabled) { opacity: 0.85; }
  :global(html.business) .btn-approve { background: var(--pink); }
  .btn-approve:disabled { opacity: 0.6; cursor: not-allowed; }
</style>
