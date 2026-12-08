<script>
  /**
   * The heart when nothing waits for this member (PLAN_INSIDE_EXPERIENCE I3).
   *
   * It used to be one sentence — "nothing found, we recommend the profile page"
   * — and one button. For someone who just signed up that is the whole site, and
   * it sends them away with no reason to come back. Now it offers the four ways
   * in that already exist, each as a step that leads somewhere: what is being
   * looked for right now, asking for something, starting a rikma, and the
   * skills that make matches arrive by themselves.
   */
  import { t } from '$lib/translations';

  /** @type {{ compact?: boolean }} */
  let { compact = false } = $props();

  const steps = [
    { key: 'discover', href: '/demand', icon: '🧭' },
    { key: 'wish', href: '/concierge/new', icon: '✨' },
    { key: 'create', href: '/me?action=createproject', icon: '🌱' },
    { key: 'profile', href: '/me', icon: '🧩' }
  ];
</script>

<section class="lev-empty" class:compact aria-labelledby="lev-empty-title">
  <h2 id="lev-empty-title" class="title">{$t('lev.empty.title')}</h2>
  <p class="lead">{$t('lev.empty.lead')}</p>
  <ul class="steps">
    {#each steps as step (step.key)}
      <li>
        <a class="step" href={step.href}>
          <span class="icon" aria-hidden="true">{step.icon}</span>
          <span class="text">
            <span class="name">{$t(`lev.empty.${step.key}.name`)}</span>
            <span class="hint">{$t(`lev.empty.${step.key}.hint`)}</span>
          </span>
        </a>
      </li>
    {/each}
  </ul>
</section>

<style>
  .lev-empty {
    width: min(34rem, 100%);
    margin-inline: auto;
    /* Room above for the deck's floating chips (view switch, "focused view"). */
    padding: 4.5rem 1rem 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    text-align: center;
  }
  .lev-empty.compact {
    padding-block: 1rem;
  }
  .title {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--gold, #d4af37);
  }
  .lead {
    font-size: 0.95rem;
    line-height: 1.5;
    opacity: 0.85;
  }
  .steps {
    list-style: none;
    margin: 0.5rem 0 0;
    padding: 0;
    display: grid;
    gap: 0.6rem;
  }
  .step {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    padding: 0.85rem 1rem;
    border-radius: 1rem;
    text-align: start;
    text-decoration: none;
    color: inherit;
    background: rgb(255 255 255 / 0.06);
    border: 1px solid rgb(255 255 255 / 0.14);
    transition:
      background 150ms ease,
      border-color 150ms ease;
  }
  .step:hover,
  .step:focus-visible {
    background: rgb(255 255 255 / 0.12);
    border-color: var(--gold, #d4af37);
  }
  .step:focus-visible {
    outline: 2px solid var(--gold, #d4af37);
    outline-offset: 2px;
  }
  .icon {
    font-size: 1.5rem;
    flex: none;
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }
  .name {
    font-weight: 700;
    font-size: 1rem;
  }
  .hint {
    font-size: 0.85rem;
    opacity: 0.8;
  }
</style>
