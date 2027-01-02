<!--
  One row of the home: what it is, a line about it, and its state at the end. The whole row leads
  to the thing's own page; a button at its end stays a button.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import NavIcon from '$lib/components/nav/NavIcon.svelte';

  interface Props {
    href: string;
    title: string;
    /** Before the rikma: when, or what it is. */
    sub?: string;
    rikma?: string;
    /** A second line, when there is something more to say. */
    note?: string;
    /** Its state, at the end of the row. */
    state?: string;
    /** Business draws no pictures: there this word says what the picture says in Personal. */
    kind?: string;
    urgent?: boolean;
    picture?: Snippet;
    action?: Snippet;
  }

  let { href, title, sub = '', rikma = '', note = '', state = '', kind = '', urgent = false, picture, action }: Props =
    $props();
</script>

<li class:urgent>
  {#if picture}<span class="picture" aria-hidden="true">{@render picture()}</span>{/if}
  <a {href}>
    <!-- `bdi`, not a `dir` on the block: a name in another script keeps the row's side. -->
    <strong><bdi>{title || rikma}</bdi></strong>
    {#if sub || (rikma && title)}
      <span class="sub">{sub}{#if sub && rikma && title},&nbsp;{/if}{#if title}<bdi>{rikma}</bdi>{/if}</span>
    {/if}
    {#if note}<span class="sub">{note}</span>{/if}
  </a>
  {#if action}
    {@render action()}
  {:else if state}
    <span class="state">{state}</span>
  {:else}
    {#if kind}<span class="state kind">{kind}</span>{/if}
    <span class="on"><NavIcon name="back" size={20} /></span>
  {/if}
</li>

<style>
  li {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 60px;
    margin: 0;
    padding: 8px 14px;
    border-radius: 16px;
    background: var(--h-row);
    color: var(--h-ink);
  }
  .picture {
    flex: none;
    display: flex;
    justify-content: center;
    width: 38px;
  }
  a {
    flex: 1;
    min-width: 0;
    background: none;
    color: inherit;
    text-align: start;
    text-decoration: none;
  }
  /* The row is the link. What stands at its end and can be pressed lies above it. */
  a::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
  }
  a:focus-visible {
    outline: none;
  }
  a:focus-visible::after {
    outline: 2px solid var(--h-accent);
    outline-offset: 2px;
  }
  li:has(a:hover) {
    background: var(--h-row-on);
  }
  li > :global(:is(button, a.pill)) {
    position: relative;
  }
  strong,
  .sub {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  strong {
    font-size: 17px;
    font-weight: 700;
    line-height: 1.3;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
  .sub {
    color: var(--h-mute);
    font-size: 15px;
    line-height: 1.35;
    white-space: nowrap;
  }
  .urgent .sub {
    color: var(--h-urgent);
  }
  .state {
    flex: none;
    max-width: 42%;
    color: var(--h-accent);
    font-size: 15px;
    line-height: 1.3;
    text-align: end;
  }
  .kind {
    display: none;
  }
  .on {
    flex: none;
    color: var(--h-mute);
  }
  .on:dir(rtl) {
    transform: scaleX(-1);
  }

  :global(html.business) li {
    padding-inline: 0;
    border-radius: 0;
    background: none;
  }
  :global(html.business li) + li {
    border-top: 1px solid var(--h-line);
  }
  :global(html.business) li:has(a:hover) strong {
    color: var(--h-accent);
  }
  :global(html.business) .state {
    display: block;
    color: var(--h-mute);
  }
  :global(html.business) .picture,
  :global(html.business) .on {
    display: none;
  }
</style>
