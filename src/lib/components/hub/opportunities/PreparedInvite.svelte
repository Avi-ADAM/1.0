<script lang="ts">
  /**
   * An invitation someone's agent prepared for me as a link
   * (PLAN_DISCOVERY_NETWORK stage 4b, preparePartnerInviteTool). The person is
   * read again here — only a member open to invitations shows — and the
   * composer opens filled in. Nothing goes until I send it.
   */
  import { onMount } from 'svelte';
  import { t, locale } from '$lib/translations';
  import { vocabName } from '$lib/translation/vocab.svelte';
  import { isHiddenVocab } from '$lib/translation/vocabHidden';
  import { executeAction } from '$lib/client/actionClient';
  import type { InvitablePerson } from '$lib/server/discovery/people';
  import type { InvitePreset } from '$lib/opportunities/inviteLink';
  import InviteComposer from './InviteComposer.svelte';

  let { personId, preset, onclose }: { personId: string; preset: InvitePreset; onclose: () => void } = $props();

  let view = $state<'loading' | 'ready' | 'nobody' | 'done'>('loading');
  let person = $state<InvitablePerson | null>(null);
  let drafts = $state(false);
  let result = $state('');

  onMount(async () => {
    try {
      const res = await executeAction('getInvitablePerson', { personId });
      person = res.success && res.data?.ready !== false ? (res.data?.person ?? null) : null;
      drafts = res.data?.drafts === true;
      view = person ? 'ready' : 'nobody';
    } catch {
      view = 'nobody';
    }
  });
</script>

{#if view !== 'loading'}
  <section class="rounded-2xl bg-night-card/5 border border-night-line/15 p-4">
    <h2 class="text-sm font-bold">✉️ {$t('hub.opps.prepared.title')}</h2>
    {#if view === 'nobody'}
      <p class="mt-1 text-xs text-night-ink/70">{$t('hub.opps.prepared.nobody')}</p>
      <button type="button" class="mt-2 text-xs underline text-night-ink/70" onclick={onclose}>{$t('hub.opps.invite.cancel')}</button>
    {:else if view === 'done' && person}
      <p class="mt-1 text-xs text-night-ink/80" role="status">
        ✅ {result === 'queued' ? $t('hub.opps.invite.queued', { name: person.username }) : $t('hub.opps.invite.sent', { name: person.username })}
      </p>
    {:else if person}
      <p class="mt-1 text-xs text-night-ink/60">{$t('hub.opps.prepared.sub')}</p>
      <div class="mt-2 flex items-center gap-2">
        <a href="/user/{person.id}" dir="auto" class="text-sm font-bold text-night-ink no-underline">{person.username}</a>
        {#if person.skills.length}
          <span dir="auto" class="text-[11px] text-night-ink/55 truncate">{person.skills.filter((s) => !isHiddenVocab(s)).slice(0, 4).map((s) => vocabName(s, $locale)).join(' · ')}</span>
        {/if}
      </div>
      {#if person.seeking}
        <p class="mt-1 text-[11px] text-night-ink/60">{$t('hub.opps.people.seeks')} <span dir="auto">{person.seeking}</span></p>
      {/if}
      <InviteComposer
        personId={person.id}
        username={person.username}
        {drafts}
        {preset}
        onsent={(r) => { result = r; view = 'done'; }}
        oncancel={onclose}
      />
    {/if}
  </section>
{/if}
