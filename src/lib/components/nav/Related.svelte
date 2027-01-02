<!--
  "Related": the one section, at the end of an item's own page, that leads on from it
  (docs/inprogress/PLAN_TWO_SIDES.md §5.3). Buying and selling meet here: what one member
  bought is the work of another.

  Up to five rows, in one order on every page: where it came from, who does it, what is
  left, where it is talked about, the money. What the page already shows is left out by
  the page that mounts this.
-->
<script module lang="ts">
  export type RelatedKey =
    | 'from' | 'who' | 'seller' | 'product' | 'rikma' | 'missions' | 'soldIn' | 'left' | 'clock'
    | 'hours' | 'came' | 'bought' | 'sold' | 'similar' | 'ready' | 'doers';
  export interface RelatedRow {
    /** What the thing is to this page: `nav.related.<key>`. */
    key: RelatedKey;
    /** Where it leads. */
    href: string;
    /** What is there: a name, or the name of the page. */
    name: string;
  }
</script>

<script lang="ts">
  import { t } from '$lib/translations';

  /** A row whose thing does not exist here may be passed as null. */
  let { rows }: { rows: (RelatedRow | null | false | undefined)[] } = $props();

  const shown = $derived(rows.filter((r): r is RelatedRow => !!r && !!r.name).slice(0, 5));
  const id = $props.id();
</script>

{#if shown.length}
  <section class="related" aria-labelledby={id}>
    <h2 {id}>{$t('nav.ui.related')}</h2>
    <ul>
      {#each shown as row (row.key)}
        <li>
          <a href={row.href}>
            <span class="what">{$t(`nav.related.${row.key}`)}</span>
            <strong dir="auto">{row.name}</strong>
            <span class="on" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5-7 7 7 7" /></svg>
            </span>
          </a>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  /* Personal: the site's own jewel, in gold and a little pink. */
  .related {
    --title: var(--body-font);
    --head: #eee8aa;
    --what: #b9ad9b;
    --name: #f3ece0;
    --rule: rgba(238, 232, 170, 0.14);
    position: relative;
    margin-block: 28px 8px;
    padding: 14px 16px 8px;
    border: 1.5px solid rgba(238, 232, 170, 0.45);
    border-radius: 20px;
    background: linear-gradient(180deg, rgba(238, 232, 170, 0.08), transparent 40%), #141110;
    color: var(--name);
    text-align: start;
  }
  .related::before,
  .related::after {
    content: '';
    position: absolute;
    top: -7px;
    width: 13px;
    height: 13px;
    border-radius: 2px;
    transform: rotate(45deg);
  }
  .related::before {
    inset-inline-start: 26px;
    background: linear-gradient(135deg, #fff0b0, #aa771c);
    box-shadow: 0 0 12px rgba(238, 200, 90, 0.7);
  }
  .related::after {
    inset-inline-end: 26px;
    background: linear-gradient(135deg, #ff7ab8, #b80069);
    box-shadow: 0 0 12px rgba(255, 77, 158, 0.7);
  }
  :global(html.personal:is(:lang(he), :lang(en), :lang(es), :lang(fr))) .related {
    --title: 'Sababa', 'David', serif;
  }

  h2 {
    margin: 0 0 2px;
    background: none;
    color: var(--head);
    font: 700 23px/1.1 var(--title);
    text-align: start;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    background: none;
  }
  li {
    margin: 0;
    background: none;
  }
  li + li {
    border-top: 1px solid var(--rule);
  }
  a {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    padding-block: 5px;
    background: none;
    color: var(--name);
    text-decoration: none;
  }
  .what {
    flex: none;
    width: min(8.5rem, 38%);
    color: var(--what);
    font-size: 15px;
    line-height: 1.25;
  }
  strong {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: inherit;
    font-size: 17px;
    font-weight: 700;
    line-height: 1.3;
    text-overflow: ellipsis;
    text-align: start;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
  .on {
    flex: none;
    display: flex;
    color: var(--head);
    transition: translate 0.15s;
  }
  .on:dir(ltr) svg {
    transform: scaleX(-1);
  }
  a:hover .on,
  a:focus-visible .on {
    translate: -3px;
  }
  a:hover .on:dir(ltr),
  a:focus-visible .on:dir(ltr) {
    translate: 3px;
  }

  /* Business: one flat box, quiet labels, and names that look like links. */
  :global(html.business) .related {
    --head: #7a5a06;
    --what: #7a5a06;
    --name: #221f28;
    padding: 11px 16px 7px;
    border: 0;
    border-radius: 14px;
    background: #f5eacb;
  }
  :global(html.business.dark) .related {
    --head: #a3b3c9;
    --what: #a3b3c9;
    --name: #e8eef7;
    background: #16233a;
  }
  :global(html.business) .related::before,
  :global(html.business) .related::after,
  :global(html.business) .on {
    display: none;
  }
  :global(html.business) h2 {
    font-size: 18px;
    line-height: 1.3;
  }
  :global(html.business) li + li {
    border-top: 0;
  }
  :global(html.business) .what {
    font-size: 16px;
  }
  :global(html.business) strong {
    text-decoration: underline 1.5px rgb(var(--barbi-pink-rgb) / 0.5);
    text-underline-offset: 4px;
  }

  /* On a phone two round buttons float over the page's last rows: these links stay clear of them. */
  @media (max-width: 640px) {
    .related {
      margin-bottom: 56px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .on {
      transition: none;
    }
  }
</style>
