<!--
  The rikma's tools (PLAN_PLUGINS): what it has, what it put away, and the tools
  of its own. Switching changes nothing by itself — the steps gather below and
  go to the rikma as one proposal.
-->
<script lang="ts">
  import { invalidateAll } from '$app/navigation';
  import { toast } from 'svelte-sonner';
  import { t, locale } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import { voteHref } from '$lib/notices/links';
  import { CORE_TOOLS, INCLUDED_PLUGINS, STORE_PLUGINS } from '$lib/plugins/builtin';
  import PluginGem from '$lib/components/plugins/PluginGem.svelte';
  import { customPageUrl, MAX_CUSTOM_TOOLS, newCustomKey, normalizeCustom } from '$lib/plugins/custom';
  import { storePath } from '$lib/plugins/about';
  import { describeChange, effectiveChanges, isPluginOn, tooManyCustom } from '$lib/plugins/toolset';
  import { PLUGIN_DOORS, type CatalogPlugin, type CustomPlugin, type PluginChange } from '$lib/plugins/types';

  let { data } = $props();

  let set = $derived(data.toolset);
  let solo = $derived(data.memberCount <= 1);

  /** The steps gathered so far, one a tool. */
  let staged = $state.raw<Record<string, PluginChange>>({});
  let changes = $derived(effectiveChanges(set, Object.values(staged)));
  let full = $derived(tooManyCustom(set, changes));
  let sending = $state(false);

  /** Tools a standing proposal is already about: answered there, not proposed twice. */
  let onTable = $derived(new Map(data.proposals.flatMap((p) => p.changes.map((c) => [c.key, p.id] as const))));

  const isNew = (key: string) => staged[key]?.op === 'add' && !set.custom.some((c) => c.key === key);
  const wanted = (key: string) => (staged[key] ? staged[key].op !== 'off' : isPluginOn(set, key));

  let own = $derived([
    ...set.custom.filter((c) => c.from !== 'catalog').map((c) => {
      const step = staged[c.key];
      return step?.op === 'add' ? { ...step.manifest, on: c.on } : c;
    }),
    ...Object.values(staged).flatMap((c) => (c.op === 'add' && isNew(c.key) ? [{ ...c.manifest, on: false }] : []))
  ]);

  function toggle(key: string) {
    const next = { ...staged };
    // A switch that goes back to what the rikma has is no step at all.
    if (next[key]) delete next[key];
    else next[key] = { op: isPluginOn(set, key) ? 'off' : 'on', key };
    staged = next;
  }

  // ── the shared catalog ──
  /** What the rikma added from the catalog, by key. */
  let added = $derived(new Map(set.custom.filter((c) => c.from === 'catalog').map((c) => [c.key, c])));
  /** Listed plugins, and the suspended ones this rikma had added (so it sees why they are off). */
  let shelf = $derived((set.catalog ?? []).filter((c) => c.state === 'active' || added.has(c.key)));
  const host = (url: string) => new URL(url).hostname;

  /** The catalog rikma's own steps: suspend or restore a listed plugin. */
  function stageCatalog(entry: CatalogPlugin) {
    const op = entry.state === 'active' ? 'suspend' : 'restore';
    const next = { ...staged };
    if (next[entry.key]?.op === op) delete next[entry.key];
    else next[entry.key] = { op, key: entry.key };
    staged = next;
  }

  // ── a tool of the rikma's own ──
  const EMPTY = { name: '', description: '', page: '', door: '' as string };
  let form = $state({ ...EMPTY });
  let editing = $state<string | null>(null);
  let formOpen = $state(false);
  let problem = $state('');

  function openForm(tool?: CustomPlugin) {
    editing = tool?.key ?? null;
    form = tool
      ? { name: tool.name, description: tool.description, page: tool.page, door: tool.door ?? '' }
      : { ...EMPTY };
    problem = '';
    formOpen = true;
  }

  function keepOwn(e: SubmitEvent) {
    e.preventDefault();
    if (!customPageUrl(form.page)) {
      problem = $t('moach.tools.own.badPage');
      return;
    }
    const manifest = normalizeCustom({ ...form, key: editing ?? newCustomKey() });
    if (!manifest) {
      problem = $t('moach.tools.own.badName');
      return;
    }
    staged = { ...staged, [manifest.key]: { op: 'add', key: manifest.key, manifest } };
    formOpen = false;
  }

  async function send() {
    if (sending || !changes.length) return;
    sending = true;
    const res = await executeAction(
      'proposeRikmaTools',
      { projectId: String(data.projectId), changes },
      { showErrorToast: false }
    ).catch(() => null);
    sending = false;
    if (res?.success) {
      staged = {};
      toast.success($t(res.data?.decisionId ? 'moach.tools.proposed' : 'moach.tools.applied'));
      await invalidateAll();
      return;
    }
    const code = res?.error?.code;
    if (code === 'CONFLICT') {
      toast.error($t('moach.tools.alreadyOnTable'));
      await invalidateAll();
    } else {
      toast.error($t(code === 'UNAVAILABLE' ? 'moach.tools.unavailable' : 'moach.tools.failed'));
    }
  }

  const when = (iso: string) =>
    new Intl.DateTimeFormat($locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
</script>

{#snippet row(key: string, name: string, description: string, member: boolean)}
  {@const table = onTable.get(key)}
  <div class="min-w-0 flex-1">
    <p class="font-bold" dir={member ? 'auto' : undefined}>{name}</p>
    {#if description}<p class="muted" dir={member ? 'auto' : undefined}>{description}</p>{/if}
  </div>
  {#if table}
    <a class="link" href={voteHref(data.projectId, 'decision', table)}>{$t('moach.tools.onTable')}</a>
  {:else}
    <button
      type="button"
      role="switch"
      class="switch"
      aria-checked={wanted(key)}
      aria-label={name}
      disabled={!data.available || sending}
      onclick={() => toggle(key)}><span></span></button
    >
  {/if}
{/snippet}

<section class="py-4 text-start">
  <div class="panel">
    <header>
      <h2>{$t('moach.layout.tools')}</h2>
      <p class="muted">{solo ? $t('moach.tools.introSolo') : $t('moach.tools.intro')}</p>
    </header>

    {#if !data.available}
      <p class="notice" role="alert">{$t('moach.tools.unavailable')}</p>
    {/if}

    {#if data.proposals.length}
      <section class="block">
        <h3>{$t('moach.tools.openProposals')}</h3>
        {#each data.proposals as p (p.id)}
          <article class="card">
            {#if p.changes.length}
              <ul class="list-disc ps-5">
                {#each p.changes as c (c.key)}<li dir="auto">{describeChange($t, c, set)}</li>{/each}
              </ul>
            {:else}
              <p>{$t('moach.tools.change.none')}</p>
            {/if}
            <p class="muted">
              {p.mine ? $t('moach.tools.youAgreed') : $t('moach.tools.waitsForYou')}
              {#if p.deadline}· {$t('moach.tools.silenceAt', { when: when(p.deadline) })}{/if}
            </p>
            <a class="link self-start" href={voteHref(data.projectId, 'decision', p.id)}>{$t('moach.tools.toProposal')}</a>
          </article>
        {/each}
      </section>
    {/if}

    <section class="block">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3>{$t('store.title')}</h3>
        <a class="link" href="/plugins">{$t('store.toStore')}</a>
      </div>
      {#each STORE_PLUGINS as plugin (plugin.key)}
        <div class="card row">
          <PluginGem hue={plugin.store?.shelf} glyph={plugin.store?.glyph} size={44} />
          {@render row(plugin.key, $t(`store.p.${plugin.key}.title`), $t(`store.p.${plugin.key}.tagline`), false)}
          <div class="flex w-full flex-wrap items-center gap-3">
            {#if isPluginOn(set, plugin.key)}
              <a class="link" href="/moach/{data.projectId}/{plugin.tools[0]}">{$t('store.pick.open')}</a>
            {/if}
            <a class="link" href={storePath(plugin.key)}>{$t('moach.tools.off.aboutStore')}</a>
          </div>
        </div>
      {/each}
      {#each shelf as entry (entry.key)}
        {@const mine = added.get(entry.key)}
        {@const table = onTable.get(entry.key)}
        <div class="card row">
          {#if entry.icon}<img class="icon" src={entry.icon} alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer" />{/if}
          <div class="min-w-0 flex-1">
            <p class="font-bold" dir="auto">{entry.name}</p>
            {#if entry.description}<p class="muted" dir="auto">{entry.description}</p>{/if}
          </div>
          {#if mine?.suspended || entry.state !== 'active'}
            <span class="muted">{$t('moach.tools.catalog.suspended')}</span>
          {:else if table}
            <a class="link" href={voteHref(data.projectId, 'decision', table)}>{$t('moach.tools.onTable')}</a>
          {:else if mine}
            <button
              type="button"
              role="switch"
              class="switch"
              aria-checked={wanted(entry.key)}
              aria-label={entry.name}
              disabled={!data.available || sending}
              onclick={() => toggle(entry.key)}><span></span></button
            >
          {:else if staged[entry.key]?.op === 'on'}
            <button type="button" class="pill" disabled={sending} onclick={() => toggle(entry.key)}>{$t('moach.tools.catalog.undo')}</button>
          {:else}
            <button type="button" class="pill gold" disabled={!data.available || sending} onclick={() => toggle(entry.key)}>
              + {$t('moach.tools.catalog.add')}
            </button>
          {/if}
          <div class="flex w-full flex-wrap items-center gap-3">
            <bdi class="muted" dir="ltr">{host(entry.page)}</bdi>
            {#if mine?.on}<a class="link" href="/moach/{data.projectId}/x/{entry.key}">{$t('moach.tools.own.open')}</a>{/if}
            {#if entry.source}<a class="link" href={entry.source} target="_blank" rel="noopener noreferrer">{$t('moach.tools.catalog.about')}</a>{/if}
          </div>
        </div>
      {/each}
      {#if shelf.length}<p class="muted">{$t('moach.tools.catalog.safety')}</p>{/if}
    </section>

    {#if data.catalogRikma && (set.catalog ?? []).length}
      <section class="block">
        <h3>{$t('moach.tools.catalog.manage')}</h3>
        <p class="muted">{$t('moach.tools.catalog.manageExplain')}</p>
        {#each set.catalog as entry (entry.key)}
          {@const table = onTable.get(entry.key)}
          <div class="card row">
            <div class="min-w-0 flex-1">
              <p class="font-bold" dir="auto">{entry.name}</p>
              <p class="muted">
                <bdi dir="ltr">{host(entry.page)}</bdi> ·
                {entry.state === 'active' ? $t('moach.tools.catalog.listed') : $t('moach.tools.catalog.suspended')}
              </p>
            </div>
            {#if table}
              <a class="link" href={voteHref(data.projectId, 'decision', table)}>{$t('moach.tools.onTable')}</a>
            {:else}
              <button type="button" class="pill" disabled={!data.available || sending} onclick={() => stageCatalog(entry)}>
                {#if staged[entry.key]?.op === 'suspend' || staged[entry.key]?.op === 'restore'}
                  {$t('moach.tools.catalog.undo')}
                {:else}
                  {entry.state === 'active' ? $t('moach.tools.catalog.suspend') : $t('moach.tools.catalog.restore')}
                {/if}
              </button>
            {/if}
          </div>
        {/each}
      </section>
    {/if}

    <section class="block">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3>{$t('moach.tools.own.title')}</h3>
        {#if !formOpen && data.available}
          <button type="button" class="pill" onclick={() => openForm()}>+ {$t('moach.tools.own.add')}</button>
        {/if}
      </div>
      <p class="muted">{$t('moach.tools.own.explain')}</p>
      {#each own as tool (tool.key)}
        <div class="card row">
          {@render row(tool.key, tool.name, tool.description, true)}
          <div class="flex w-full flex-wrap items-center gap-3">
            <bdi class="muted" dir="ltr">{new URL(tool.page).hostname}</bdi>
            {#if isNew(tool.key)}<span class="muted">{$t('moach.tools.own.notYet')}</span>{/if}
            {#if tool.on}<a class="link" href="/moach/{data.projectId}/x/{tool.key}">{$t('moach.tools.own.open')}</a>{/if}
            {#if data.available && !onTable.has(tool.key)}
              <button type="button" class="link" onclick={() => openForm(tool)}>{$t('moach.tools.own.edit')}</button>
            {/if}
          </div>
        </div>
      {/each}
      {#if formOpen}
        <form class="card" onsubmit={keepOwn}>
          <label>
            {$t('moach.tools.own.name')}
            <input dir="auto" bind:value={form.name} maxlength="60" required />
          </label>
          <label>
            {$t('moach.tools.own.description')}
            <input dir="auto" bind:value={form.description} maxlength="200" />
          </label>
          <label>
            {$t('moach.tools.own.page')}
            <input type="url" dir="ltr" bind:value={form.page} placeholder="https://" maxlength="1000" required />
          </label>
          <label>
            {$t('moach.tools.own.door')}
            <select bind:value={form.door}>
              <option value="">{$t('moach.tools.own.noDoor')}</option>
              {#each PLUGIN_DOORS as door (door)}<option value={door}>{$t(`moach.nav.door.${door}`)}</option>{/each}
            </select>
          </label>
          <p class="muted">{$t('moach.tools.own.safety')}</p>
          {#if problem}<p class="notice" role="alert">{problem}</p>{/if}
          <div class="flex flex-wrap gap-2">
            <button type="submit" class="pill gold">{$t('moach.tools.own.keep')}</button>
            <button type="button" class="pill" onclick={() => (formOpen = false)}>{$t('moach.tools.cancel')}</button>
          </div>
        </form>
      {/if}
      {#if full}<p class="notice" role="alert">{$t('moach.tools.own.full', { count: MAX_CUSTOM_TOOLS })}</p>{/if}
    </section>

    <section class="block">
      <h3>{$t('moach.tools.builtin')}</h3>
      <p class="muted">{$t('moach.tools.commitmentsStay')}</p>
      {#each INCLUDED_PLUGINS as plugin (plugin.key)}
        <div class="card row">
          {@render row(plugin.key, $t(`moach.layout.${plugin.tools[0]}`), $t(`moach.nav.desc.${plugin.tools[0]}`), false)}
        </div>
      {/each}
    </section>

    <section class="block">
      <h3>{$t('moach.tools.core')}</h3>
      <p class="muted">{$t('moach.tools.coreExplain')}</p>
      <p>{CORE_TOOLS.map((tool) => $t(`moach.layout.${tool}`)).join(' · ')}</p>
    </section>

    {#if changes.length}
      <div class="tray" role="region" aria-label={$t('moach.tools.yourChanges')}>
        <p class="font-bold">{$t('moach.tools.yourChanges')}</p>
        <ul class="list-disc ps-5">
          {#each changes as c (c.key)}<li dir="auto">{describeChange($t, c, set)}</li>{/each}
        </ul>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="pill gold" disabled={sending || full} onclick={send}>
            {solo ? $t('moach.tools.apply') : $t('moach.tools.propose')}
          </button>
          <button type="button" class="pill" disabled={sending} onclick={() => (staged = {})}>{$t('moach.tools.cancel')}</button>
        </div>
      </div>
    {/if}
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
    background: var(--surface-2);
    color: var(--surface-ink);
    box-shadow: inset 0 0 0 1px var(--surface-line);
    font-weight: 700;
    font-size: 0.9rem;
  }
  .pill.gold {
    background: var(--gold);
    color: #1a1408;
    box-shadow: none;
  }
  .pill:disabled,
  .switch:disabled {
    opacity: 0.6;
  }
  .link {
    font-size: 0.9rem;
    font-weight: 700;
    text-decoration: underline;
  }
  .switch {
    flex: none;
    width: 2.9rem;
    height: 1.6rem;
    padding: 0.2rem;
    border-radius: 9999px;
    background: var(--surface);
    box-shadow: inset 0 0 0 1px var(--surface-muted);
    transition: background 0.15s;
  }
  .switch span {
    display: block;
    width: 1.2rem;
    height: 1.2rem;
    border-radius: 9999px;
    background: var(--surface-muted);
    transition: margin-inline-start 0.15s;
  }
  .switch[aria-checked='true'] {
    background: var(--gold);
  }
  .switch[aria-checked='true'] span {
    margin-inline-start: 1.3rem;
    background: #1a1408;
  }
  .pill:focus-visible,
  .switch:focus-visible,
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
  .tray {
    position: sticky;
    bottom: calc(var(--foot-now) + 1rem);
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    padding: 0.9rem;
    border-radius: 0.75rem;
    background: var(--surface);
    border: 2px solid var(--gold);
    box-shadow: 0 8px 24px rgb(0 0 0 / 0.25);
  }
</style>
