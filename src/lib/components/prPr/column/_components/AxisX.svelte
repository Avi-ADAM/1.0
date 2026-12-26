<!--
  @component
  Generates an SVG x-axis. This component is also configured to detect if your x-scale is an ordinal scale. If so, it will place the markers in the middle of the bandwidth.
 -->
<script>
  import { getLayerCakeContext } from 'layercake';
  // Not destructured: layercake reads are reactive only through the object.
  const k = getLayerCakeContext();

  /**
   * @typedef {Object} Props
   * @property {Boolean} [gridlines]
   * @property {Boolean} [tickMarks]
   * @property {Boolean} [baseline]
   * @property {Boolean} [snapTicks]
   * @property {Function} [formatTick]
   * @property {Number|Array|Function} [ticks]
   * @property {Number} [xTick]
   * @property {Number} [yTick]
   */

  /** @type {Props} */
  let {
    gridlines = true,
    tickMarks = false,
    baseline = false,
    snapTicks = false,
    formatTick = d => d,
    ticks = undefined,
    xTick = 0,
    yTick = 16
  } = $props();

  let isBandwidth = $derived(typeof k.xScale.bandwidth === 'function');

  let tickVals = $derived(Array.isArray(ticks) ? ticks :
    isBandwidth ?
      k.xScale.domain() :
      typeof ticks === 'function' ?
        ticks(k.xScale.ticks()) :
          k.xScale.ticks(ticks));

  function textAnchor(i) {
    if (snapTicks === true) {
      if (i === 0) {
        return 'start';
      }
      if (i === tickVals.length - 1) {
        return 'end';
      }
    }
    return 'middle';
  }
</script>

<g class="axis x-axis" class:snapTicks>
  {#each tickVals as tick, i (tick)}
    <g class="tick tick-{i}" transform="translate({k.xScale(tick)},{Math.max(...k.yRange)})">
      {#if gridlines !== false}
        <line class="gridline" y1={k.height * -1} y2="0" x1="0" x2="0" />
      {/if}
      {#if tickMarks === true}
        <line
          class="tick-mark"
          y1={0}
          y2={6}
          x1={xTick || isBandwidth ? k.xScale.bandwidth() / 2 : 0}
          x2={xTick || isBandwidth ? k.xScale.bandwidth() / 2 : 0}
        />
      {/if}
      <text
        x={xTick || isBandwidth ? k.xScale.bandwidth() / 2 : 0}
        y={yTick}
        dx=""
        dy=""
        text-anchor={textAnchor(i)}>{formatTick(tick)}</text
      >
    </g>
  {/each}
  {#if baseline === true}
    <line class="baseline" y1={k.height + 0.5} y2={k.height + 0.5} x1="0" x2={k.width} />
  {/if}
</g>

<style>
  .tick {
    font-size: 0.8em;
    font-weight: 500;
  }

  line,
  .tick line {
    stroke: #aaa;
    stroke-dasharray: 2;
  }

  .tick text {
    fill: var(--barbi-pink, #b91372);
  }

  .tick .tick-mark,
  .baseline {
    stroke-dasharray: 0;
  }
  /* This looks slightly better */
  .axis.snapTicks .tick:last-child text {
    transform: translateX(3px);
  }
  .axis.snapTicks .tick.tick-0 text {
    transform: translateX(-3px);
  }
</style>