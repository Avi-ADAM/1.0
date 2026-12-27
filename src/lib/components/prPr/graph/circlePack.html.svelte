<script>
  import { stratify, pack, hierarchy } from 'd3-hierarchy'
  import { getLayerCakeContext } from 'layercake';
  import { format } from 'd3-format';
  const titleCase = d => d.replace(/^\w/, w => w.toUpperCase());
  const commas = format(',');
  // Not destructured: layercake reads are reactive only through the object.
  const k = getLayerCakeContext();

  /**
   * @typedef {Object} Props
   * @property {string} [idKey]
   * @property {any} [parentKey]
   * @property {string} [valueKey]
   * @property {any} [labelVisibilityThreshold]
   * @property {string} [fill]
   * @property {string} [stroke]
   * @property {number} [strokeWidth]
   * @property {string} [textColor]
   * @property {string} [textStroke]
   * @property {number} [textStrokeWidth]
   * @property {any} [sortBy] - 'depth' is also a popular choice
   * @property {number} [spacing]
   */

  /** @type {Props} */
  let {
    idKey = 'id',
    parentKey,
    valueKey = 'value',
    labelVisibilityThreshold = r => r > 25,
    fill = '#fff',
    stroke = '#999',
    strokeWidth = 1,
    textColor = '#333',
    textStroke = '#000',
    textStrokeWidth = 0,
    sortBy = (a, b) => b.value - a.value,
    spacing = 0
  } = $props();

  /* --------------------------------------------
   * This component will automatically group your data
   * into one group if no `parentKey` was passed in.
   * Stash k.data here so we can add our own parent
   * if there's no `parentKey`
   */

   let parent = $derived(parentKey !== undefined ? {} : { [idKey]: 'all' });
   let dataset = $derived(parentKey !== undefined ? k.data : [...k.data, parent]);

   let stratifier = $derived(
    stratify()
      .id(d => d[idKey])
      .parentId(d => {
        if (d[idKey] === parent[idKey]) return '';
        if (parentKey === undefined) return parent[idKey];
        return d[parentKey];
      })
  );
  let descendants = $derived(
    pack()
      .size([k.width, k.height])
      .padding(spacing)(
        hierarchy(stratifier(dataset))
          .sum(d => {
            return d.data[valueKey] || 1;
          })
          .sort(sortBy)
      )
      .descendants()
  );
</script>

<div class="circle-pack" data-has-parent-key="{parentKey !== undefined}">
  {#each descendants as d}
    <div
      class="circle-group"
      data-id={d.data.id}
      data-visible="{labelVisibilityThreshold(d.r)}"
    >
      <div
        class="circle"
        style="left:{d.x}px;top:{d.y}px;width:{d.r * 2}px;height:{d.r * 2}px;background-color:{fill};border: {strokeWidth}px solid {stroke};"
></div>
        <div
          class="text-group"
          style="
            color:{textColor};
            text-shadow:
              -{textStrokeWidth}px -{textStrokeWidth}px 0 {textStroke},
              {textStrokeWidth}px -{textStrokeWidth}px 0 {textStroke},
              -{textStrokeWidth}px {textStrokeWidth}px 0 {textStroke},
              {textStrokeWidth}px {textStrokeWidth}px 0 {textStroke};
            left:{d.x}px;
            top:{d.y - (labelVisibilityThreshold(d.r) ? 0 : (d.r + 4))}px;
          "
        >
          <div class="text">{titleCase(d.data.id)}</div>
          {#if d.data.data[valueKey]}
            <div class="text value" >{commas(d.data.data[valueKey])}</div>
          {/if}
        </div>
    </div>
  {/each}
</div>

<style>
  .circle-pack {
    position: relative;
    width: 100%;
    height: 100%;
  }
  .circle,
  .text-group {
    position: absolute;
  }
  .circle {
    transform: translate(-50%, -50%);
  }
  /* Hide the root node if we want, useful if we are creating our own root */
  .circle-pack[data-has-parent-key="false"]  .circle-group[data-id="all"] {
    display: none;
  }
 .circle-group:hover {
    z-index: 9999;
  } 
  .circle-group[data-visible="false"] .text-group {
    display: none;
    padding: 4px 7px;
    background: #fff;
    border: 1px solid #ccc;
    transform: translate(-50%, -100%);
    top: -4px;
  }
  .circle-group[data-visible="false"]:hover .text-group {
    z-index: 999;
    display: block !important;
    /* On hover, set the text color to black and eliminate the shadow */
    text-shadow: none !important;
    color: #000 !important;
  }
  .circle-group[data-visible="false"]:hover .circle {
    border-color: #000 !important;
  }
  .text-group {
    width: auto;
    top: 50%;
    left: 50%;
    text-align: center;
    transform: translate(-50%, -50%);
    white-space: nowrap;
    pointer-events: none;
    cursor: pointer;
    line-height: 22px;
  }
  .text {
    max-width: 100%;
    font-size: 100%;
    /* text-shadow: -1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff, 1px 1px 0 #fff; */
  }
  .text.value{
    font-size: 22px;
  }
  .circle {
    border-radius: 50%;
    top: 0;
    left: 0;
  }
</style>