<script lang="ts">
  import { t } from '$lib/translations';

  interface Props {
    username?: string;
  }

  let { username = '' }: Props = $props();

  // The assistant card points at /chat — that is where Lev actually is.
  // It used to point at /lev, the heart-cards screen, which has no chat input
  // at all and greets a brand-new user with "no suggestions found": one of the
  // three first steps we hand every new user led nowhere.
  const STEPS = [
    { key: 'profile', icon: '🚀', href: '/onboard' },
    { key: 'lev', icon: '🤖', href: '/chat' },
    { key: 'wish', icon: '✨', href: '/concierge' }
  ] as const;

  let steps = $derived(
    STEPS.map((s) => ({
      ...s,
      title: $t(`hub.firstSteps.${s.key}Title`),
      desc: $t(`hub.firstSteps.${s.key}Desc`),
      cta: $t(`hub.firstSteps.${s.key}Cta`)
    }))
  );
</script>

<section
  class="rounded-2xl border border-white/15 bg-gradient-to-br from-white/10 via-white/5 to-transparent p-4 shadow-lg"
>
  <h2 class="text-lg font-bold text-white">
    👋 {$t('hub.firstSteps.hello')}{username ? ` ${username}` : ''}!
  </h2>
  <p class="text-sm text-white/60 mt-1">{$t('hub.firstSteps.sub')}</p>

  <ol class="mt-4 space-y-2">
    {#each steps as step, i (step.href)}
      <li>
        <a
          href={step.href}
          class="flex items-center gap-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/25 transition-all px-3 py-3 no-underline"
        >
          <span
            class="shrink-0 w-7 h-7 rounded-full bg-white/10 border border-white/20 text-white/80 text-sm font-bold flex items-center justify-center"
            >{i + 1}</span
          >
          <span class="text-xl shrink-0">{step.icon}</span>
          <span class="flex-1 min-w-0">
            <span class="block text-sm font-semibold text-white">{step.title}</span>
            <span class="block text-xs text-white/50">{step.desc}</span>
          </span>
          <span
            class="shrink-0 text-xs font-bold text-white bg-white/10 border border-white/20 rounded-full px-3 py-1.5 whitespace-nowrap"
            >{step.cta}</span
          >
        </a>
      </li>
    {/each}
  </ol>
</section>
