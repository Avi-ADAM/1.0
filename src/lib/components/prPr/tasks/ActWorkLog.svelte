<script>
  import { t } from '$lib/translations';
  import { lang } from '$lib/stores/lang.js';
  import { nameOf } from '$lib/translation/memberName';
  import { sendToSer } from '$lib/send/sendToSer.js';
  import { executeAction } from '$lib/client/actionClient';
  import { toast } from 'svelte-sonner';
  import { handoffsOf, lastDone, followUpDescription } from '$lib/acts/handoffs';

  /**
   * The act's work log (docs/inprogress/PLAN_AGENT_WORK.md AW3): every report and
   * "not yet" in order, with what changed, the links, how to check it, and
   * what is left. The verify steps of the standing done report are put first
   * for the validator it waits on. What is left can be opened as a task of its
   * own, linked back to this one.
   *
   * Before 1.0b carries `Act.handoffs` the read fails and the section stays
   * hidden: the thread still has every report.
   */

  /** @type {{ actId: string, projectId: string, actName: string, roleIds?: string[], waitingForMe?: boolean, refreshKey?: unknown }} */
  let { actId, projectId, actName, roleIds = [], waitingForMe = false, refreshKey = null } = $props();

  let nodes = $state(/** @type {any[] | null} */ (null));
  let opened = $state(/** @type {Record<number, string>} */ ({}));
  let busy = $state(/** @type {number | null} */ (null));

  async function load() {
    try {
      const res = await sendToSer({ id: actId }, 'actHandoffs', null, null, false, fetch);
      const list = res?.data?.act?.data?.attributes?.handoffs;
      nodes = Array.isArray(list) && !res?.errors ? list : null;
    } catch {
      nodes = null;
    }
  }

  // Again when the act changes state (done, not yet): a new entry was written.
  $effect(() => {
    void refreshKey;
    void actId;
    load();
  });

  let log = $derived(nodes ? handoffsOf(nodes) : []);
  /** Who wrote each entry — names come with the read, not from the pure log. */
  let byNode = $derived(nodes ? nodes.map((n) => n?.by?.data?.attributes ?? null) : []);
  let standing = $derived(lastDone(log));

  const PHASE_KEY = {
    plan: 'common.chat.report.plan',
    progress: 'common.chat.report.progress',
    blocked: 'common.chat.report.blocked',
    done: 'common.chat.report.done',
    return: 'common.chat.report.notYet'
  };

  /** @param {string} item @param {number} i */
  async function openAsTask(item, i) {
    if (busy != null || opened[i]) return;
    busy = i;
    try {
      const res = await executeAction('createTask', {
        projectId: String(projectId),
        name: item.slice(0, 200),
        description: followUpDescription(item, actId, actName),
        // The site's own address, not this tab's origin: a task opened from a dev
        // server or a preview must still point at the real one.
        link: `https://www.1lev1.com/moach/${projectId}/acts/${actId}`,
        isAssigned: false,
        ...(roleIds.length ? { tafkidims: roleIds } : {})
      });
      if (!res?.success) throw new Error(res?.error?.message ?? 'createTask failed');
      const id = res?.data?.id ?? res?.data?.createAct?.data?.id ?? '';
      opened = { ...opened, [i]: String(id) };
      toast.success($t('moach.acts.log.openedAsTask'));
    } catch (err) {
      console.error('[ActWorkLog] follow-up task failed', err);
      toast.error($t('common.misc.genericError'));
    } finally {
      busy = null;
    }
  }

  /** @param {string | null} at */
  const when = (at) => (at ? new Date(at).toLocaleString($lang) : '');
</script>

{#if nodes}
  <section id="work-log" class="bg-surface p-6 rounded-xl shadow-sm">
    <h2 class="text-lg font-bold mb-2 border-b border-surfaceLine pb-2 text-surfaceInk">{$t('moach.acts.log.title')}</h2>

    {#if waitingForMe && standing && standing.verifySteps.length}
      <div class="mb-4 rounded-lg border-2 border-surfaceInk p-4">
        <p class="font-semibold text-surfaceInk">{$t('moach.acts.log.checkThese')}</p>
        <ol class="mt-2 list-decimal ps-5 space-y-1 text-surfaceInk">
          {#each standing.verifySteps as step}
            <li dir="auto">{step}</li>
          {/each}
        </ol>
      </div>
    {/if}

    {#if log.length === 0}
      <p class="text-sm text-surfaceMuted">{$t('moach.acts.log.empty')}</p>
    {:else}
      <ol class="space-y-4">
        {#each log as entry, i}
          <li class="border-s-2 border-surfaceLine ps-4">
            <p class="text-sm font-semibold text-surfaceInk">
              {$t(PHASE_KEY[entry.phase])}
              <span class="font-normal text-surfaceMuted">
                · {byNode[i] ? $nameOf(byNode[i]) : ''}
                {#if entry.via === 'agent'}· {$t('moach.acts.log.throughAgent')}{/if}
                · {when(entry.at)}
              </span>
            </p>
            {#if entry.summary}
              <p dir="auto" class="mt-1 whitespace-pre-line text-surfaceInk">{entry.summary}</p>
            {/if}
            {#if entry.changes.length}
              <p class="mt-2 text-sm font-semibold text-surfaceMuted">{$t('moach.acts.log.changes')}</p>
              <ul class="list-disc ps-5 text-sm text-surfaceInk">
                {#each entry.changes as c}<li dir="auto">{c}</li>{/each}
              </ul>
            {/if}
            {#if entry.links.length}
              <ul class="mt-2 space-y-1 text-sm">
                {#each entry.links as href}
                  <li><a {href} target="_blank" rel="noopener noreferrer" dir="ltr" class="text-blue-600 hover:underline break-all">{href}</a></li>
                {/each}
              </ul>
            {/if}
            {#if entry.verifySteps.length}
              <p class="mt-2 text-sm font-semibold text-surfaceMuted">{$t('common.chat.report.verify')}</p>
              <ol class="list-decimal ps-5 text-sm text-surfaceInk">
                {#each entry.verifySteps as s}<li dir="auto">{s}</li>{/each}
              </ol>
            {/if}
          </li>
        {/each}
      </ol>
    {/if}

    {#if standing && standing.remaining.length}
      <div class="mt-5 border-t border-surfaceLine pt-4">
        <p class="text-sm font-semibold text-surfaceMuted">{$t('common.chat.report.remaining')}</p>
        <ul class="mt-2 space-y-2">
          {#each standing.remaining as item, i}
            <li class="flex flex-wrap items-center justify-between gap-2">
              <span dir="auto" class="text-surfaceInk">{item}</span>
              {#if opened[i] != null}
                {#if opened[i]}
                  <a href="/moach/{projectId}/acts/{opened[i]}" class="text-sm text-blue-600 hover:underline">{$t('moach.acts.log.openedAsTask')}</a>
                {:else}
                  <span class="text-sm text-surfaceMuted">{$t('moach.acts.log.openedAsTask')}</span>
                {/if}
              {:else}
                <button
                  type="button"
                  class="rounded-lg border border-surfaceLine px-3 py-1 text-sm font-semibold text-surfaceInk hover:bg-surface2 disabled:opacity-50"
                  disabled={busy != null}
                  onclick={() => openAsTask(item, i)}
                >
                  {$t('moach.acts.log.openAsTask')}
                </button>
              {/if}
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </section>
{/if}
