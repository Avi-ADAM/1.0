<!--
  For whoever writes a plugin: how a plugin gets into the store, and the form
  for one that has to run on its own address (the shared catalog, PLAN_PLUGINS).
  Public, so a developer finds it before having an account; registering needs one.
-->
<script lang="ts">
  import { invalidateAll } from '$app/navigation';
  import { toast } from 'svelte-sonner';
  import { page } from '$app/state';
  import { locale, t } from '$lib/translations';
  import { breadcrumbs, jsonLdBody } from '$lib/seo/jsonLd.js';
  import { SITE, askedLang, canonicalFor, sitePageImage } from '$lib/seo/shareMeta.js';
  import PluginGem from '$lib/components/plugins/PluginGem.svelte';
  import { executeAction } from '$lib/client/actionClient';
  import { catalogKey, normalizeCatalogEntry } from '$lib/plugins/catalog';
  import { PLUGIN_DOORS } from '$lib/plugins/types';
  import { pluginPrompt, sitePrompt } from '$lib/plugins/agentPrompts';
  import PromptCard from '$lib/components/plugins/PromptCard.svelte';
  import { PUBLIC_API_ORIGIN } from '$lib/platform/index.js';

  let { data } = $props();

  const GUIDE = 'https://github.com/Avi-ADAM/1.0/blob/main/docs/HOWTO_ADD_PLUGIN.md';
  const PARTS = ['screens', 'records', 'decisions', 'agents', 'consent'] as const;

  const EMPTY = { slug: '', name: '', description: '', page: '', icon: '', source: '', door: '' };
  let form = $state({ ...EMPTY });
  let problem = $state('');
  let sending = $state(false);

  const host = (url: string) => new URL(url).hostname;

  let lang = $derived(askedLang(page.url));
  let crumbs = $derived(
    breadcrumbs([
      { name: $t('home.crumb.home'), url: `${SITE}/` },
      { name: $t('store.title'), url: canonicalFor('/plugins', lang) },
      { name: $t('store.dev.title'), url: canonicalFor('/plugins/develop', lang) }
    ])
  );

  async function register(e: SubmitEvent) {
    e.preventDefault();
    problem = '';
    const key = catalogKey(form.slug);
    if (!key) {
      problem = $t('moach.catalogPage.badSlug');
      return;
    }
    if (!normalizeCatalogEntry({ ...form, key })) {
      problem = $t('moach.catalogPage.badPage');
      return;
    }
    sending = true;
    const res = await executeAction(
      'registerCatalogPlugin',
      { projectId: String(data.catalogRikma), ...form },
      { showErrorToast: false }
    ).catch(() => null);
    sending = false;
    if (res?.success) {
      form = { ...EMPTY };
      const d = res.data ?? {};
      toast.success($t(d.unchanged ? 'moach.catalogPage.unchanged' : d.applied ? 'moach.catalogPage.listedNow' : 'moach.catalogPage.sent'));
      await invalidateAll();
      return;
    }
    const reason = res?.error?.details?.reason;
    const code = res?.error?.code;
    problem = $t(
      reason === 'taken'
        ? 'moach.catalogPage.taken'
        : reason === 'tooMany'
          ? 'moach.catalogPage.tooMany'
          : reason === 'onTable'
            ? 'moach.catalogPage.onTable'
            : code === 'UNAVAILABLE'
              ? 'moach.catalogPage.unavailable'
              : code === 'VALIDATION_FAILED'
                ? 'moach.catalogPage.badPage'
                : 'moach.tools.failed'
    );
  }
</script>

<svelte:head>
  <title>{$t('store.dev.meta.title')}</title>
  <meta name="description" content={$t('store.dev.meta.description')} />
  <meta property="og:title" content="{$t('store.dev.title')} · 1lev1" />
  <meta property="og:description" content={$t('store.dev.meta.description')} />
  <meta property="og:image" content={sitePageImage('plugins', $locale)} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  {@html `<script type="application/ld+json">${jsonLdBody(crumbs)}<\/script>`}
</svelte:head>

<div class="min-h-screen bg-surface px-4 pb-32 pt-8 text-start text-surfaceInk sm:px-8 lg:pt-12">
  <div class="mx-auto flex max-w-3xl flex-col gap-10">
    <a class="self-start font-bold text-surfaceMuted underline underline-offset-4" href="/plugins">{$t('store.back')}</a>
    <header class="flex flex-col items-start gap-4">
      <PluginGem glyph="puzzle" size={88} />
      <h1 class="text-4xl font-extrabold leading-tight text-goldink sm:text-5xl">{$t('store.dev.title')}</h1>
      <p class="text-lg">{$t('store.dev.intro')}</p>
    </header>

    <section class="flex flex-col gap-4">
      <h2 class="text-2xl font-extrabold">{$t('store.dev.prompt.title')}</h2>
      <p>{$t('store.dev.prompt.text')}</p>
      <div class="grid gap-4 sm:grid-cols-2">
        <PromptCard title={$t('store.dev.prompt.plugin.title')} text={$t('store.dev.prompt.plugin.text')} prompt={pluginPrompt()} />
        <PromptCard title={$t('store.dev.prompt.site.title')} text={$t('store.dev.prompt.site.text')} prompt={sitePrompt({ api: PUBLIC_API_ORIGIN })} />
      </div>
    </section>

    <section class="flex flex-col gap-4">
      <h2 class="text-2xl font-extrabold">{$t('store.dev.partsTitle')}</h2>
      <dl class="grid gap-x-9 gap-y-6 sm:grid-cols-2">
        {#each PARTS as part (part)}
          <div class="border-t border-surfaceMuted/40 pt-3">
            <dt class="text-lg font-bold">{$t(`store.dev.${part}.title`)}</dt>
            <dd class="mt-1 text-surfaceMuted">{$t(`store.dev.${part}.text`)}</dd>
          </div>
        {/each}
      </dl>
      <p>{$t('store.dev.how')}</p>
      <a class="pill gold self-start" href={GUIDE} target="_blank" rel="noopener noreferrer">{$t('store.dev.guide')}</a>
    </section>

    <section class="flex flex-col gap-2 border-t border-surfaceMuted/40 pt-8">
      <h2 class="text-2xl font-extrabold">{$t('store.dev.outsideTitle')}</h2>
      <p>{$t('store.dev.outsideText')}</p>
      {#if !data.available}
        <p class="notice" role="alert">{$t('moach.catalogPage.unavailable')}</p>
      {/if}
    </section>

    {#if data.mine.length}
      <section class="block">
        <h3>{$t('moach.catalogPage.mine')}</h3>
        {#each data.mine as p (p.key)}
          <div class="card row">
            <div class="min-w-0 flex-1">
              <p class="font-bold" dir="auto">{p.name}</p>
              <p class="muted"><bdi dir="ltr">{p.key} · {host(p.page)}</bdi></p>
            </div>
            <span class="badge">{$t(`moach.catalogPage.state.${p.state}`)}</span>
          </div>
        {/each}
      </section>
    {/if}

    <section class="block">
      <h3>{$t('moach.catalogPage.registerTitle')}</h3>
      <p class="muted">{$t('moach.catalogPage.registerExplain')}</p>
      {#if data.uid}
        <form class="card" onsubmit={register}>
          <label>
            {$t('moach.catalogPage.slug')}
            <input dir="ltr" bind:value={form.slug} maxlength="30" placeholder="promo-tracker" required />
            <span class="muted">{$t('moach.catalogPage.slugHint')}</span>
          </label>
          <label>
            {$t('moach.tools.own.name')}
            <input dir="auto" bind:value={form.name} maxlength="60" required />
          </label>
          <label>
            {$t('moach.tools.own.description')}
            <input dir="auto" bind:value={form.description} maxlength="300" />
          </label>
          <label>
            {$t('moach.tools.own.page')}
            <input type="url" dir="ltr" bind:value={form.page} placeholder="https://" maxlength="1000" required />
          </label>
          <label>
            {$t('moach.catalogPage.icon')}
            <input type="url" dir="ltr" bind:value={form.icon} placeholder="https://" maxlength="1000" />
          </label>
          <label>
            {$t('moach.catalogPage.source')}
            <input type="url" dir="ltr" bind:value={form.source} placeholder="https://" maxlength="1000" />
          </label>
          <label>
            {$t('moach.tools.own.door')}
            <select bind:value={form.door}>
              <option value="">{$t('moach.tools.own.noDoor')}</option>
              {#each PLUGIN_DOORS as door (door)}<option value={door}>{$t(`moach.nav.door.${door}`)}</option>{/each}
            </select>
          </label>
          <p class="muted">{$t('moach.catalogPage.review')}</p>
          {#if problem}<p class="notice" role="alert">{problem}</p>{/if}
          <button type="submit" class="pill gold self-start" disabled={sending || !data.available}>
            {$t('moach.catalogPage.send')}
          </button>
        </form>
      {:else}
        <p class="card">
          {$t('store.dev.signIn')}
          <a class="self-start font-bold text-goldink underline underline-offset-4" href="/login?from=/plugins/develop">{$t('home.cta.login')}</a>
        </p>
      {/if}
    </section>
  </div>
</div>

<style>
  h3 {
    font-size: 1.1rem;
    font-weight: 800;
  }
  .muted {
    color: var(--surface-muted);
    font-size: 0.9rem;
  }
  .block {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.8rem 0.9rem;
    border-radius: 0.75rem;
    background: var(--surface-2);
  }
  .card.row {
    flex-flow: row wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: 0.9rem;
  }
  input,
  select {
    padding: 0.5rem 0.65rem;
    border-radius: 0.5rem;
    background: var(--surface);
    color: var(--surface-ink);
    border: 1px solid var(--surface-line);
    font: inherit;
  }
  .pill {
    padding: 0.7rem 1.5rem;
    border-radius: 9999px;
    font-weight: 700;
    font-size: 0.9rem;
  }
  .pill.gold {
    background: var(--gold);
    color: #1a1408;
  }
  /* In the business theme `gold` is the near-white side of the pair. */
  :global(.business) .pill.gold {
    background: var(--barbi-pink);
    color: var(--gold);
  }
  .pill:disabled {
    opacity: 0.6;
  }
  .badge {
    padding: 0.2rem 0.6rem;
    border-radius: 9999px;
    background: var(--surface);
    font-size: 0.8rem;
    font-weight: 700;
  }
  .pill:focus-visible {
    outline: 2px solid var(--goldink);
    outline-offset: 2px;
  }
  .notice {
    padding: 0.65rem 0.9rem;
    border-radius: 0.6rem;
    background: rgb(220 38 38 / 0.1);
    border: 1px solid rgb(220 38 38 / 0.45);
    font-size: 0.9rem;
  }
</style>
