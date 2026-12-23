<!--
  "Of which ₪100 is for the risk": the part of an hourly value the rikma agreed on
  for the risk ($lib/missions/riskRate). Renders nothing when there is none, so it
  can sit beside every hourly value.
-->
<script lang="ts">
  import { t } from '$lib/translations';
  import { useFormatMoney, useProjectCurrency } from '$lib/money/context.svelte';
  import { riskPart } from '$lib/missions/riskRate';

  type Props = {
    perhour: number | string | null | undefined;
    baseRate: number | string | null | undefined;
    projectId?: string | number | null;
    class?: string;
  };

  let { perhour, baseRate, projectId = null, class: klass = 'text-sm opacity-80' }: Props = $props();

  const fmt = useFormatMoney();
  const currencyOf = useProjectCurrency();
  const part = $derived(riskPart(perhour, baseRate));
</script>

{#if part > 0}
  <span class={klass}>{$t('mission.risk.part', { amount: fmt(part, currencyOf(projectId)) })}</span>
{/if}
