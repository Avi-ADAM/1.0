<script lang="ts">
  /**
   * The nudge toward T9 guardians (PLAN_T9_SOCIAL_RECOVERY §9, decision 3):
   * not an onboarding step, a banner at the end of onboarding that sends whoever
   * clicks it to the guardians' part of /me/settings/security.
   */
  import { t } from '$lib/translations';
</script>

<div
  class="flex w-full items-center justify-between gap-3 flex-wrap rounded-xl border border-surfaceLine p-4 bg-surface text-surfaceInk"
>
  <div class="min-w-0 flex-1">
    <p class="font-medium text-goldink">🛡️ {$t('recovery.banner.title')}</p>
    <p class="text-sm text-surfaceMuted">{$t('recovery.banner.desc')}</p>
  </div>
  <a
    href="/me/settings/security#recovery"
    data-sveltekit-prefetch
    class="shrink-0 px-4 py-2 rounded-full border border-goldink text-goldink font-bold hover:bg-goldink/10"
  >
    {$t('recovery.banner.cta')}
  </a>
</div>
