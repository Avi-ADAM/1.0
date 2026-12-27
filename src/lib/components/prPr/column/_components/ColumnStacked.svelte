<!--
  @component
  Generates an SVG column chart. It uses the z-scale for color assignments and aassumes both `xScale` and `zScale` are ordinal scales.  It assumes your data is in a [D3 stack format](https://github.com/d3/d3-shape#stack
 -->
<script>
  import { getLayerCakeContext } from 'layercake';

  // Not destructured: layercake reads are reactive only through the object.
  const k = getLayerCakeContext();
</script>

<g class="column-group">
  {#each k.data as series, i}
    {#each series as d}
      {@const yVals = k.yGet(d)}
      {@const columnHeight = yVals[0] - yVals[1]}
      <rect
        class='group-rect'
        data-id="{i}"
        x="{k.xGet(d)}"
        y="{yVals[1]}"
        width={k.xScale.bandwidth()}
        height="{columnHeight}"
        fill={k.zGet(series)}
      ></rect>
    {/each}
  {/each}
</g>