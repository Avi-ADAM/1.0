<script>
	// 	Note: Due to REPL limitations, full responsiveness may not work here. Download the example from here or from the website (https://layercake.graphics/example/BarStacked) and run locally to get all features.
	
	import { LayerCake, Svg, flatten, stack } from 'layercake';
	import { scaleBand, scaleOrdinal } from 'd3-scale';
	import { format, precisionFixed } from 'd3-format';

	import BarStacked from './BarStacked.svelte';
	import AxisX from './AxisX.svelte';
	import AxisY from './AxisY.svelte';

	let { datai } = $props();

	const xKey = [0, 1];
  const yKey = 'leb';
  const zKey = 'key';

  const seriesColors = ['rgb(var(--hot-rgb))', '#EEE8AA', '#c4e2ed', '#f7f6e3'];

  const seriesNames = $derived(
    Object.keys(datai[0] ?? {}).filter((d) => d !== yKey)
  );

  const chartData = $derived.by(() => {
    const names = seriesNames;
    return datai.map((d) => {
      const row = { ...d };
      names.forEach((name) => {
        row[name] = +row[name];
      });
      return row;
    });
  });

  const formatTickX = (d) => {
    if (!Number.isFinite(d)) return '';
    if (d === 0) return '0'; // d3-format has no precision for zero, and throws
    const p = precisionFixed(Math.abs(d));
    return format(`.${p}s`)(d);
  };

  const stackedData = $derived(stack(chartData, seriesNames));
</script>

<style>
	/*
		The wrapper div needs to have an explicit width and height in CSS.
		It can also be a flexbox child or CSS grid element.
		The point being it needs dimensions since the <LayerCake> element will
		expand to fill it.
	*/
	.chart-container {
		width: 100%;
		height: 150px;
	}
</style>

<div class="chart-container">
	<LayerCake
		padding={{ top: 0, bottom: 20, left: 30 }}
		x={xKey}
		y={d => d.data[yKey]}
		z={zKey}
		yScale={scaleBand().paddingInner([0.05])}
		yDomainSort={true}
		zScale={scaleOrdinal()}

		zDomain={seriesNames}
		zRange={seriesColors}
		flatData={flatten(stackedData)}
		data={stackedData}
	>
		<Svg>
			<AxisX
				baseline={true}
				snapTicks={true}
				formatTick={formatTickX}
			/>
			<AxisY
				gridlines={false}
			/>
			<BarStacked/>
		</Svg>
	</LayerCake>
</div>
