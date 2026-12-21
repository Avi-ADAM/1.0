<!-- Amounts compared: one bar a row, the number at its end. One hue, so nothing is told by colour alone. -->
<script lang="ts">
  import { bcp47 } from './format';
  import { locale } from '$lib/translations';

  let { rows }: { rows: { key: string; label: string; value: number; href?: string; member?: boolean }[] } = $props();
  let max = $derived(Math.max(1, ...rows.map((r) => r.value)));
  let nf = $derived(new Intl.NumberFormat(bcp47($locale)));
</script>

<ul class="flex flex-col gap-3">
  {#each rows as r (r.key)}
    <li>
      {#if r.href}<a class="hover:underline" href={r.href} dir={r.member ? 'auto' : undefined}>{r.label}</a>
      {:else}<span dir={r.member ? 'auto' : undefined}>{r.label}</span>{/if}
      <div class="mt-1 flex items-center gap-3">
        <span class="h-3 flex-1"><span class="block h-3 min-w-[2px] rounded-e bg-barbi" style:width="{(r.value / max) * 100}%"></span></span>
        <span class="min-w-[3.5rem] font-bold tabular-nums">{nf.format(r.value)}</span>
      </div>
    </li>
  {/each}
</ul>
