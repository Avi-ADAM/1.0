<!-- One item: what it is, where it went up, and how each post does over time. -->
<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { toast } from 'svelte-sonner';
  import { t } from '$lib/translations';
  import { isPluginOn } from '$lib/plugins/toolset';
  import { deleteRecord, saveRecords } from '$lib/plugins/hosted/client';
  import { ITEM_TYPES, STATUSES, newId, type Item } from '$lib/plugins/hosted/promo/model';
  import { PROMO_KEY } from '$lib/plugins/hosted/promo/plugin';
  import PostCard from '$lib/components/promo/PostCard.svelte';
  import NewPost from '$lib/components/promo/NewPost.svelte';
  import Approval from '$lib/components/promo/Approval.svelte';
  import TaggedLink from '$lib/components/promo/TaggedLink.svelte';

  let { data } = $props();
  let base = $derived(`/moach/${data.projectId}/promo`);
  let itemId = $derived(page.params.itemId!);
  let isNew = $derived(itemId === 'new');
  let item = $derived(data.promo.items.find((i) => i.id === itemId));
  let pubs = $derived(data.promo.pubs.filter((p) => p.item === itemId));
  let on = $derived(isPluginOn(data.toolset, PROMO_KEY));

  const blank = { title: '', type: 'short', status: 'idea' } as Omit<Item, 'id'>;
  // What this item says. Only a change of the item itself starts the form over: numbers
  // an agent saves meanwhile must not wipe what a member is typing.
  let stored = $derived(JSON.stringify(item ?? null));
  let form = $derived.by(() => {
    const now = $state<Omit<Item, 'id'>>({ ...blank, ...JSON.parse(stored) });
    return now;
  });
  let busy = $state(false);

  /** Keeps what the form says. The item as saved, or null when it was not. */
  async function keep(): Promise<Item | null> {
    if (busy || !form.title.trim()) return null;
    busy = true;
    const record: Item = { ...item, ...form, id: item?.id ?? newId('i'), createdAt: item?.createdAt ?? new Date().toISOString() };
    const res = await saveRecords(data.projectId, PROMO_KEY, [{ kind: 'item', data: record }]);
    busy = false;
    if (res.success) return record;
    toast.error($t('promo.saveFailed'));
    return null;
  }

  async function save(e: SubmitEvent) {
    e.preventDefault();
    const saved = await keep();
    if (!saved) return;
    toast.success($t('promo.saved'));
    if (isNew) await goto(`${base}/item/${encodeURIComponent(saved.id)}`, { replaceState: true });
  }

  async function remove() {
    if (busy || !item || !confirm($t('promo.item.confirmDelete'))) return;
    busy = true;
    const res = await deleteRecord(data.projectId, PROMO_KEY, 'item', item.id);
    busy = false;
    if (res.success) await goto(`${base}/items`);
    else toast.error($t('promo.saveFailed'));
  }
</script>

<svelte:head><title>{item?.title ?? $t('promo.newItem')} · {$t('promo.title')}</title></svelte:head>

{#if !item && !isNew}
  <p>{$t('promo.item.missing')} <a class="link" href="{base}/items">{$t('promo.tab.items')}</a></p>
{:else}
  <div class="grid items-start gap-8 lg:grid-cols-[1fr_1.2fr]">
    <form class="flex flex-col gap-4" onsubmit={save}>
      <h2 class="text-xl font-extrabold">{$t(isNew ? 'promo.newItem' : 'promo.item.details')}</h2>
      <fieldset class="flex flex-col gap-4" disabled={!on || busy}>
        <label class="field">{$t('promo.field.title')}<input dir="auto" required maxlength="200" bind:value={form.title} /></label>
        <div class="grid grid-cols-2 gap-4">
          <label class="field"
            >{$t('promo.field.type')}
            <select bind:value={form.type}>{#each ITEM_TYPES as v (v)}<option value={v}>{$t(`promo.type.${v}`)}</option>{/each}</select>
          </label>
          <label class="field"
            >{$t('promo.field.status')}
            <select bind:value={form.status}>{#each STATUSES as v (v)}<option value={v}>{$t(`promo.status.${v}`)}</option>{/each}</select>
          </label>
          <label class="field">{$t('promo.field.plannedOn')}<input type="date" bind:value={form.plannedOn} /></label>
          <label class="field">{$t('promo.field.owner')}<input dir="auto" maxlength="80" bind:value={form.owner} /></label>
        </div>
        <label class="field">{$t('promo.field.hook')}<input dir="auto" maxlength="300" bind:value={form.hook} /></label>
        <label class="field">{$t('promo.field.script')}<textarea dir="auto" rows="6" maxlength="5000" bind:value={form.script}></textarea></label>
        <details>
          <summary class="cursor-pointer font-bold">{$t('promo.item.more')}</summary>
          <div class="mt-3 flex flex-col gap-4">
            <label class="field">{$t('promo.field.campaign')}<input dir="auto" maxlength="80" bind:value={form.campaign} /></label>
            <label class="field">{$t('promo.field.audience')}<input dir="auto" maxlength="200" bind:value={form.audience} /></label>
            <label class="field">{$t('promo.field.lang')}<input dir="ltr" maxlength="10" placeholder="he" bind:value={form.lang} /></label>
            <label class="field">{$t('promo.field.notes')}<textarea dir="auto" rows="3" maxlength="1500" bind:value={form.notes}></textarea></label>
          </div>
        </details>
      </fieldset>
      {#if on}
        <div class="flex flex-wrap items-center gap-4">
          <button type="submit" class="btn gold" disabled={busy}>{$t(isNew ? 'promo.item.create' : 'promo.save')}</button>
          {#if item}<button type="button" class="link text-surfaceMuted" disabled={busy} onclick={remove}>{$t('promo.delete')}</button>{/if}
        </div>
      {/if}
      {#if item}
        <Approval projectId={data.projectId} {item} decision={data.decisions[item.id]} canAsk={on && data.canDecide} save={keep} />
      {/if}
    </form>

    {#if item}
      <section id="posts" class="flex scroll-mt-6 flex-col gap-4">
        <h2 class="text-xl font-extrabold">{$t('promo.item.posts')}</h2>
        {#each pubs as pub (pub.id)}
          <PostCard projectId={data.projectId} {pub} snaps={data.promo.snaps} canEdit={on} />
        {:else}
          <p>{$t('promo.item.noPosts')}</p>
        {/each}
        {#if on}
          <NewPost projectId={data.projectId} {item} have={data.promo} />
          <TaggedLink {item} />
        {/if}
      </section>
    {/if}
  </div>
{/if}
