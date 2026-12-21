<!--
  A post's views over time: one line, its last number at the end, and the
  number of any day under the pointer or the arrow keys. The measurements
  table beside it holds the same numbers.
-->
<script lang="ts">
  import { locale, t } from '$lib/translations';
  import { dayDiff, num, type Snapshot } from '$lib/plugins/hosted/promo/model';
  import { bcp47, day } from './format';

  let { snaps, label }: { snaps: readonly Snapshot[]; label: string } = $props();

  const W = 560;
  const H = 150;
  const PAD = { top: 26, bottom: 26, side: 34 };

  let points = $derived.by(() => {
    const rows = snaps.flatMap((s) => {
      const views = num(s.views);
      return views === null ? [] : [{ on: s.measuredOn, views }];
    });
    if (rows.length < 2) return [];
    const span = dayDiff(rows[0].on, rows[rows.length - 1].on) || 1;
    const max = Math.max(1, ...rows.map((r) => r.views));
    return rows.map((r) => ({
      ...r,
      x: PAD.side + ((dayDiff(rows[0].on, r.on) ?? 0) / span) * (W - PAD.side * 2),
      y: H - PAD.bottom - (r.views / max) * (H - PAD.top - PAD.bottom)
    }));
  });
  let nf = $derived(new Intl.NumberFormat(bcp47($locale)));
  let at = $state<number | null>(null);
  let shown = $derived(points.length ? points[Math.min(at ?? points.length - 1, points.length - 1)] : null);

  function near(e: PointerEvent & { currentTarget: SVGSVGElement }) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * W;
    at = points.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(points[best].x - x) ? i : best), 0);
  }
  function step(e: KeyboardEvent) {
    const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    at = Math.min(points.length - 1, Math.max(0, (at ?? points.length - 1) + by));
  }
</script>

{#if shown}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <svg
    class="w-full rounded-lg"
    viewBox="0 0 {W} {H}"
    role="img"
    tabindex="0"
    aria-label={$t('promo.growthOf', { name: label, views: nf.format(shown.views), date: day(shown.on, $locale) })}
    onpointermove={near}
    onpointerleave={() => (at = null)}
    onkeydown={step}
  >
    <line x1={PAD.side} x2={W - PAD.side} y1={H - PAD.bottom} y2={H - PAD.bottom} stroke="var(--surface-line)" />
    <polygon
      points="{points[0].x},{H - PAD.bottom} {points.map((p) => `${p.x},${p.y}`).join(' ')} {points[points.length - 1].x},{H - PAD.bottom}"
      fill="var(--barbi-pink)"
      fill-opacity="0.1"
    />
    <polyline
      points={points.map((p) => `${p.x},${p.y}`).join(' ')}
      fill="none"
      stroke="var(--barbi-pink)"
      stroke-width="2"
      stroke-linejoin="round"
      stroke-linecap="round"
    />
    {#if at !== null}<line x1={shown.x} x2={shown.x} y1={PAD.top - 4} y2={H - PAD.bottom} stroke="var(--surface-muted)" />{/if}
    <circle cx={shown.x} cy={shown.y} r="5" fill="var(--barbi-pink)" stroke="var(--surface-2)" stroke-width="2" />
    <text class="num" x={shown.x} y={Math.max(16, shown.y - 12)}>{nf.format(shown.views)}</text>
    {#if shown.x - points[0].x > 120}<text class="axis" x={points[0].x + 10} y={H - 7}>{day(points[0].on, $locale)}</text>{/if}
    <text class="axis" x={shown.x} y={H - 7}>{day(shown.on, $locale)}</text>
  </svg>
{/if}

<style>
  text {
    text-anchor: middle;
    fill: var(--surface-ink);
  }
  .num {
    font-size: 16px;
    font-weight: 700;
  }
  .axis {
    font-size: 14px;
    fill: var(--surface-muted);
  }
</style>
