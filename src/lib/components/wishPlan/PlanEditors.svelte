<script lang="ts">
  /**
   * Who edits the rows beside the owner. Each gets a link of their own, sent by the owner
   * from their own phone; taking someone off the list ends their link.
   */
  import { t } from '$lib/translations';
  import { toast } from 'svelte-sonner';
  import type { OpenedPlan } from '$lib/wishPlan/view.js';
  import type { PlanOp } from '$lib/wishPlan/ops.js';

  interface Props {
    editors: NonNullable<OpenedPlan['editors']>;
    busy: boolean;
    onops: (ops: PlanOp[]) => Promise<boolean>;
  }
  let { editors, busy, onops }: Props = $props();
  let name = $state('');

  async function add(e: SubmitEvent) {
    e.preventDefault();
    if (await onops([{ op: 'invite', name }])) name = '';
  }
  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      toast.success($t('wishPlan.editors.copied'));
    } catch {
      toast.error($t('wishPlan.err.copy'));
    }
  }
</script>

<h2>{$t('wishPlan.editors.title')}</h2>
<p>{$t('wishPlan.editors.lead')}</p>
{#if editors.length}
  <ul>
    {#each editors as e (e.id)}
      <li>
        <strong dir="auto">{e.name}</strong>
        <button type="button" class="btn small quiet" aria-label={`${$t('wishPlan.editors.copy')}: ${e.name}`} onclick={() => copy(e.link)}>{$t('wishPlan.editors.copy')}</button>
        <button type="button" class="link-btn" aria-label={`${$t('wishPlan.editors.remove')}: ${e.name}`} disabled={busy} onclick={() => onops([{ op: 'uninvite', id: e.id }])}>{$t('wishPlan.editors.remove')}</button>
      </li>
    {/each}
  </ul>
{/if}
<form onsubmit={add}>
  <label><span>{$t('wishPlan.form.name')}</span><input dir="auto" maxlength="40" required bind:value={name} /></label>
  <div class="row"><button class="btn small" disabled={busy}>{$t('wishPlan.editors.add')}</button></div>
</form>

<style>
  p {
    margin: 0;
  }
  ul {
    display: grid;
    gap: 0.5rem;
    margin: 0.7rem 0 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem 0.9rem;
  }
  form {
    max-width: 24rem;
    margin-top: 0.7rem;
  }
</style>
