<!-- A rikma's picture in the menu's own frame, or the first letter of its name. -->
<script lang="ts">
  let { name, pic = null, size = 46 }: { name: string; pic?: string | null; size?: number } = $props();

  const src = $derived(
    !pic || /^(?:https?:|data:)/i.test(pic)
      ? pic
      : `${(import.meta.env.VITE_URL ?? '').replace(/\/$/, '')}/${pic.replace(/^\//, '')}`
  );
  let broken = $state(false);
</script>

<span class="face" style:--size="{size}px" aria-hidden="true">
  {#if src && !broken}
    <img {src} alt="" width={size} height={size} loading="lazy" onerror={() => (broken = true)} />
  {:else}
    {name.trim().charAt(0).toLocaleUpperCase()}
  {/if}
</span>

<style>
  .face {
    flex: none;
    width: var(--size);
    height: var(--size);
    border: 2px solid #e0368c;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background: radial-gradient(circle at 35% 30%, #fcf6ba, #eee8aa 45%, #bf953f);
    color: #574010;
    font-family: var(--nv-title, inherit);
    font-size: calc(var(--size) * 0.46);
    font-weight: 700;
    line-height: 1;
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  :global(html.business) .face {
    border: 1px solid var(--nv-line);
    background: var(--nv-soft);
    color: var(--nv-hot);
  }
</style>
