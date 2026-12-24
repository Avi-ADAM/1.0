<script lang="ts">
  /** The paper the plan pages are printed on, and the form pieces inside them. */
  import type { Snippet } from 'svelte';
  interface Props {
    children: Snippet;
    /** A part of a wish's page: the concierge's own colours (concierge.css), light and dark. */
    embedded?: boolean;
    id?: string;
  }
  let { children, embedded = false, id }: Props = $props();
</script>

<svelte:element this={embedded ? 'section' : 'main'} {id} class={['plan', { embedded }]}>{@render children()}</svelte:element>

<style>
  .plan {
    --ivory: #fbf7ef;
    --paper: #fffdf8;
    --wash: #f4ecde;
    --ink: #1f1620;
    --ink-soft: #5b4d57;
    --gold: #8a6519;
    --rose: #b3124f;
    --leaf: #2f6b52;
    --line: rgba(176, 134, 43, 0.32);
    --field: #fff;
    --field-line: #9a8a72;
    --press: #3a2a3c;
    min-height: 100vh;
    padding: clamp(2rem, 6vw, 4rem) 1.1rem 7rem;
    background: var(--ivory);
    color: var(--ink);
    font-family: 'Assistant', 'Rubik', system-ui, sans-serif;
    font-size: 1.05rem;
    line-height: 1.6;
  }
  .plan > :global(*) {
    max-width: 44rem;
    margin-inline: auto;
  }
  .plan.embedded {
    --paper: var(--cg-s2);
    --wash: rgb(var(--cg-fg-rgb) / calc(0.05 * var(--cg-fg-k)));
    --ink: var(--cg-ink);
    --ink-soft: var(--cg-ink2);
    --gold: var(--cg-goldhi);
    --rose: var(--cg-pink);
    --leaf: var(--cg-mint);
    --line: rgb(var(--cg-gold-rgb) / 0.25);
    --field: var(--cg-s1);
    --field-line: var(--cg-muted2);
    --press: var(--cg-ink-max);
    min-height: 0;
    margin-bottom: 1.4rem;
    padding: clamp(1.1rem, 3vw, 1.7rem);
    border: 1px solid var(--line);
    border-radius: 20px;
    background: var(--cg-s1);
    scroll-margin-top: 5rem;
  }
  .plan.embedded > :global(*) {
    max-width: none;
  }
  /* A global tiptap rule paints h1-h3 with an inherited background. */
  .plan :global(:is(h1, h2, h3)) {
    background: none;
    color: var(--ink);
  }
  /* The site gives almost every element a face of its own. The titles keep the
     site's voice; everything a stranger has to read and fill in is one text face. */
  .plan :global(:where(:not(h1, h2, code))) {
    font-family: inherit;
  }
  .plan :global(h1) {
    margin: 0.35rem 0 0;
    font-size: clamp(1.9rem, 5.5vw, 2.9rem);
    font-weight: 700;
    line-height: 1.15;
    text-wrap: balance;
  }
  .plan :global(h2) {
    margin: 0;
    font-size: 1.4rem;
    font-weight: 700;
    line-height: 1.25;
  }
  .plan :global(a) {
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: var(--rose);
    text-underline-offset: 4px;
  }
  .plan :global(.row) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem 0.9rem;
  }
  .plan :global(form .row),
  .plan :global(.ask .row),
  .plan :global(.offers .row) {
    margin-top: 0.8rem;
  }
  .plan :global(.btn) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 46px;
    padding: 0.55rem 1.4rem;
    border: 1.5px solid var(--ink);
    border-radius: 999px;
    background: var(--ink);
    color: var(--paper);
    font: inherit;
    font-weight: 700;
    text-decoration: none;
    cursor: pointer;
  }
  .plan :global(.btn.small) {
    min-height: 44px;
    padding: 0.35rem 1.1rem;
    font-size: 1rem;
  }
  .plan :global(.btn.quiet) {
    background: transparent;
    color: var(--ink);
  }
  .plan :global(.btn:hover:not(:disabled)) {
    background: var(--press);
    color: var(--paper);
  }
  .plan :global(.btn:disabled),
  .plan :global(.link-btn:disabled) {
    opacity: 0.55;
    cursor: default;
  }
  .plan :global(.link-btn) {
    min-height: 44px;
    padding: 0 0.2rem;
    border: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    font-size: 0.98rem;
    text-decoration: underline;
    text-decoration-color: var(--line);
    text-underline-offset: 4px;
    cursor: pointer;
  }
  .plan :global(label) {
    display: block;
    margin-top: 0.6rem;
  }
  .plan :global(label > span) {
    display: block;
    font-weight: 700;
  }
  .plan :global(:is(label input, textarea, select)) {
    display: block;
    width: 100%;
    margin-top: 0.3rem;
    padding: 0.65rem 0.8rem;
    border: 1px solid var(--field-line);
    border-radius: 12px;
    background: var(--field);
    color: var(--ink);
    font: inherit;
  }
  .plan :global(:is(a, button, summary, input, textarea, select):focus-visible) {
    outline: 2px solid var(--rose);
    outline-offset: 3px;
  }
</style>
