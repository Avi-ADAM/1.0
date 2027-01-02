<script lang="ts">
  /**
   * A rikma drawn as living tissue: each partner is a cell of its own (a
   * nucleus inside a membrane), joined to the others by stitched threads — the
   * weave of the name, and the synapses of a neural net. A rikma with open
   * missions/resources shows an empty dashed cell: room for one more.
   *
   * A nucleus is the partner's profile picture, lazy-loaded; with no picture,
   * or one that fails to load, the drawn nucleus stays — never a grey
   * placeholder.
   *
   * Purely decorative (the card states the counts in words), so the whole
   * drawing is aria-hidden.
   */
  type Props = {
    /** Thumbnails of the first partners, in order; null = no picture. */
    pics: (string | null)[];
    membersCount: number;
    /** Whether the rikma has open missions or resources. */
    open: boolean;
    /** Varies the colours from card to card. */
    seed?: number;
  };
  let { pics, membersCount, open, seed = 0 }: Props = $props();

  const W = 320;
  const H = 110;
  /** Cell centres; the first is the larger one. */
  const SPOTS: [number, number][] = [
    [160, 55], [95, 32], [225, 32], [55, 78], [265, 78], [118, 92], [202, 92]
  ];
  const PALETTE = [
    { fill: 'rgba(238,232,170,.14)', ring: '#eee8aa', nucleus: '#f0c040' },
    { fill: 'rgb(var(--c-pink-200) / .14)', ring: 'rgb(var(--c-pink-200))', nucleus: 'var(--pink-l)' },
    { fill: 'rgba(204,251,241,.12)', ring: '#ccfbf1', nucleus: '#49f3df' }
  ];

  const count = $derived(Math.max(1, Math.min(membersCount, 6)));

  const cells = $derived(
    SPOTS.slice(0, count).map(([x, y], i) => {
      const big = i === 0;
      return {
        x,
        y,
        r: big ? 20 : 15,
        nucleusR: big ? 7 : 5,
        photoR: big ? 13 : 10,
        pic: pics[i] ?? null,
        ...PALETTE[(i + seed) % PALETTE.length]
      };
    })
  );

  const threads = $derived.by(() => {
    const out: { a: [number, number]; b: [number, number] }[] = [];
    for (let i = 1; i < count; i++) out.push({ a: SPOTS[0], b: SPOTS[i] });
    for (let i = 1; i + 2 < count; i++) out.push({ a: SPOTS[i], b: SPOTS[i + 2] });
    return out;
  });

  const emptySpot = $derived(open && count < SPOTS.length ? SPOTS[count] : null);
  const emptyFrom = $derived(SPOTS[count > 1 ? count - 1 : 0]);

  /** Pictures that failed to load fall back to the drawn nucleus. */
  let failed = $state<Record<number, true>>({});

  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
</script>

<!-- dir-ok: a drawing — the pictures sit on the SVG's own coordinates, which do not mirror. -->
<div class="cell-cluster" dir="ltr" aria-hidden="true">
  <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet">
    {#each threads as t, i (i)}
      <line
        x1={t.a[0]} y1={t.a[1]} x2={t.b[0]} y2={t.b[1]}
        stroke="#ff4d9e" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round" opacity="0.8"
      />
    {/each}
    {#if emptySpot}
      <line
        x1={emptyFrom[0]} y1={emptyFrom[1]} x2={emptySpot[0]} y2={emptySpot[1]}
        stroke="#ff0092" stroke-width="2" stroke-dasharray="2 4" stroke-linecap="round" opacity="0.55"
      />
    {/if}
    {#each cells as c, i (i)}
      <circle cx={c.x} cy={c.y} r={c.r} fill={c.fill} stroke={c.ring} stroke-width="1.5" />
      <circle cx={c.x} cy={c.y} r={c.nucleusR} fill={c.nucleus} />
      {#if c.pic && !failed[i]}
        <circle cx={c.x} cy={c.y} r={c.photoR + 0.75} fill="none" stroke={c.nucleus} stroke-width="1.5" />
      {/if}
    {/each}
    {#if emptySpot}
      <circle cx={emptySpot[0]} cy={emptySpot[1]} r="14" fill="none" stroke="#ff0092" stroke-width="1.5" stroke-dasharray="3 3" />
      <path
        d="M{emptySpot[0]} {emptySpot[1] - 6}v12M{emptySpot[0] - 6} {emptySpot[1]}h12"
        stroke="#ff4d9e" stroke-width="1.5" stroke-linecap="round"
      />
    {/if}
  </svg>
  {#each cells as c, i (i)}
    {#if c.pic && !failed[i]}
      <img
        src={c.pic}
        alt=""
        loading="lazy"
        decoding="async"
        style:inset-inline-start={pct(c.x - c.photoR, W)}
        style:top={pct(c.y - c.photoR, H)}
        style:width={pct(c.photoR * 2, W)}
        onerror={() => (failed = { ...failed, [i]: true })}
      />
    {/if}
  {/each}
</div>

<style>
  .cell-cluster {
    position: relative;
    width: 100%;
    max-width: 320px;
    margin-inline: auto;
    aspect-ratio: 320 / 110;
    filter: drop-shadow(0 0 6px rgba(255, 0, 146, 0.35));
  }
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  img {
    position: absolute;
    aspect-ratio: 1;
    height: auto;
    border-radius: 50%;
    object-fit: cover;
    background: #2a2520;
  }
</style>
