<!--
  A room with nothing in it yet says where to start (docs/inprogress/PLAN_TWO_SIDES.md §5.5):
  one sentence, when the page has none of its own, and up to two doors. The first is the one
  most people need.
-->
<script lang="ts">
  interface Props {
    text?: string;
    doors: { href: string; name: string }[];
  }
  let { text = '', doors }: Props = $props();
</script>

<div class="empty-doors">
  {#if text}<p>{text}</p>{/if}
  <ul>
    {#each doors as door (door.href)}
      <li><a href={door.href}>{door.name}</a></li>
    {/each}
  </ul>
</div>

<style>
  .empty-doors {
    display: grid;
    justify-items: center;
    gap: 14px;
    margin-block: 14px;
    text-align: center;
  }
  p {
    max-width: 30rem;
    margin: 0;
    font-size: 17px;
    line-height: 1.5;
  }
  ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
    background: none;
  }
  li {
    background: none;
  }
  a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 6px 20px;
    border: 2px solid #c79a3a;
    border-radius: 999px;
    background: #171512;
    color: #ffe08a;
    font-size: 16px;
    font-weight: 700;
    text-decoration: none;
  }
  li:first-child a {
    background: linear-gradient(180deg, #8d0f56, #52022f);
    color: #fff3c4;
  }
  a:hover {
    text-decoration: none;
    filter: brightness(1.12);
  }
  :global(html.business) a {
    border: 1.5px solid #1d4ed8;
    border-radius: 12px;
    background: #fff;
    color: #1d4ed8;
  }
  :global(html.business) li:first-child a {
    background: #1d4ed8;
    color: #fff;
  }
  :global(html.business.dark) a {
    border-color: #93c5fd;
    background: #111b2e;
    color: #93c5fd;
  }
  :global(html.business.dark) li:first-child a {
    border-color: #2563eb;
    background: #2563eb;
    color: #fff;
  }
</style>
