<script lang="ts">
  /**
   * "Ask someone": a message to one person about one gap, with a link that opens
   * on that gap (docs/inprogress/PLAN_LIVING_WISH.md §5.4). The owner sends it from their
   * own phone; nothing goes out from here.
   */
  import { t, locale } from '$lib/translations';
  import { toast } from 'svelte-sonner';
  import { track } from '$lib/analytics/track.js';
  import { SITE } from '$lib/seo/shareMeta.js';

  interface Props {
    /** /plan/<key> */
    path: string;
    title: string;
    /** The question or row; none = the whole plan. */
    gap?: { key: string; name: string; question: boolean };
    onclose: () => void;
  }
  let { path, title, gap, onclose }: Props = $props();

  const link = $derived.by(() => {
    const q = new URLSearchParams();
    if (gap) q.set('gap', gap.key);
    if ($locale && $locale !== 'he') q.set('lang', $locale);
    const s = q.toString();
    return `${SITE}${path}${s ? `?${s}` : ''}`;
  });
  const words = $derived(
    !gap
      ? $t('wishPlan.ask.msgAll', { title })
      : gap.question
        ? $t('wishPlan.ask.msgQuestion', { title, gap: gap.name })
        : $t('wishPlan.ask.msgRow', { title, gap: gap.name })
  );
  // The person changes the wording to fit who they ask; the link stays.
  let edited = $state<string | null>(null);
  const text = $derived(edited ?? words);
  const message = $derived(`${text.trim()}\n${link}`);

  const sent = (how: string) => track('plan_ask', { gap: !gap ? 'all' : gap.question ? 'answer' : 'hands', how });

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      sent('copy');
      toast.success($t('wishPlan.ask.copied'));
    } catch {
      toast.error($t('wishPlan.err.copy'));
    }
  }
</script>

<div class="ask">
  <label>
    <span>{$t('wishPlan.ask.title')}</span>
    <textarea rows="3" dir="auto" maxlength="500" value={text} oninput={(e) => (edited = e.currentTarget.value)}></textarea>
  </label>
  <p class="link" dir="ltr">{link}</p>
  {#if gap}<p class="tip">{$t('wishPlan.ask.tip')}</p>{/if}
  <div class="row">
    <a
      class="btn"
      href={`https://wa.me/?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      onclick={() => sent('whatsapp')}>{$t('wishPlan.ask.whatsapp')}</a
    >
    <button type="button" class="btn quiet" onclick={copy}>{$t('wishPlan.ask.copy')}</button>
    <button type="button" class="link-btn" onclick={onclose}>{$t('wishPlan.ask.close')}</button>
  </div>
</div>

<style>
  .ask {
    margin-top: 0.9rem;
    padding: 0.9rem 1rem;
    border-radius: 14px;
    background: var(--wash);
  }
  .ask span {
    font-weight: 700;
  }
  .link {
    margin: 0.5rem 0 0;
    font-size: 0.85rem;
    color: var(--ink-soft);
    overflow-wrap: anywhere;
  }
  .tip {
    margin: 0.5rem 0 0;
    font-size: 0.92rem;
    color: var(--ink-soft);
  }
</style>
