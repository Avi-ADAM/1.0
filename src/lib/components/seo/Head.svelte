<!--
  The page's own title, description, canonical and share tags.

  Site-wide fallbacks live in `app.html`, and hooks drop them when a page
  renders its own. A page with no `image` therefore sends no og/twitter tags of
  its own, on purpose: the fallbacks stay, with their default picture.
-->
<script>
  /**
   * @typedef {Object} Props
   * @property {string} url - full address of the page, used as its canonical
   * @property {string} title
   * @property {string} description
   * @property {string} [image] - full address of the share picture
   */

  /** @type {Props} */
  let { url, title, description, image = '' } = $props();
</script>

<svelte:head>
  <link rel="canonical" href={url} />
  <title>{title}</title>
  <meta name="title" content={title} />
  <meta name="description" content={description} />

  {#if image}
    <meta itemprop="name" content={title} />
    <meta itemprop="description" content={description} />
    <meta itemprop="image" content={image} />

    <meta property="og:url" content={url} />
    <meta property="og:type" content="website" />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:image" content={image} />

    <meta name="twitter:card" content="summary_large_image" />
    <meta property="twitter:url" content={url} />
    <meta name="twitter:title" content={title} />
    <meta name="twitter:description" content={description} />
    <meta name="twitter:image" content={image} />
  {/if}
</svelte:head>
