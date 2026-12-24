<script>
  /**
   * The rikma's own links: every one, who sees it, and adding another. Each is
   * saved by itself, at once, like the other links that need no vote.
   */
  import { t } from '$lib/translations';
  import { invalidateAll } from '$app/navigation';
  import { executeAction } from '$lib/client/actionClient';
  import { linkHost } from '$lib/rikmaLinks/rikmaLinks';
  import LinkForm from './LinkForm.svelte';
  import LinkPicture from './LinkPicture.svelte';

  /** `links` null: they could not be read. @type {{ projectId: string, links: import('$lib/rikmaLinks/rikmaLinks').RikmaLink[] | null }} */
  let { projectId, links } = $props();

  /** The link being edited, 'new', or ''. */
  let open = $state('');
  let busy = $state(false);
  let notice = $state('');

  /** @param {{ pictureFailed: boolean }} r */
  async function saved(r) {
    open = '';
    notice = r.pictureFailed ? $t('rikmaLinks.pictureFailed') : '';
    await invalidateAll();
  }

  /** @param {import('$lib/rikmaLinks/rikmaLinks').RikmaLink} link */
  async function remove(link) {
    if (!confirm($t('rikmaLinks.removeConfirm', { name: link.name }))) return;
    busy = true;
    const res = await executeAction('archiveSpaceDoc', { docId: link.id, projectId: String(projectId) }, { showErrorToast: false });
    busy = false;
    notice = res.success ? '' : $t('rikmaLinks.saveFailed');
    if (res.success) await invalidateAll();
  }
</script>

<section id="links" class="scroll-mt-24 space-y-3 text-start">
  <div>
    <h3 class="font-bold text-surfaceInk">{$t('rikmaLinks.title')}</h3>
    <p class="text-sm text-surfaceMuted">{$t('rikmaLinks.intro')}</p>
  </div>

  {#if notice}
    <p class="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="status">{notice}</p>
  {/if}

  {#if links === null}
    <p class="text-sm text-surfaceMuted" role="status">{$t('rikmaLinks.unreadable')}</p>
  {:else}
    {#if links.length}
      <ul class="space-y-2">
        {#each links as link (link.id)}
          <li>
            {#if open === link.id}
              <LinkForm {projectId} {link} onSaved={saved} onCancel={() => (open = '')} />
            {:else}
              <div class="flex flex-wrap items-center gap-3 rounded-xl border border-surfaceLine bg-surface2 px-3 py-2">
                <LinkPicture src={link.picture} name={link.name} class="h-9 w-9" />
                <a class="min-w-0 flex-1 basis-40 hover:underline" href={link.url} target="_blank" rel="external noopener noreferrer">
                  <span class="block truncate font-semibold text-surfaceInk"><bdi>{link.name}</bdi></span>
                  <span class="block truncate text-sm text-surfaceMuted"><bdi dir="ltr">{linkHost(link.url)}</bdi></span>
                </a>
                <span class="rounded-full border border-surfaceLine px-2.5 py-0.5 text-sm text-surfaceInk">{$t(`rikmaLinks.show.${link.showTo}`)}</span>
                <div class="flex gap-3 text-sm font-semibold">
                  <button type="button" class="underline" disabled={busy} onclick={() => (open = link.id)}>{$t('rikmaLinks.edit')}</button>
                  <button type="button" class="text-red-600 underline dark:text-red-400" disabled={busy} onclick={() => remove(link)}>{$t('rikmaLinks.remove')}</button>
                </div>
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}

    {#if open === 'new'}
      <LinkForm {projectId} onSaved={saved} onCancel={() => (open = '')} />
    {:else}
      <button
        type="button"
        class="w-full rounded-xl border-2 border-dashed border-surfaceLine px-4 py-3 font-bold text-surfaceInk hover:border-gold"
        onclick={() => (open = 'new')}
      >
        <span aria-hidden="true">+</span>
        {$t('rikmaLinks.add')}
      </button>
    {/if}
  {/if}
</section>
