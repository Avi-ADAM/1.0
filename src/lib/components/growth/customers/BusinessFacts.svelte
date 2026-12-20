<script lang="ts">
  import { t } from '$lib/translations';
  import type { Prospect } from '$lib/growth/types';
  import ProspectForm from '../ProspectForm.svelte';
  import SourceBadge from '../SourceBadge.svelte';

  /**
   * The business at a glance: how to reach it and where it is, each fact in a
   * tile of its own with where it came from, and the ones a member copies or
   * opens one tap away. Editing opens the full form in place.
   */
  let { prospect, rikmaId }: { prospect: Prospect; rikmaId: string } = $props();

  let editing = $state(false);
  let copied = $state<string | null>(null);

  let place = $derived([prospect.city, prospect.region, prospect.country].filter(Boolean).join(', '));
  let any = $derived(
    !!(prospect.website || prospect.email || prospect.phone || place || prospect.category || prospect.size || prospect.services.length || prospect.notes)
  );

  async function copy(field: 'email' | 'phone', value: string) {
    try {
      await navigator.clipboard.writeText(value);
      copied = field;
      setTimeout(() => (copied = null), 2000);
    } catch {
      copied = null;
    }
  }
</script>

<section class="sh-card gr-card" aria-labelledby="gr-facts-h">
  <div class="gr-between">
    <h2 id="gr-facts-h">{$t('growth.customers.record')}</h2>
    {#if !editing}<button class="sh-btn sh-btn-quiet" onclick={() => (editing = true)}>{$t('growth.profile.edit')}</button>{/if}
  </div>

  {#if editing}
    <ProspectForm {prospect} {rikmaId} ondone={() => (editing = false)} />
  {:else if !any}
    <p class="gr-muted">{$t('growth.customers.facts.empty')}</p>
  {:else}
    <div class="tiles">
      {#if prospect.website}
        <div class="tile">
          <span class="lbl">{$t('growth.form.website')}</span>
          <a class="val gr-link" href={prospect.website} target="_blank" rel="noopener noreferrer nofollow" dir="ltr">{prospect.website}</a>
          <SourceBadge source={prospect.fieldSources.website} />
        </div>
      {/if}
      {#each ['email', 'phone'] as const as f (f)}
        {#if prospect[f]}
          <div class="tile">
            <span class="lbl">{$t(`growth.form.${f}`)}</span>
            <div class="gr-between">
              <span class="val" dir="ltr">{prospect[f]}</span>
              <button
                class="copy"
                aria-label={$t('growth.customers.facts.copyOf', { field: $t(`growth.form.${f}`) })}
                onclick={() => copy(f, prospect[f]!)}
              >
                {copied === f ? $t('growth.customers.facts.copied') : $t('growth.customers.facts.copy')}
              </button>
            </div>
            <SourceBadge source={prospect.fieldSources[f]} />
          </div>
        {/if}
      {/each}
      {#if place}
        <div class="tile">
          <span class="lbl">{$t('growth.customers.facts.place')}</span>
          <span class="val" dir="auto">{place}</span>
          <SourceBadge source={prospect.fieldSources.city ?? prospect.fieldSources.region ?? prospect.fieldSources.country} />
        </div>
      {/if}
      {#each ['category', 'size'] as const as f (f)}
        {#if prospect[f]}
          <div class="tile">
            <span class="lbl">{$t(`growth.form.${f}`)}</span>
            <span class="val" dir="auto">{prospect[f]}</span>
            <SourceBadge source={prospect.fieldSources[f]} />
          </div>
        {/if}
      {/each}
    </div>

    {#if prospect.services.length}
      <div class="gr-row">
        <span class="lbl">{$t('growth.form.services')}</span>
        {#each prospect.services as s (s)}<span class="sh-chip sh-chip-muted" dir="auto">{s}</span>{/each}
      </div>
    {/if}
    {#if prospect.notes}
      <p class="notes"><span class="lbl">{$t('growth.form.notes')}</span> <span dir="auto">{prospect.notes}</span></p>
    {/if}
  {/if}
</section>

<style>
  .tiles {
    display: grid;
    gap: 10px;
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  }
  .tile {
    display: grid;
    gap: 4px;
    align-content: start;
    padding: 12px 14px;
    border-radius: var(--sh-radius);
    background: var(--sh-card-2);
    border: 1px solid var(--sh-line);
    min-width: 0;
  }
  .lbl {
    font-size: 12px;
    font-weight: 700;
    color: var(--sh-muted);
  }
  .val {
    font-size: 15px;
    color: var(--sh-ink);
    overflow-wrap: anywhere;
  }
  .tile .gr-link {
    font-size: 15px;
  }
  .copy {
    background: none;
    border: 0;
    padding: 0 4px;
    min-height: 32px;
    color: var(--sh-gold);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .notes {
    margin: 0;
    font-size: 14px;
    color: var(--sh-ink);
  }
</style>
