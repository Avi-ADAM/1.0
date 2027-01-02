<script lang="ts">
  /**
   * "Found for you": up to three members who chose to be found and fit what I
   * seek — both ways (PLAN_DISCOVERY_NETWORK §4.1, §8.1 rule 4). Each says why.
   * "Not for me" is a quiet note; they never see it. "Invite" opens the
   * composer; nothing reaches them before I send.
   */
  import { onMount } from 'svelte';
  import { t, locale } from '$lib/translations';
  import { vocabName } from '$lib/translation/vocab.svelte';
  import { isHiddenVocab } from '$lib/translation/vocabHidden';
  import { executeAction } from '$lib/client/actionClient';
  import type { PersonCard } from '$lib/server/discovery/people';
  import InviteComposer from './InviteComposer.svelte';

  let view = $state<'loading' | 'off' | 'needBrief' | 'ready' | 'hidden'>('loading');
  let people = $state<PersonCard[]>([]);
  let drafts = $state(false);
  let open = $state('');
  let sentTo = $state<Record<string, string>>({});
  let busyId = $state('');

  export async function load() {
    try {
      const res = await executeAction('getPeopleForMe', {});
      if (!res.success || res.data?.ready === false) {
        view = 'hidden';
        return;
      }
      people = res.data?.people ?? [];
      drafts = res.data?.drafts === true;
      view = res.data?.state ?? 'ready';
    } catch {
      view = 'hidden';
    }
  }

  async function pass(p: PersonCard) {
    busyId = p.id;
    try {
      const res = await executeAction('passSuggestedPerson', { personId: p.id });
      if (res.success) people = people.filter((x) => x.id !== p.id);
    } finally {
      busyId = '';
    }
  }

  onMount(load);
</script>

{#if view !== 'hidden' && view !== 'loading'}
  <section class="rounded-2xl bg-night-card/5 border border-night-line/10 p-4">
    <h2 class="text-sm font-bold">🤝 {$t('hub.opps.people.title')}</h2>

    {#if view === 'off'}
      <p class="mt-1 text-xs text-night-ink/65">{$t('hub.opps.people.off')}</p>
    {:else if view === 'needBrief'}
      <p class="mt-1 text-xs text-night-ink/65">{$t('hub.opps.people.needBrief')}</p>
    {:else if !people.length}
      <p class="mt-1 text-xs text-night-ink/65">{$t('hub.opps.people.none')}</p>
    {:else}
      <p class="mt-1 text-xs text-night-ink/55">{$t('hub.opps.people.sub')}</p>
      <div class="mt-3 space-y-3">
        {#each people as p (p.id)}
          <article class="rounded-xl bg-night-card/5 border border-night-line/10 p-3">
            <div class="flex items-center gap-2">
              <a href="/user/{p.id}" dir="auto" class="text-sm font-bold text-night-ink no-underline">{p.username}</a>
              {#if p.skills.length}
                <span dir="auto" class="text-[11px] text-night-ink/55 truncate">{p.skills.filter((s) => !isHiddenVocab(s)).slice(0, 4).map((s) => vocabName(s, $locale)).join(' · ')}</span>
              {/if}
            </div>

            {#if p.fit.theyBring.length}
              <p class="mt-1 text-[11px] text-night-ink/80">{$t('hub.opps.people.theyBring')} <span dir="auto" class="font-semibold">{p.fit.theyBring.join(', ')}</span></p>
            {/if}
            {#if p.fit.youBring.length}
              <p class="text-[11px] text-night-ink/80">{$t('hub.opps.people.youBring')} <span dir="auto" class="font-semibold">{p.fit.youBring.join(', ')}</span></p>
            {/if}
            {#if p.fit.sharedTerms.length}
              <p class="text-[11px] text-night-ink/80">
                {$t('hub.opps.people.terms')}
                {p.fit.sharedTerms.map((c) => $t(`hub.opps.comp.${c}`)).join(', ')}
              </p>
            {/if}
            {#if p.seeking}
              <p class="mt-1 text-[11px] text-night-ink/60">{$t('hub.opps.people.seeks')} <span dir="auto">{p.seeking}</span></p>
            {/if}

            {#if sentTo[p.id]}
              <p class="mt-2 text-xs text-night-ink/80" role="status">
                ✅ {sentTo[p.id] === 'queued' ? $t('hub.opps.invite.queued', { name: p.username }) : $t('hub.opps.invite.sent', { name: p.username })}
              </p>
            {:else if open === p.id}
              <InviteComposer
                personId={p.id}
                username={p.username}
                {drafts}
                onsent={(r) => { sentTo = { ...sentTo, [p.id]: r }; open = ''; }}
                oncancel={() => (open = '')}
              />
            {:else}
              <div class="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  class="text-xs font-bold rounded-full px-3 py-1.5 bg-night-on text-night"
                  onclick={() => (open = p.id)}
                >{$t('hub.opps.people.invite')}</button>
                <button
                  type="button"
                  disabled={busyId === p.id}
                  class="text-xs rounded-full px-3 py-1.5 border border-night-line/15 text-night-ink/80 disabled:opacity-40"
                  onclick={() => pass(p)}
                >{$t('hub.opps.people.pass')}</button>
              </div>
            {/if}
          </article>
        {/each}
      </div>
    {/if}
  </section>
{/if}
