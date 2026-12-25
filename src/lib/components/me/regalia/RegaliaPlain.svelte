<script>
  /**
   * RegaliaPlain — the centre of `/me` in the business theme: the photo, the
   * name and the same figures as the personal theme's crown (`Regalia.svelte`),
   * all at once and with nothing around them.
   */
  import { TourItem } from 'svelte-tour';
  import { t } from '$lib/translations';

  /**
   * @typedef {import('$lib/me/regalia.js').Figure & { caption: string }} Shown
   * @typedef {Object} Props
   * @property {string} [name]
   * @property {string} photo
   * @property {Shown[]} figures
   * @property {boolean} [ready]
   * @property {import('svelte').Snippet} [actions]
   * @property {import('svelte').Snippet} [month] - the way to "my month", under the figures
   */

  /** @type {Props} */
  let { name = '', photo, figures, ready = false, actions, month } = $props();

  let lit = $derived(figures.filter((f) => f.lines.length));
</script>

<section class="plain" aria-label={$t('me.crown.title')}>
  <img src={photo} alt="" width="96" height="96" />
  <h2 dir="auto" title={name}>{name}</h2>

  <TourItem message={$t('me.crown.tourPlain')}>
    {#if lit.length}
      <dl>
        {#each lit as f (f.key)}
          <div class:wide={f.key === 'money'}>
            <dt>{f.caption}</dt>
            <dd>
              {#snippet value()}{#each f.lines as line (line)}<bdi>{line}</bdi>{/each}{/snippet}
              {#if f.href}
                <a href={f.href} data-sveltekit-preload-data aria-label={`${f.caption}: ${f.lines.join(', ')}`}>{@render value()}</a>
              {:else}
                {@render value()}
              {/if}
            </dd>
          </div>
        {/each}
      </dl>
    {:else if ready}
      <p>{$t('me.crown.emptyPlain')}</p>
    {/if}
  </TourItem>

  {@render month?.()}

  <div class="actions">
    {@render actions?.()}
    <TourItem message={$t('pages.me.levtitle')}>
      <a class="lev" href="/lev" data-sveltekit-preload-data>{$t('pages.me.levtitle')}</a>
    </TourItem>
  </div>
</section>

<style>
  .plain {
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    text-align: center;
    color: var(--foreground);
  }
  img {
    width: 96px;
    height: 96px;
    border-radius: 50%;
    object-fit: cover;
    background: var(--muted);
    border: 1px solid var(--border);
  }
  h2 {
    margin: 0;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 1.25rem;
    font-weight: 600;
    line-height: 1.3;
  }
  dl {
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--card);
    overflow: hidden;
  }
  dl > div {
    /* Two in a row; an odd one out takes the whole of the last. */
    flex: 1 1 40%;
    display: flex;
    flex-direction: column-reverse;
    justify-content: flex-end;
    padding: 8px 12px;
    /* A hairline between cells, whichever of them are there. */
    box-shadow: 0 0 0 0.5px var(--border);
  }
  .wide {
    flex-basis: 100%;
  }
  dt {
    font-size: 0.75rem;
    line-height: 1.35;
    color: var(--muted-foreground);
  }
  dd {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 600;
    line-height: 1.35;
    font-variant-numeric: tabular-nums;
  }
  .wide dd {
    font-size: 1.5rem;
  }
  bdi {
    display: block;
  }
  a {
    display: block;
    color: inherit;
    text-decoration: none;
  }
  a:hover {
    color: var(--primary);
    text-decoration: underline;
  }
  p {
    margin: 0;
    font-size: 0.875rem;
    color: var(--muted-foreground);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 8px 12px;
  }
  .lev {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--primary);
  }
</style>
