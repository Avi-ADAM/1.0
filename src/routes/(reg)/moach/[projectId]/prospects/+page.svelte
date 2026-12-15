<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { t } from '$lib/translations';
  import { byAttention, CUSTOMER_VIEWS, customerCounts, inCustomerView, isCustomerView, type CustomerView } from '$lib/growth/customers';
  import { prospectHref } from '$lib/growth/labels';
  import type { ProspectSummary } from '$lib/growth/types';
  import CsvImport from '$lib/components/growth/CsvImport.svelte';
  import ProspectForm from '$lib/components/growth/ProspectForm.svelte';
  import StageChip from '$lib/components/growth/StageChip.svelte';
  import SearchRequest from '$lib/components/growth/customers/SearchRequest.svelte';

  let { data } = $props();
  let rikmaId = $derived(String(data.projectId));
  let projectName = $derived(data.projectBase?.projectName ?? `#${data.projectId}`);
  let rows = $derived<ProspectSummary[]>(data.prospects ?? []);
  // One "now" per render of the data, so the counts and the rows agree.
  let now = $derived.by(() => {
    void rows;
    return Date.now();
  });

  let asked = $derived(page.url.searchParams.get('view'));
  let view = $derived<CustomerView>(isCustomerView(asked) ? asked : 'all');
  let counts = $derived(customerCounts(rows, now));
  let q = $state('');
  let shown = $derived.by(() => {
    const needle = q.trim().toLowerCase();
    return byAttention(
      rows
        .filter((r) => inCustomerView(r, view, now))
        .filter((r) => !needle || [r.name, r.city, r.region, r.country, r.category, r.website].some((v) => v?.toLowerCase().includes(needle))),
      now
    );
  });

  function show(v: CustomerView) {
    const u = new URL(page.url);
    if (v === 'all') u.searchParams.delete('view');
    else u.searchParams.set('view', v);
    goto(u, { keepFocus: true, noScroll: true });
  }
</script>

{#snippet search()}
  <div class="gr-cols">
    <section class="sh-card gr-card" aria-labelledby="gr-connect-h">
      <h2 id="gr-connect-h">{$t('growth.customers.connect.title')}</h2>
      <p class="gr-muted">{$t('growth.customers.connect.body')}</p>
      <div class="gr-row">
        <a class="sh-btn sh-btn-outline" href="/me/settings/mcp#connector">{$t('growth.customers.connect.app')}</a>
        <a class="sh-btn sh-btn-quiet" href="/me/settings/mcp#claude-code">{$t('growth.customers.connect.code')}</a>
      </div>
    </section>
    <SearchRequest projectId={rikmaId} {projectName} />
  </div>
{/snippet}

<header>
  <h1 class="gr-title">{$t('growth.customers.title')}</h1>
  <p class="gr-sub">{$t('growth.customers.subtitle', { name: projectName })}</p>
</header>

{#if rows.length}
  <!-- The results are what a member comes for; the next search is one tap away. -->
  <details>
    <summary class="sh-section-label">{$t('growth.customers.ask.again')}</summary>
    {@render search()}
  </details>
{:else}
  {@render search()}
{/if}

<section class="sh-card gr-card" aria-label={$t('growth.customers.title')}>
  {#if !rows.length}
    <p class="sh-empty gr-muted">{$t('growth.customers.empty')}</p>
  {:else}
    <div class="sh-pills" role="group" aria-label={$t('growth.customers.step')}>
      {#each CUSTOMER_VIEWS as v (v)}
        <button class="sh-pill" aria-pressed={view === v} onclick={() => show(v)}>
          {$t(`growth.customers.view.${v}`)}
          <span class="sh-pill-count">{counts[v]}</span>
        </button>
      {/each}
    </div>
    <label class="sh-search">
      <input bind:value={q} placeholder={$t('growth.customers.search')} aria-label={$t('growth.customers.search')} />
    </label>

    {#if !shown.length}
      <p class="sh-empty gr-muted">{$t('growth.customers.noneHere')}</p>
    {:else}
      <div class="gr-table-wrap">
        <table class="gr-table">
          <thead>
            <tr>
              <th>{$t('growth.form.name')}</th>
              <th>{$t('growth.customers.step')}</th>
              <th class="wide">{$t('growth.pipeline.place')}</th>
              <th class="wide">{$t('growth.customers.contact')}</th>
              <th>{$t('growth.pipeline.followUp')}</th>
            </tr>
          </thead>
          <tbody>
            {#each shown as r (r.id)}
              <tr>
                <td>
                  <a href={prospectHref(r.id, rikmaId)}><strong dir="auto">{r.name}</strong></a>
                  {#if r.category}<div class="gr-muted gr-small"><span dir="auto">{r.category}</span></div>{/if}
                </td>
                <td><StageChip stage={r.stage} {rikmaId} /></td>
                <td class="wide">{[r.city, r.region, r.country].filter(Boolean).join(', ')}</td>
                <td class="gr-small wide">
                  {[r.hasEmail && $t('growth.channel.email'), r.hasPhone && $t('growth.channel.phone')].filter(Boolean).join(' · ') ||
                    $t('growth.customers.noContact')}
                </td>
                <td>
                  {#if r.followUpAt}
                    <span class:gr-error={Date.parse(r.followUpAt) <= now}>{new Date(r.followUpAt).toLocaleDateString()}</span>
                  {/if}
                  {#if r.nextAction}<div class="gr-muted gr-small"><span dir="auto">{r.nextAction}</span></div>{/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  {/if}
</section>

<details class="sh-card gr-card">
  <summary class="sh-section-label">{$t('growth.customers.add.title')}</summary>
  <div class="gr-cols">
    <ProspectForm {rikmaId} />
    <CsvImport {rikmaId} />
  </div>
</details>

<p class="gr-muted gr-small">{$t('growth.customers.rules')}</p>

<style>
  summary {
    cursor: pointer;
  }
  details[open] > summary {
    margin-bottom: 10px;
  }
  /* On a phone: who, which step, when to return. The rest is on the business's page. */
  @media (max-width: 640px) {
    .wide {
      display: none;
    }
  }
</style>
