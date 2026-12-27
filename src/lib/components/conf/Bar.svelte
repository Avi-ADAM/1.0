<!--
  @component
  Generates an SVG bar chart.
 -->
<script>
  import { getLayerCakeContext } from 'layercake';

  // Not destructured: layercake reads are reactive only through the object.
  const k = getLayerCakeContext();

  
  /**
   * @typedef {Object} Props
   * @property {String} [fill]
   */

  /** @type {Props} */
  let { fill = 'var(--barbi-pink)' } = $props();
</script>

<g class="bar-group">
  {#each k.data as d, i}
    <rect
      class='group-rect'
      data-id="{i}"
      x="{k.xScale.range()[0]}"
      y="{k.yGet(d)}"
      height={k.yScale.bandwidth()}
      width="{k.xGet(d)}"
      {fill}
    ></rect>
  {/each}
</g>