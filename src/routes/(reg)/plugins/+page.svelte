<!--
  The shared plugin catalog (PLAN_PLUGINS, catalog): what is listed, the
  developer's own registrations, and the form that offers a new plugin to the
  catalog rikma. A rikma adds a listed plugin from its own tools screen.
-->
<script lang="ts">
  import { invalidateAll } from '$app/navigation';
  import { toast } from 'svelte-sonner';
  import { t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import { catalogKey, normalizeCatalogEntry } from '$lib/plugins/catalog';
  import { PLUGIN_DOORS } from '$lib/plugins/types';

  let { data } = $props();

  const EMPTY = { slug: '', name: '', description: '', page: '', icon: '', source: '', door: '' };
  let form = $state({ ...EMPTY });
  let problem = $state('');
  let sending = $state(false);

  const host = (url: string) => new URL(url).hostname;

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

<svelte:head><title>{$t('moach.catalogPage.title')}</title></svelte:head>

<section class="py-4 text-start">
  <div class="panel">
    <header>
      <h2>{$t('moach.catalogPage.title')}</h2>
      <p class="muted">{$t('moach.catalogPage.intro')}</p>
    </header>

    {#if !data.available}
      <p class="notice" role="alert">{$t('moach.catalogPage.unavailable')}</p>
    {/if}

    <section class="block">
      <h3>{$t('moach.catalogPage.listed')}</h3>
      <p class="muted">{$t('moach.catalogPage.howToAdd')}</p>
      {#each data.listed as p (p.key)}
        <div class="card row">
          {#if p.icon}<img class="icon" src={p.icon} alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer" />{/if}
          <div class="min-w-0 flex-1">
            <p class="font-bold" dir="auto">{p.name}</p>
            {#if p.description}<p class="muted" dir="auto">{p.description}</p>{/if}
            <p class="muted"><bdi dir="ltr">{host(p.page)}</bdi></p>
          </div>
          {#if p.source}<a class="link" href={p.source} target="_blank" rel="noopener noreferrer">{$t('moach.tools.catalog.about')}</a>{/if}
        </div>
      {:else}
        <p class="muted">{$t('moach.tools.catalog.empty')}</p>
      {/each}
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
    </section>
  </div>
</section>

<style>
  .panel {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    max-width: 48rem;
    margin-inline: auto;
    padding: 1.25rem;
    border-radius: 1rem;
    background: var(--surface);
    color: var(--surface-ink);
    border: 1px solid var(--surface-line);
  }
  h2 {
    font-size: 1.4rem;
    font-weight: 800;
  }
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
    padding-top: 1rem;
    border-top: 1px solid var(--surface-line);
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
  .icon {
    flex: none;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 0.6rem;
    object-fit: cover;
    background: var(--surface);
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
    padding: 0.45rem 1rem;
    border-radius: 9999px;
    font-weight: 700;
    font-size: 0.9rem;
  }
  .pill.gold {
    background: var(--gold);
    color: #1a1408;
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
  .link {
    font-size: 0.9rem;
    font-weight: 700;
    text-decoration: underline;
  }
  .pill:focus-visible,
  .link:focus-visible {
    outline: 2px solid var(--gold);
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
