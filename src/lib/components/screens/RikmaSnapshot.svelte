<script>
  /**
   * What a member sees of a rikma while the server cannot give it (G2/G3,
   * docs/inprogress/PLAN_DISTRIBUTED_EXECUTION.md track G): the signed bundle
   * this device holds, and meanwhile a question to the other members in the
   * room for a newer one. Read only, and it says from when and from whom.
   * With no bundle at all — on the device or from a member — the ordinary
   * error screen is shown instead.
   */
  import { onMount } from 'svelte';
  import { t, locale } from '$lib/translations';
  import { nameOf } from '$lib/translation/memberName';
  import { loadBundle } from '$lib/offline/bundle/bundleStore';
  import { BundleRoom } from '$lib/offline/bundle/bundleRoom';
  import Spinner from '$lib/celim/Spinner.svelte';

  /** @type {{ projectId: string, fallback: import('svelte').Snippet }} */
  let { projectId, fallback } = $props();

  /** @type {import('$lib/offline/bundle/rikmaBundle').RikmaBundle | null} */
  let bundle = $state(null);
  let fromPeer = $state(false);
  let asking = $state(true);
  let loaded = $state(false);

  onMount(() => {
    let alive = true;
    const room = new BundleRoom(String(projectId));
    (async () => {
      bundle = await loadBundle(String(projectId));
      loaded = true;
      try {
        if (await room.start()) {
          const r = await room.fromPeers();
          if (alive && r.bundle && r.fromPeer) {
            bundle = r.bundle;
            fromPeer = true;
          }
          // The rikma's consent chain too (G3b) — silently: the pages that
          // read it pick it up when the member opens them.
          if (alive) await room.syncChain().catch(() => {});
        }
      } finally {
        if (alive) asking = false;
      }
    })();
    return () => {
      alive = false;
      room.stop();
    };
  });

  const body = $derived(bundle?.body ?? null);
  const membersById = $derived(new Map((body?.members ?? []).map((m) => [m.id, m])));
  const who = (id) => {
    const m = id ? membersById.get(id) : null;
    return m ? $nameOf(m) : '';
  };

  const when = $derived.by(() => {
    if (!bundle) return '';
    try {
      return new Intl.DateTimeFormat($locale || undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(bundle.issuedAt)
      );
    } catch {
      return new Date(bundle.issuedAt).toLocaleString();
    }
  });

  const money = (n) => {
    if (n == null) return '';
    try {
      return new Intl.NumberFormat($locale || undefined, {
        style: body?.project.currencyCode ? 'currency' : 'decimal',
        currency: body?.project.currencyCode || undefined,
        maximumFractionDigits: 2
      }).format(n);
    } catch {
      return String(n);
    }
  };
</script>

{#if bundle && body}
  <div class="mx-auto max-w-3xl px-4 py-6 text-surfaceInk">
    <div class="rounded-xl border border-gold bg-black/85 px-4 py-3" role="status" aria-live="polite">
      <p class="text-barbi font-bold">{$t('ui.offline.snapshot.title')}</p>
      <p class="text-sm text-gold-l">{$t('ui.offline.snapshot.when', { when })}</p>
      {#if fromPeer}
        <p class="text-sm text-gold-l">{$t('ui.offline.snapshot.fromPeer')}</p>
      {/if}
      {#if asking}
        <p class="mt-1 flex items-center gap-2 text-sm text-gold-l">
          <Spinner size="xs" />{$t('ui.offline.snapshot.asking')}
        </p>
      {/if}
      <p class="mt-1 text-xs text-gold-l">{$t('ui.offline.snapshot.readOnly')}</p>
      <button
        type="button"
        class="mt-2 rounded-lg border border-gold px-3 py-1 text-sm text-gold"
        onclick={() => location.reload()}>{$t('ui.offline.snapshot.retry')}</button
      >
    </div>

    <header class="mt-5 flex items-center gap-3">
      {#if body.project.pic}
        <img src={body.project.pic} alt="" class="h-12 w-12 rounded-full object-cover" />
      {/if}
      <h1 class="text-2xl font-bold" dir="auto">{body.project.name}</h1>
    </header>
    {#if body.project.description}
      <p class="mt-2 whitespace-pre-line text-sm text-surfaceMuted" dir="auto">{body.project.description}</p>
    {/if}

    <section class="mt-5">
      <h2 class="font-bold">{$t('ui.offline.snapshot.members')}</h2>
      <ul class="mt-1 flex flex-wrap gap-2">
        {#each body.members as m (m.id)}
          <li class="rounded-full bg-surface2 px-3 py-1 text-sm" dir="auto">{$nameOf(m)}</li>
        {/each}
      </ul>
    </section>

    {#if body.openMissions.length}
      <section class="mt-5">
        <h2 class="font-bold">{$t('ui.offline.snapshot.openMissions')}</h2>
        <ul class="mt-1 space-y-1">
          {#each body.openMissions as o (o.id)}
            <li class="rounded-lg bg-surface px-3 py-2 text-sm">
              <span dir="auto">{o.name}</span>
              {#if o.hours}<span class="ms-2 text-surfaceMuted">{$t('ui.offline.snapshot.hours', { count: o.hours })}</span>{/if}
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if body.running.length}
      <section class="mt-5">
        <h2 class="font-bold">{$t('ui.offline.snapshot.running')}</h2>
        <ul class="mt-1 space-y-1">
          {#each body.running as r (r.id)}
            <li class="rounded-lg bg-surface px-3 py-2 text-sm">
              <span dir="auto">{r.name}</span>
              {#if r.holder}<span class="ms-2 text-surfaceMuted" dir="auto">{who(r.holder)}</span>{/if}
              {#if r.hoursAssigned}<span class="ms-2 text-surfaceMuted">{r.hoursDone ?? 0}/{r.hoursAssigned}</span>{/if}
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if body.openResources.length}
      <section class="mt-5">
        <h2 class="font-bold">{$t('ui.offline.snapshot.openResources')}</h2>
        <ul class="mt-1 space-y-1">
          {#each body.openResources as o (o.id)}
            <li class="rounded-lg bg-surface px-3 py-2 text-sm">
              <span dir="auto">{o.name}</span>
              {#if o.price != null}<span class="ms-2 text-surfaceMuted">{money(o.price)}</span>{/if}
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if body.pendingMissions.length || body.pendingResources.length}
      <section class="mt-5">
        <h2 class="font-bold">{$t('ui.offline.snapshot.pending')}</h2>
        <ul class="mt-1 space-y-1">
          {#each body.pendingMissions as p (`m${p.id}`)}
            <li class="rounded-lg bg-surface px-3 py-2 text-sm" dir="auto">{p.name}</li>
          {/each}
          {#each body.pendingResources as p (`r${p.id}`)}
            <li class="rounded-lg bg-surface px-3 py-2 text-sm" dir="auto">{p.name}</li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if body.products.length}
      <section class="mt-5">
        <h2 class="font-bold">{$t('ui.offline.snapshot.products')}</h2>
        <ul class="mt-1 space-y-1">
          {#each body.products as p (p.id)}
            <li class="rounded-lg bg-surface px-3 py-2 text-sm">
              <span dir="auto">{p.name}</span>
              {#if p.price != null}<span class="ms-2 text-surfaceMuted">{money(p.price)}</span>{/if}
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if body.splits.length}
      <section class="mt-5">
        <h2 class="font-bold">{$t('ui.offline.snapshot.splits')}</h2>
        <ul class="mt-1 space-y-2">
          {#each body.splits as s (s.id)}
            <li class="rounded-lg bg-surface px-3 py-2 text-sm">
              <p class="font-semibold" dir="auto">{s.name}</p>
              {#each s.parts as part, i (i)}
                <p class="text-surfaceMuted">
                  <span dir="auto">{who(part.from)}</span>
                  <span class="inline-block ltr:-scale-x-100" aria-hidden="true">←</span>
                  <span dir="auto">{who(part.to)}</span>
                  <span class="ms-2">{money(part.amount)}</span>
                  {#if part.confirmed}<span aria-hidden="true"> ✓</span>{/if}
                </p>
              {/each}
            </li>
          {/each}
        </ul>
      </section>
    {/if}
  </div>
{:else if !loaded || asking}
  <div class="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-surfaceInk" role="status">
    <Spinner size="md" />
    {#if loaded}<p class="text-sm">{$t('ui.offline.snapshot.asking')}</p>{/if}
  </div>
{:else}
  {@render fallback()}
{/if}
