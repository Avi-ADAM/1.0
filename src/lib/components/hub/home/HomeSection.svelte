<!--
  One section of the home: its name, the way to the page that has the whole of it, and a few
  rows. Personal sets the rows apart on the page; Business keeps them in one white card with a
  line between them. The colours are the home's (Home.svelte).
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import NavIcon from '$lib/components/nav/NavIcon.svelte';

  interface Props {
    title: string;
    /** How many wait for the member. Zero is not said. */
    count?: number;
    all: { href: string; name: string };
    children: Snippet;
  }

  let { title, count = 0, all, children }: Props = $props();
  const id = $props.id();
</script>

<section aria-labelledby={id}>
  <header>
    <h2 {id}>{title}</h2>
    {#if count > 0}<span class="count">{count}</span>{/if}
    <a href={all.href}>{all.name}<span class="on"><NavIcon name="back" size={18} /></span></a>
  </header>
  {@render children()}
</section>

<style>
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }
  header {
    display: flex;
    align-items: center;
    gap: 9px;
    min-height: 44px;
    margin-bottom: -6px;
    padding-inline: 4px;
  }
  h2 {
    margin: 0;
    background: none;
    color: var(--h-ink);
    font: 700 24px/1.1 var(--h-title);
  }
  .count {
    min-width: 25px;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--h-count);
    color: var(--h-count-ink);
    font-size: 15px;
    font-weight: 700;
    line-height: 1.4;
    text-align: center;
  }
  header a {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-height: 44px;
    margin-inline-start: auto;
    color: var(--h-accent);
    font-size: 16px;
    text-decoration: none;
  }
  header a:hover {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .on:dir(rtl) {
    transform: scaleX(-1);
  }

  :global(html.business) section {
    gap: 0;
    padding: 3px 16px 4px;
    border: 1px solid var(--h-line);
    border-radius: 18px;
    background: var(--h-card);
  }
  :global(html.business) header {
    margin: 0;
    padding: 0;
    border-bottom: 1px solid var(--h-line);
  }
  :global(html.business) h2 {
    font-size: 19px;
  }
  :global(html.business) header a {
    text-decoration: underline 1.5px;
    text-underline-offset: 4px;
  }
  :global(html.business) .on {
    display: none;
  }
</style>
