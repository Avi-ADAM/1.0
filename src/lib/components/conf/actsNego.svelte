<script lang="ts">
  /**
   * The checklist of a mission. A task that is new here carries a `temp_` id, which is
   * how the form tells it from one that already exists; one that was rewritten becomes
   * new too, since the existing row is kept only by its id.
   */
  import { t, locale } from '$lib/translations';
  import { intlOf } from '$lib/i18n/locales.js';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import NegoField from '$lib/components/nego/NegoField.svelte';
  import { sameTerm, termTime } from '$lib/nego/versions';

  type Act = { id: string; attributes: Record<string, any> };
  type Props = {
    /** The version on the table: rows, or `{ data: rows }`. */
    acts?: any;
    actsb?: any[];
    lebel?: string;
  };
  let { acts = null, actsb = $bindable([]), lebel = '' }: Props = $props();

  const table = $derived<Act[]>(Array.isArray(acts) ? acts : (acts?.data ?? []));
  const gone = $derived(table.filter((a) => !actsb.some((b) => b.id === a.id || b.from === a.id)));
  const changed = $derived(!sameTerm('acts', table, actsb));

  /** The row being written: an index, 'new', or nothing. */
  let editing = $state<number | 'new' | null>(null);
  let form = $state({ shem: '', des: '', link: '', dateS: '', dateF: '' });

  /** What a `datetime-local` input shows for a stored moment. */
  const local = (v: unknown) => {
    const at = termTime(v);
    if (at == null) return '';
    const d = new Date(at);
    return new Date(at - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  };
  const say = (v: unknown) =>
    new Date(termTime(v) ?? 0).toLocaleString(intlOf($locale), { dateStyle: 'medium', timeStyle: 'short' });

  function start(at: number | 'new') {
    const a = at === 'new' ? {} : actsb[at].attributes;
    form = { shem: a.shem ?? '', des: a.des ?? '', link: a.link ?? '', dateS: local(a.dateS), dateF: local(a.dateF) };
    editing = at;
  }
  function save() {
    if (!form.shem.trim() || editing === null) return;
    const old = editing === 'new' ? null : actsb[editing];
    const attributes = {
      ...(old?.attributes ?? {}),
      shem: form.shem.trim(),
      des: form.des.trim() || null,
      link: form.link.trim() || null,
      dateS: form.dateS || null,
      dateF: form.dateF || null
    };
    if (old && sameTerm('acts', [old], [{ attributes }])) {
      editing = null;
      return;
    }
    const row = { id: `temp_${Date.now()}`, from: old?.from ?? old?.id, attributes };
    actsb = old ? actsb.map((a, i) => (i === editing ? row : a)) : [...actsb, row];
    editing = null;
  }
</script>

{#snippet writer()}
  <div class="writer">
    <input class="nego-input" dir="auto" bind:value={form.shem} placeholder={$t('nego.acts.taskNamePh')} aria-label={$t('nego.acts.taskName')} />
    <textarea class="nego-input" rows="2" dir="auto" bind:value={form.des} placeholder={$t('nego.acts.taskDescPh')} aria-label={$t('nego.acts.description')}></textarea>
    <input class="nego-input" type="url" dir="ltr" bind:value={form.link} placeholder="https://" aria-label={$t('nego.acts.link')} />
    <label>{$t('nego.acts.startDateTime')}<input class="nego-input" type="datetime-local" bind:value={form.dateS} /></label>
    <label>{$t('nego.acts.endDateTime')}<input class="nego-input" type="datetime-local" bind:value={form.dateF} /></label>
    <div class="acts">
      <button type="button" class="nego-soft" disabled={!form.shem.trim()} onclick={save}><EntityIcon kind="done" size={15} />{$t('nego.acts.save')}</button>
      <button type="button" class="nego-soft" onclick={() => (editing = null)}>{$t('nego.acts.cancel')}</button>
    </div>
  </div>
{/snippet}

<NegoField
  label={lebel}
  {changed}
  onundo={() => {
    actsb = [...table];
    editing = null;
  }}
>
  {#if actsb.length || gone.length}
    <ul>
      {#each actsb as act, i (act.id)}
        <li class={{ fresh: String(act.id).startsWith('temp_') }}>
          {#if editing === i}
            {@render writer()}
          {:else}
            <div class="what">
              <strong dir="auto">{act.attributes.shem}</strong>
              {#if act.attributes.des}<p dir="auto">{act.attributes.des}</p>{/if}
              {#if act.attributes.link}<p dir="ltr">{act.attributes.link}</p>{/if}
              {#if act.attributes.dateS || act.attributes.dateF}
                <p>{[act.attributes.dateS, act.attributes.dateF].filter(Boolean).map(say).join(' – ')}</p>
              {/if}
            </div>
            <button type="button" class="icon" onclick={() => start(i)} aria-label={$t('nego.acts.editTask')}><EntityIcon kind="edit" size={16} /></button>
            <button type="button" class="icon" onclick={() => (actsb = actsb.filter((_, at) => at !== i))} aria-label={$t('nego.v.takeOff')}>✕</button>
          {/if}
        </li>
      {/each}
      {#each gone as act (act.id)}
        <li class="gone">
          <del class="what" dir="auto">{act.attributes.shem}</del>
          <button type="button" class="nego-soft" onclick={() => (actsb = [...actsb, act])}>{$t('nego.v.putBack')}</button>
        </li>
      {/each}
    </ul>
  {:else if editing !== 'new'}
    <p class="none">{$t('nego.acts.noTasks')}</p>
  {/if}
  {#if editing === 'new'}
    {@render writer()}
  {:else if editing === null}
    <button type="button" class="nego-soft add" onclick={() => start('new')}><EntityIcon kind="add" size={16} />{$t('nego.acts.addTask')}</button>
  {/if}
</NegoField>

<style>
  ul {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    padding: 10px 12px;
    border-radius: 11px;
    background: var(--surface, #fff);
  }
  .fresh {
    background: var(--nego-add);
    color: var(--nego-add-ink);
  }
  .fresh :is(strong, p, .icon) {
    color: inherit;
  }
  .gone {
    align-items: center;
    background: transparent;
    border: 1px dashed var(--nego-stitch);
    color: var(--surface-muted, #6b6156);
  }
  .what {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
    line-height: 1.45;
  }
  .what strong {
    font-weight: 500;
  }
  .what p {
    margin: 2px 0 0;
    font-size: 0.88rem;
    color: var(--surface-muted, #6b6156);
  }
  .icon {
    flex: none;
    width: 36px;
    height: 36px;
    display: grid;
    place-items: center;
    border-radius: 9px;
    color: var(--surface-muted, #6b6156);
  }
  .icon:hover {
    color: var(--surface-accent, #b80069);
  }
  .icon:focus-visible {
    outline: 2px solid var(--surface-accent, #b80069);
  }
  .writer {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .writer label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 0.87rem;
    color: var(--surface-muted, #6b6156);
  }
  .acts {
    display: flex;
    gap: 8px;
  }
  .add {
    align-self: flex-start;
  }
  .none {
    margin: 0;
    color: var(--surface-muted, #6b6156);
  }
</style>
