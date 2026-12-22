<script>
  import { t } from '$lib/translations';
  import { toast } from 'svelte-sonner';
  import { onMount } from 'svelte';
  import { executeAction } from '$lib/client/actionClient';
  import { parseGithubIssueExternalId } from '$lib/github/refs';

  /**
   * The task and its GitHub issue (docs/inprogress/PLAN_AGENT_WORK.md AW4). Shown only
   * in a rikma with a connected repository. A task that is not linked yet can
   * be opened there as an issue; from then on the existing sync runs (done →
   * a comment on the issue, the PR that closes it → the hours).
   */

  /** @type {{ actId: string, projectId: string, externalId?: string | null, onLinked?: () => void }} */
  let { actId, projectId, externalId = null, onLinked } = $props();

  let repos = $state(/** @type {{ repoId: string, repo: string }[]} */ ([]));
  let repoId = $state('');
  let busy = $state(false);
  let opened = $state(/** @type {{ url: string, number: number } | null} */ (null));

  onMount(async () => {
    const res = await executeAction('taskIssueRepos', { projectId: String(projectId) }).catch(() => null);
    repos = res?.success ? (res.data?.repos ?? []) : [];
    if (repos.length === 1) repoId = repos[0].repoId;
  });

  let linked = $derived(parseGithubIssueExternalId(externalId));
  let linkedRepo = $derived(linked ? repos.find((r) => r.repoId === linked.repoId) : null);
  let linkedUrl = $derived(linked && linkedRepo ? `https://github.com/${linkedRepo.repo}/issues/${linked.number}` : null);

  async function open() {
    if (busy || !repoId) return;
    busy = true;
    try {
      const res = await executeAction('openIssueFromTask', { id: String(actId), projectId: String(projectId), repoId });
      if (!res?.success) throw new Error(res?.error?.message ?? 'openIssueFromTask failed');
      opened = { url: res.data?.issueUrl, number: res.data?.issueNumber };
      toast.success($t('moach.acts.issue.opened', { number: res.data?.issueNumber }));
      onLinked?.();
    } catch (err) {
      console.error('[ActIssueCard] failed', err);
      toast.error($t('common.misc.genericError'));
    } finally {
      busy = false;
    }
  }
</script>

{#if repos.length > 0}
  <section id="issue" class="bg-surface p-6 rounded-xl shadow-sm space-y-3">
    <h2 class="text-sm font-bold text-surfaceMuted">GitHub</h2>
    {#if opened}
      <a href={opened.url} target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline">
        {$t('moach.acts.issue.linked', { number: opened.number })}
      </a>
    {:else if linked}
      {#if linkedUrl}
        <a href={linkedUrl} target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline">
          {$t('moach.acts.issue.linked', { number: linked.number })}
        </a>
      {:else}
        <p class="text-surfaceInk">{$t('moach.acts.issue.linked', { number: linked.number })}</p>
      {/if}
    {:else if externalId}
      <p class="text-sm text-surfaceMuted">{$t('moach.acts.issue.otherSystem')}</p>
    {:else}
      <p class="text-sm text-surfaceMuted">{$t('moach.acts.issue.hint')}</p>
      {#if repos.length > 1}
        <select bind:value={repoId} aria-label={$t('moach.acts.issue.chooseRepo')} class="w-full rounded-lg border border-surfaceLine bg-surface2 px-3 py-2 text-surfaceInk" dir="ltr">
          <option value="" disabled>{$t('moach.acts.issue.chooseRepo')}</option>
          {#each repos as r (r.repoId)}
            <option value={r.repoId}>{r.repo}</option>
          {/each}
        </select>
      {/if}
      <button
        type="button"
        class="rounded-lg border border-surfaceLine px-4 py-2 font-semibold text-surfaceInk hover:bg-surface2 disabled:opacity-50"
        disabled={busy || !repoId}
        onclick={open}
      >
        {$t('moach.acts.issue.open')}
      </button>
    {/if}
  </section>
{/if}
