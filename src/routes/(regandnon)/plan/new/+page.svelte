<script lang="ts">
  /**
   * /plan/new — "let's plan it together": the landing page that tells people this
   * exists. The work itself starts in the concierge, which opens with what was
   * written here (docs/inprogress/PLAN_LIVING_WISH.md §0, C2).
   */
  import { t } from '$lib/translations';
  import { toast } from 'svelte-sonner';
  import { goto } from '$app/navigation';
  import { track } from '$lib/analytics/track.js';
  import { PLAN_PREFILL_KEY } from '$lib/concierge/wishDraft.js';
  import { missingLine } from '$lib/wishPlan/view.js';
  import PlanShell from '$lib/components/wishPlan/PlanShell.svelte';

  let { data } = $props();
  let text = $state('');

  const composer = $derived(data.signedIn ? '/concierge/new?together=1' : '/wish/new?together=1');
  const prompt = $derived($t('wishPlan.new.agentPrompt', { need: text.trim() || '…' }));

  /** Without JavaScript the form still leads there, with an empty page to write on. */
  async function start(e: SubmitEvent) {
    e.preventDefault();
    try {
      if (text.trim()) sessionStorage.setItem(PLAN_PREFILL_KEY, text.trim());
    } catch {
      // Storage blocked: they write it again there. Never in the address.
    }
    track('plan_landing', { filled: text.trim().length > 0 });
    await goto(composer);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      track('agent_prompt_copy', { filled: text.trim().length > 0 });
      toast.success($t('wishPlan.new.agentCopied'));
    } catch {
      toast.error($t('wishPlan.err.copy'));
    }
  }
</script>

<svelte:head>
  <title>{$t('wishPlan.new.title')}</title>
  <meta name="description" content={$t('wishPlan.new.desc')} />
  <meta property="og:title" content={$t('wishPlan.new.title')} />
  <meta property="og:description" content={$t('wishPlan.new.desc')} />
  <meta property="og:type" content="website" />
</svelte:head>

<PlanShell>
  <header>
    <h1>{$t('wishPlan.new.h1')}</h1>
    <p class="lead">{$t('wishPlan.new.lead')}</p>
  </header>

  <form id="start" action={composer.split('?')[0]} onsubmit={start}>
    <input type="hidden" name="together" value="1" />
    <label>
      <span>{$t('wishPlan.new.label')}</span>
      <textarea rows="4" maxlength="4000" dir={text ? 'auto' : undefined} placeholder={$t('wishPlan.new.placeholder')} bind:value={text}></textarea>
    </label>
    <div class="row">
      <button class="btn">{$t('wishPlan.new.start')}</button>
    </div>
    <p class="meta">{$t('wishPlan.new.note')}</p>
  </form>

  {#if data.plans.length}
    <section>
      <h2>{$t('wishPlan.new.mine')}</h2>
      <ul class="mine">
        {#each data.plans as p (p.path)}
          <li>
            <a href={p.path} dir="auto">{p.title}</a>
            <span class="meta">
              {missingLine(p, $t)}
            </span>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  <section>
    <h2>{$t('wishPlan.new.howTitle')}</h2>
    <ol>
      {#each ['write', 'send', 'see'] as step (step)}
        <li>
          <h3>{$t(`wishPlan.new.how.${step}Title`)}</h3>
          <p>{$t(`wishPlan.new.how.${step}Body`)}</p>
        </li>
      {/each}
    </ol>
  </section>

  <!-- What people get, before they write a word. Says it is an example. -->
  <section>
    <h2>{$t('wishPlan.new.example.title')}</h2>
    <div class="example">
      <p class="name">{$t('wishPlan.new.example.name')}</p>
      <p class="missing">{$t('wishPlan.missing.title')}: {$t('wishPlan.missing.hand1')}</p>
      <ul>
        <li>
          <span>{$t('wishPlan.new.example.question')}</span>
          <span class="done">{$t('wishPlan.new.example.answer')}</span>
        </li>
        <li>
          <span>{$t('wishPlan.new.example.work')}</span>
          <span class="done">{$t('wishPlan.gap.taken', { name: $t('wishPlan.new.example.who') })}</span>
        </li>
        <li>
          <span>{$t('wishPlan.new.example.thing')}</span>
          <span class="open">{$t('wishPlan.new.example.open')}</span>
        </li>
      </ul>
    </div>
    <div class="row">
      <a class="btn" href="#start">{$t('wishPlan.new.start')}</a>
    </div>
  </section>

  <section>
    <h2>{$t('wishPlan.new.agentTitle')}</h2>
    <p>{$t('wishPlan.new.agentLead')}</p>
    <p class="pre">{prompt}</p>
    <div class="row">
      <button type="button" class="btn quiet" onclick={copy}>{$t('wishPlan.new.agentCopy')}</button>
      <a href="/mcp">{$t('wishPlan.new.agentConnect')}</a>
    </div>
  </section>
</PlanShell>

<style>
  p {
    margin: 0;
  }
  .lead {
    margin-top: 1rem;
    font-size: 1.15rem;
    color: var(--ink-soft);
  }
  form {
    margin-top: 1.6rem;
    padding: 0.7rem 1.3rem 1.3rem;
    border: 1px solid var(--line);
    border-radius: 20px;
    background: var(--paper);
    scroll-margin-top: 5rem;
  }
  .meta {
    font-size: 0.94rem;
    color: var(--ink-soft);
  }
  form .meta {
    margin-top: 0.8rem;
  }
  section {
    margin-top: 2.8rem;
  }
  section > p {
    margin-top: 0.5rem;
  }
  ul,
  ol {
    margin: 0.7rem 0 0;
    padding: 0;
    list-style: none;
  }
  .mine li,
  .example li {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.2rem 1rem;
    padding: 0.8rem 0;
    border-top: 1px solid var(--line);
  }
  .mine a {
    font-weight: 700;
  }
  ol {
    display: grid;
    gap: 1.1rem;
    counter-reset: step;
  }
  ol li {
    position: relative;
    padding-inline-start: 2.6rem;
    counter-increment: step;
  }
  ol li::before {
    content: counter(step);
    position: absolute;
    inset-inline-start: 0;
    top: 0;
    font-size: 1.7rem;
    font-weight: 700;
    line-height: 1.2;
    color: var(--gold);
  }
  h3 {
    margin: 0;
    font-size: 1.12rem;
    font-weight: 700;
  }
  ol p {
    color: var(--ink-soft);
  }
  .example {
    margin-top: 0.9rem;
    padding: 1.1rem 1.3rem 0.4rem;
    border: 1px solid var(--line);
    border-radius: 20px;
    background: var(--paper);
  }
  .example .name {
    font-size: 1.25rem;
    font-weight: 700;
  }
  .missing {
    font-weight: 700;
    color: var(--rose);
  }
  .done {
    font-weight: 600;
    color: var(--leaf);
  }
  .open {
    font-weight: 600;
    color: var(--rose);
  }
  .pre {
    padding: 0.9rem 1rem;
    border-radius: 14px;
    background: var(--wash);
    font-size: 0.97rem;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  section .row {
    margin-top: 0.9rem;
  }
</style>
