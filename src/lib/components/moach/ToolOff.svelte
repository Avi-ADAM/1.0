<!--
  Shown instead of a tool the rikma put away (PLAN_PLUGINS). Never a dead end:
  bringing it back is one proposal, and what is already in it can be opened.
-->
<script lang="ts">
  import { invalidate } from '$app/navigation';
  import { toast } from 'svelte-sonner';
  import { t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import { moachBaseKey } from '$lib/stores/moachRealtime.js';
  import { voteHref } from '$lib/notices/links';
  import { isStorePlugin, pluginOfTool } from '$lib/plugins/builtin';
  import { customTool } from '$lib/plugins/toolset';
  import type { Toolset } from '$lib/plugins/types';

  let { projectId, tool, toolset, onLook }: { projectId: string; tool: string; toolset: Toolset; onLook: () => void } =
    $props();

  let own = $derived(customTool(toolset, tool));
  let key = $derived(own?.key ?? pluginOfTool(tool));
  /** From the store, and this rikma has not added it (or put it away): the same one step. */
  let inStore = $derived(!!key && !own && isStorePlugin(key));
  let busy = $state(false);
  let decisionId = $state('');

  async function bringBack() {
    if (busy || !key) return;
    busy = true;
    const res = await executeAction(
      'proposeRikmaTools',
      { projectId: String(projectId), changes: [{ op: 'on', key }] },
      { showErrorToast: false }
    ).catch(() => null);
    busy = false;
    const open = res?.error?.details?.decisionId; // somebody already asked
    if (res?.success && !res.data?.decisionId) await invalidate(moachBaseKey(projectId));
    else if (res?.success || open) decisionId = String(open ?? res?.data?.decisionId);
    else toast.error($t(res?.error?.code === 'UNAVAILABLE' ? 'moach.tools.unavailable' : 'moach.tools.failed'));
  }
</script>

<section class="mx-auto my-8 max-w-xl rounded-2xl border border-surfaceLine bg-surface p-6 text-start text-surfaceInk">
  <h2 class="text-xl font-extrabold">
    {#if own}<bdi>{own.name}</bdi>{:else}{$t(`moach.layout.${tool}`)}{/if}
  </h2>
  <p class="mt-2 text-surfaceMuted">{$t(inStore ? 'moach.tools.off.fromStore' : 'moach.tools.off.explain')}</p>
  {#if decisionId}
    <p class="mt-4" role="status">
      {$t('moach.tools.off.asked')}
      <a class="font-bold underline" href={voteHref(projectId, 'decision', decisionId)}>{$t('moach.tools.toProposal')}</a>
    </p>
  {/if}
  <div class="mt-5 flex flex-wrap gap-2">
    {#if !decisionId && key}
      <button
        type="button"
        class="rounded-full bg-gold px-4 py-2 text-sm font-bold text-slate-900 [.business_&]:bg-barbi [.business_&]:text-gold disabled:opacity-60"
        disabled={busy}
        onclick={bringBack}>{$t(inStore ? 'moach.tools.off.addFromStore' : 'moach.tools.off.bringBack')}</button
      >
    {/if}
    <button
      type="button"
      class="rounded-full border border-surfaceLine bg-surface2 px-4 py-2 text-sm font-bold text-surfaceInk"
      onclick={onLook}>{$t('moach.tools.off.look')}</button
    >
    {#if inStore}
      <a class="rounded-full px-4 py-2 text-sm font-bold underline" href="/plugins/{key}">{$t('moach.tools.off.aboutStore')}</a>
    {/if}
    <a class="rounded-full px-4 py-2 text-sm font-bold underline" href="/moach/{projectId}/tools"
      >{$t('moach.layout.tools')}</a
    >
  </div>
</section>
