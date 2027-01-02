<!--
  "All pages": the whole site in one place (docs/inprogress/PLAN_TWO_SIDES.md §4.3). Search, the last
  pages opened, the four sides, my rikmas by name, and under them everything else. A reader who is
  not a member sees the public pages alone.
-->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { browser } from '$app/env';
  import { t } from '$lib/translations';
  import { isMobileBuild } from '$lib/platform';
  import { isOurDesktopApp } from '$lib/download/store.js';
  import { meetingsAppUrl } from '$lib/meetings/goldenMeeting.js';
  import { mode, setMode, setTheme, theme, themeMeta, MODES, THEMES } from '$lib/stores/theme';
  import LangSwitch from '$lib/components/onboard/LangSwitch.svelte';
  import { findPages, pageKey, pagesFor, roomKey, sideKey, sidesFor, type Place, type Room } from '$lib/nav/siteMap';
  import { nav } from '$lib/nav/state.svelte';
  import NavIcon from './NavIcon.svelte';
  import RikmaFace from './RikmaFace.svelte';
  import Stone from './Stone.svelte';

  let { member, place, loginHref }: { member: boolean; place: Place | null; loginHref: string } = $props();

  const sides = $derived(sidesFor(member));
  // Inside our own apps there is nothing to install.
  const inApp = browser && (isMobileBuild || isOurDesktopApp(navigator.userAgent));
  const pages = $derived(pagesFor(member).filter((p) => !(inApp && p.id === 'app')));
  const views = $derived(pages.filter((p) => p.shelf === 'view'));
  const about = $derived(pages.filter((p) => p.shelf === 'about'));
  const rikmas = $derived(nav.rikmas ?? []);
  const rikmaHref = (id: string | number) => `/moach/${id}`;
  const recent = $derived(nav.recent.filter((r) => !rikmas.some((k) => rikmaHref(k.id) === r.href)).slice(0, 5));
  const roomHref = (r: Room) => (r.id === 'login' ? loginHref : r.href);

  /** Older names a page is still looked for by, where there are any. */
  const also = (id: string) => {
    const key = `nav.also.${id}`;
    const words = $t(key);
    return words === key ? '' : words;
  };
  let query = $state('');
  const everything = $derived([
    ...sides.flatMap((s) => s.rooms.map((r) => ({ href: roomHref(r), name: $t(roomKey(r.id)), also: also(r.id) }))),
    ...rikmas.map((r) => ({ href: rikmaHref(r.id), name: r.projectName })),
    ...pages.map((p) => ({ href: p.href, name: $t(pageKey(p.id)), also: also(p.id) })),
    ...recent
  ]);
  const found = $derived(findPages(query, everything).slice(0, 12));

  let field = $state<HTMLInputElement>();
  let results = $state<HTMLElement>();
  // With a keyboard at hand the search is ready to type in. On a phone it would only bring the
  // on-screen keyboard up over half of the pages.
  onMount(() => {
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) void tick().then(() => field?.focus());
  });
  function onkeydown(e: KeyboardEvent) {
    const first = results?.querySelector('a');
    if (!first) return;
    if (e.key === 'Enter') first.click();
    else if (e.key === 'ArrowDown') first.focus();
    else return;
    e.preventDefault();
  }

  let look = $state(false);
  const themes = ['personal', 'business'] as const;
  const modes = ['light', 'dark', 'system'] as const;
</script>

<label class="search">
  <NavIcon name="search" size={22} />
  <input
    type="search"
    bind:this={field}
    bind:value={query}
    placeholder={$t('nav.ui.where')}
    aria-label={$t('nav.ui.search')}
    autocomplete="off"
    enterkeyhint="go"
    {onkeydown}
  />
</label>

{#if query.trim()}
  <div class="found" bind:this={results} role="status">
    {#each found as f (f.href + f.name)}
      <a href={f.href} dir="auto">{f.name}</a>
    {:else}
      <p>{$t('nav.ui.nothing')}</p>
    {/each}
  </div>
{:else}
  {#if recent.length}
    <div class="recent">
      <h3>{$t('nav.ui.recent')}</h3>
      {#each recent as r (r.href)}<a href={r.href} dir="auto">{r.name}</a>{/each}
    </div>
  {/if}

  <div class="sides">
    {#each sides as s (s.id)}
      <section>
        <h3>
          <a href={roomHref(s.rooms[0])}><Stone side={s.id} icon /><span>{$t(sideKey(s.id))}</span></a>
        </h3>
        <div class="rooms">
          {#each s.rooms as r (r.id)}
            <a
              href={roomHref(r)}
              class:same={r.id === 'home'}
              aria-current={r.id === place?.room ? 'page' : undefined}>{$t(roomKey(r.id))}</a
            >
          {/each}
        </div>
      </section>
    {/each}
  </div>

  {#if rikmas.length}
    <section class="mine">
      <h3>{$t('nav.ui.myRikmas')}</h3>
      <div>
        {#each rikmas as r (r.id)}
          <a href={rikmaHref(r.id)}><RikmaFace name={r.projectName} pic={r.profilePic} /><span dir="auto">{r.projectName}</span></a>
        {/each}
      </div>
    </section>
  {/if}

  <div class="foot">
    <a href="/guid"><NavIcon name="guide" size={20} />{$t('nav.page.guide')}</a>
    <button type="button" aria-expanded={look} onclick={() => (look = !look)}>
      <NavIcon name="look" size={20} />{$t('nav.ui.look')}
    </button>
    {#if member}
      <a href={meetingsAppUrl()} target="_blank" rel="noopener" aria-label="{$t('nav.ui.meetings')}, {$t('nav.ui.elsewhere')}">
        <NavIcon name="meet" size={20} />{$t('nav.ui.meetings')}<NavIcon name="out" size={15} />
      </a>
    {/if}
  </div>

  {#if look}
    <div class="look">
      <LangSwitch inline />
      <div class="choices">
        {#each themes as name (name)}
          <button type="button" aria-pressed={$theme === name} onclick={() => setTheme(THEMES[name])}>
            {$t(themeMeta[name].labelKey)}
          </button>
        {/each}
      </div>
      <div class="choices">
        {#each modes as name (name)}
          <button type="button" aria-pressed={$mode === name} onclick={() => setMode(MODES[name])}>
            {$t(`ui.appearance.mode_${name}`)}
          </button>
        {/each}
      </div>
    </div>
  {/if}

  {#each [{ key: 'nav.ui.morePages', list: views }, { key: 'nav.ui.moreAbout', list: about }] as shelf (shelf.key)}
    <details>
      <summary>{$t(shelf.key)}<NavIcon name="down" size={18} /></summary>
      <div class="rooms">
        {#each shelf.list as p (p.id)}<a href={p.href}>{$t(pageKey(p.id))}</a>{/each}
      </div>
    </details>
  {/each}
{/if}

<style>
  a {
    color: inherit;
    text-decoration: none;
  }
  h3 {
    margin: 0;
    font-family: var(--nv-title);
    font-size: 20px;
    font-weight: 700;
    line-height: 1.1;
    color: var(--nv-hot);
  }
  :global(html.personal.dark) h3 {
    color: #eee8aa;
  }

  .search {
    flex: none;
    height: 50px;
    padding-inline: 16px;
    display: flex;
    align-items: center;
    gap: 10px;
    border: 1.5px solid var(--nv-line);
    border-radius: 25px;
    background: var(--nv-field);
    color: var(--nv-mute);
  }
  .search:focus-within {
    border-color: var(--nv-hot);
  }
  input {
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0;
    border: 0;
    outline: none;
    box-shadow: none;
    background: transparent;
    color: var(--nv-sheet-ink);
    font: inherit;
    font-size: 18px;
  }
  input::placeholder {
    color: var(--nv-mute);
    opacity: 1;
  }

  .found {
    display: flex;
    flex-direction: column;
  }
  .found a {
    min-height: 46px;
    padding-inline: 12px;
    display: flex;
    align-items: center;
    border-bottom: 1px solid var(--nv-line);
  }
  .found a:is(:hover, :focus-visible) {
    color: var(--nv-hot);
  }
  .found p {
    margin: 12px;
    color: var(--nv-mute);
  }

  .recent {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 14px;
    margin-block: -6px;
  }
  .recent h3 {
    font-family: inherit;
    font-size: 15.5px;
    font-weight: 400;
    color: var(--nv-mute);
  }
  .recent a {
    max-width: 11rem;
    min-height: 44px;
    line-height: 44px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 16.5px;
    color: var(--nv-hot);
  }
  .recent a:is(:link, :hover) {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
  }

  .sides {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .sides section {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }
  .sides h3 {
    flex: none;
    width: 62px;
  }
  .sides h3 a {
    min-height: 44px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
  }
  .rooms {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .rooms a,
  .choices button {
    min-height: 44px;
    padding-inline: 12px;
    display: inline-flex;
    align-items: center;
    border: 1px solid var(--nv-line);
    border-radius: 22px;
    font-size: 16.5px;
    white-space: nowrap;
  }
  .rooms a:hover,
  .choices button:hover {
    border-color: var(--nv-hot);
  }
  .rooms [aria-current],
  .choices [aria-pressed='true'] {
    border-color: transparent;
    background: var(--plate);
    color: var(--plate-ink);
    font-weight: 700;
  }

  .mine {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding-top: 14px;
    border-top: 1px solid var(--nv-line);
  }
  .mine div {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
    gap: 8px 10px;
  }
  .mine a {
    min-height: 52px;
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: 16.5px;
    font-weight: 700;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }

  .foot {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 12px;
    padding-top: 6px;
    border-top: 1px solid var(--nv-line);
  }
  .foot > * {
    min-height: 44px;
    padding: 0;
    border: 0;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: none;
    color: var(--nv-mute);
    font: inherit;
    font-size: 16px;
    white-space: nowrap;
    cursor: pointer;
  }
  .foot > *:hover {
    color: var(--nv-hot);
  }

  .look {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .choices button {
    background: none;
    color: inherit;
    font: inherit;
    font-size: 16px;
    cursor: pointer;
  }

  details {
    margin-top: -10px;
  }
  summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--nv-mute);
    font-size: 16px;
    list-style: none;
    cursor: pointer;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary :global(svg) {
    transition: transform 0.2s ease;
  }
  details[open] summary :global(svg) {
    transform: rotate(180deg);
  }
  details .rooms {
    padding-block: 2px 8px;
  }

  /* ── Business: two columns of plain lines ── */
  :global(html.business) h3 {
    font-size: 18px;
    line-height: 1.3;
    color: inherit;
  }
  :global(html.business) .recent h3 {
    font-size: 15.5px;
    color: var(--nv-mute);
  }
  :global(html.business) .search {
    height: 46px;
    border-width: 1px;
    border-radius: 14px;
  }
  :global(html.business) .sides {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 16px;
  }
  :global(html.business) .sides section {
    display: block;
  }
  :global(html.business) .sides h3 {
    width: auto;
    border-bottom: 1px solid var(--nv-line);
  }
  :global(html.business) .sides h3 a {
    min-height: 40px;
    flex-direction: row;
    justify-content: flex-start;
    gap: 7px;
    color: var(--nv-hot);
  }
  :global(html.business) .sides .rooms {
    display: block;
  }
  :global(html.business) .sides .rooms a {
    width: 100%;
    padding-inline: 0;
    border: 0;
    border-radius: 0;
    border-bottom: 1px solid var(--nv-line);
  }
  :global(html.business) .sides .rooms a:last-child {
    border-bottom: 0;
  }
  :global(html.business) .sides .rooms .same {
    display: none;
  }
  :global(html.business) .sides .rooms [aria-current] {
    color: var(--nv-hot);
  }
  :global(html.business) .mine {
    align-items: stretch;
  }
  :global(html.business) details .rooms a,
  :global(html.business) .choices button {
    background: var(--nv-card);
  }
  :global(html.business) .choices [aria-pressed='true'] {
    border-color: var(--nv-hot);
    background: var(--nv-soft);
    color: var(--nv-hot);
  }
  @media (prefers-reduced-motion: reduce) {
    summary :global(svg) {
      transition: none;
    }
  }
</style>
