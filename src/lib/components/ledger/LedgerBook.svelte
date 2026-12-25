<script lang="ts">
  /**
   * The rikma's ledger, line by line: what each one brought, and whose hands the money is
   * in (docs/inprogress/PLAN_VALUE_LEDGER.md). Read only.
   *
   * The first page of the site that a member's own device answers: the rows are in a
   * database here ($lib/device), and the sums are made here, so the same numbers stand
   * when the server is away. When it is there it is asked too, and the page says whether
   * the two agree. A browser that cannot keep a copy shows the server's list instead.
   */
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { t, locale } from '$lib/translations';
  import { nameOf } from '$lib/translation/memberName';
  import { useFormatMoney } from '$lib/money/context.svelte';
  import Spinner from '$lib/celim/Spinner.svelte';
  import SpaceProjectionShadow from '$lib/components/consent/SpaceProjectionShadow.svelte';
  import { SURFACE, WELL, TITLE, BODY, MUTED, FAINT, BTN_GHOST } from '$lib/components/stipend/ui.js';
  import { spaceShadowFor } from '$lib/client/spaceShadow.svelte';
  import { bookOf, namesIn, type Book, type BookLine, type Page } from '$lib/consent/ledgerBook';
  import { freshLedger, reportCheck, sameLedger, savedLedger, serverLedger, type LedgerCopy, type LedgerLines } from '$lib/device/ledgerCopy';
  import { useRealtime } from '$lib/realtime/bus.svelte';
  import { batchTouchesRikma } from '$lib/realtime/routing';

  /** One component per rikma: the page makes a new one when the member moves to another. */
  let { projectId, uid }: { projectId: string; uid: string } = $props();
  const fmtMoney = useFormatMoney();

  let copy = $state.raw<LedgerCopy | null>(null);
  let server = $state.raw<LedgerLines | null>(null);
  let agrees = $state<boolean | null>(null);
  let away = $state(false);
  let busy = $state(true);

  let left = false;
  let asked = false;

  /** @param second The two disagreed a moment ago; something may have been written between their answers. */
  async function read(second = false): Promise<void> {
    busy = true;
    asked = false;
    copy ??= await savedLedger(uid, projectId).catch(() => null);
    const [fresh, theirs] = await Promise.all([
      freshLedger(uid, projectId, copy?.tag ?? null).catch(() => 'no' as const),
      serverLedger(projectId)
    ]);
    if (left) return;
    const now = typeof fresh === 'object' ? fresh.copy : null;
    copy = now ?? copy;
    server = theirs;
    away = fresh === 'away' || (theirs === null && fresh === 'no');
    const verdict = now && theirs ? sameLedger(theirs, now) : null;
    if (verdict?.is === 'different' && !second) return read(true);
    agrees = verdict && verdict.is !== 'different';
    if (verdict) reportCheck(projectId, verdict);
    busy = false;
    if (asked) void read();
  }

  onMount(() => {
    void read();
    return () => void (left = true);
  });
  useRealtime(['project:*', 'split:*'], (b) => {
    if (!batchTouchesRikma(b, projectId)) return;
    if (busy) asked = true;
    else void read();
  });

  const lines = $derived<LedgerLines | null>(copy ?? server);
  const names = $derived(namesIn(lines?.project ?? null));
  const brought = $derived(lines && bookOf(lines.value, names));
  const held = $derived(lines?.held ? bookOf(lines.held, names) : null);
  const money = $derived(lines?.money ?? null);
  const chain = $derived(spaceShadowFor(projectId)?.projection?.ledger ?? null);

  const sum = (agorot: bigint) => fmtMoney(Number(agorot) / 100, null, { fraction: 'full' });
  const number = $derived(new Intl.NumberFormat($locale || undefined, { maximumFractionDigits: 2 }));
  const percents = $derived(new Intl.NumberFormat($locale || undefined, { maximumFractionDigits: 1 }));
  const when = (at: number) => new Intl.DateTimeFormat($locale || undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(at));
  const day = (iso: string) => new Intl.DateTimeFormat($locale || undefined, { dateStyle: 'medium' }).format(new Date(iso));
  const percent = (part: bigint, whole: bigint) => (whole > 0n && part > 0n ? (Number(part) / Number(whole)) * 100 : 0);

  /** The rikma's own list of members, for a server list that came with ids only. */
  const members = $derived(new Map<string, any>((page.data.projectBase?.user_1s?.data ?? []).map((u: any) => [String(u.id), u])));
  function whose(p: Page): string {
    if (p.member) return $nameOf(p.member.attributes ?? members.get(p.member.id)) || $t('moach.ledger.gone');
    return p.rikma ? (p.rikma.name ?? $t('moach.ledger.rikma')) : $t('moach.ledger.gone');
  }
  const KIND: Record<string, string> = {
    'finnished-mission': 'mission', rikmash: 'resource', 'stipend-payment': 'stipend', sale: 'sale', tosplit: 'split', haluka: 'transfer'
  };
  const kindOf = (l: BookLine) => $t(`moach.ledger.kind.${KIND[l.kind] ?? 'other'}`);
</script>

{#snippet pages(book: Book, bars: boolean)}
  <ul class="mt-4 space-y-2 bg-transparent">
    {#each book.pages as p (p.account)}
      <li class={WELL}>
        <details class="group">
          <summary class="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
            <span class="shrink-0 transition-transform ltr:-scale-x-100 rtl:group-open:-rotate-90 ltr:group-open:rotate-90 {BODY}" aria-hidden="true">◀</span>
            <span class="min-w-0 flex-1 truncate font-semibold {BODY}"><bdi>{whose(p)}</bdi></span>
            {#if bars}<span class={MUTED}>{percents.format(percent(p.total, book.total))}%</span>{/if}
            <span class="font-bold tabular-nums {BODY}">{sum(p.total)}</span>
          </summary>
          <ul class="border-t border-gray-200 bg-transparent px-4 py-2 dark:border-slate-700">
            {#each p.lines as l (l.source)}
              <li class="flex flex-wrap items-baseline bg-transparent gap-x-3 gap-y-0.5 py-1.5 text-sm {BODY}">
                <span class={FAINT}>{kindOf(l)}</span>
                {#if l.label}<span class="min-w-0 flex-1 break-words"><bdi>{l.label}</bdi></span>{:else}<span class="flex-1"></span>{/if}
                {#if l.date}<span class={FAINT}>{day(l.date)}</span>{/if}
                {#if l.minutes !== null && l.perhour !== null}
                  <span class={FAINT}>{$t('moach.ledger.hoursRate', { hours: number.format(l.minutes / 60), rate: fmtMoney(l.perhour, null) })}</span>
                {/if}
                <span class="tabular-nums">{sum(l.amount)}</span>
                {#if chain?.get(p.account)?.get(l.source) === l.amount}
                  <span class="text-emerald-700 dark:text-emerald-400" title={$t('moach.ledger.chained')} role="img" aria-label={$t('moach.ledger.chained')}>✓</span>
                {/if}
              </li>
            {/each}
          </ul>
        </details>
      </li>
    {/each}
  </ul>
{/snippet}

<div class="mx-auto max-w-3xl space-y-5 px-4 py-6 text-start">
  <header class="{SURFACE} p-5">
    <h1 class="bg-transparent text-xl {TITLE}">{$t('moach.ledger.title')}</h1>
    <p class="mt-1 text-sm {BODY}">{$t('moach.ledger.sub')}</p>
    <div class="mt-3 flex flex-wrap items-center gap-3" aria-live="polite">
      <p class="min-w-0 flex-1 {MUTED}">
        {#if copy && away}
          {$t('moach.ledger.offline', { when: when(copy.at) })}
        {:else if copy}
          {$t('moach.ledger.fromDevice', { when: when(copy.at) })}
          {#if agrees}<span class="font-semibold text-emerald-700 dark:text-emerald-400">{$t('moach.ledger.same')}</span>
          {:else if agrees === false}<span class="font-semibold text-amber-700 dark:text-amber-300">{$t('moach.ledger.differs')}</span>{/if}
        {:else if server}
          {$t('moach.ledger.fromServer')}
        {:else if busy}
          {$t('moach.ledger.opening')}
        {/if}
      </p>
      <button type="button" class="{BTN_GHOST} px-3 py-1.5 text-sm" disabled={busy} onclick={() => read()}>{$t('moach.ledger.refresh')}</button>
    </div>
  </header>

  {#if brought}
    <section class="{SURFACE} p-5" aria-labelledby="ledger-brought">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="ledger-brought" class="bg-transparent text-lg {TITLE}">{$t('moach.ledger.broughtTitle')}</h2>
        {#if brought.pages.length}<p class="text-sm {BODY}">{$t('moach.ledger.broughtTotal', { total: sum(brought.total) })}</p>{/if}
      </div>
      {#if brought.pages.length}
        {@render pages(brought, true)}
      {:else}
        <p class="mt-2 text-sm {BODY}">{$t('moach.ledger.broughtEmpty')}</p>
      {/if}
    </section>

    {#if held}
      <section class="{SURFACE} p-5" aria-labelledby="ledger-held">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="ledger-held" class="bg-transparent text-lg {TITLE}">{$t('moach.ledger.heldTitle')}</h2>
          {#if held.pages.length}<p class="text-sm {BODY}">{$t('moach.ledger.broughtTotal', { total: sum(held.total) })}</p>{/if}
        </div>
        {#if held.pages.length}
          {@render pages(held, false)}
        {:else}
          <p class="mt-2 text-sm {BODY}">{$t('moach.ledger.heldEmpty')}</p>
        {/if}
        {#if money && money.income !== 0n}
          <p class="mt-4 text-sm {BODY}">
            {$t('moach.ledger.sum', { income: sum(money.income), held: sum(money.held), paid: sum(money.paid), out: sum(money.out) })}
          </p>
          {#each money.gaps as gap (gap.split)}
            <p class="mt-1 text-sm text-amber-700 dark:text-amber-300">
              {$t('moach.ledger.gap', { split: names.get(`tosplit:${gap.split}`)?.label ?? gap.split, amount: sum(gap.amount) })}
            </p>
          {/each}
        {/if}
      </section>
    {/if}
  {:else if busy}
    <div class="flex justify-center p-12"><Spinner /></div>
  {:else}
    <p class="{SURFACE} p-5 text-sm">{$t('moach.ledger.nothing')}</p>
  {/if}

  <SpaceProjectionShadow {projectId} />
</div>
