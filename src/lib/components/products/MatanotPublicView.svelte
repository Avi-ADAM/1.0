<script lang="ts">
  import { currencySymbol } from '$lib/money/format.js';
  import { useMoney, useRikmaCurrency } from '$lib/money/context.svelte';
  import Money from '$lib/components/money/Money.svelte';
  import { isRtl, t as translate } from '$lib/translations';
  import RichText from '$lib/celim/ui/richText.svelte';
  import { isJunkText } from '$lib/text/junkText';
  import { costAt, effectiveShape, hasGroupCurve, toBomLines, type CostShape } from '$lib/pooling/priceCurve';
  import { isEssenceOnly } from '$lib/pooling/bomPrice';

  type RecipeMissionRow = {
    id: string;
    attributes: {
      hoursPerUnit?: number;
      unitsPerProduct?: number;
      ratePerHour?: number;
      mode?: 'createNew' | 'consumeExisting';
      notes?: string | null;
      costShape?: CostShape | null;
      stepCapacity?: number | null;
      pendm?: { data?: { id: string; attributes: { name?: string; descrip?: string } } | null };
      mesimabetahalich?: { data?: { id: string; attributes: { name?: string; howmanyhoursalready?: number; hoursassinged?: number } } | null };
    };
  };

  type RecipeResourceRow = {
    id: string;
    attributes: {
      quantityPerUnit?: number;
      pricePerUnit?: number;
      priceMode?: string | null;
      kindOf?: string | null;
      mode?: 'createNew' | 'consumeExisting' | 'reuseSp';
      notes?: string | null;
      costShape?: CostShape | null;
      stepCapacity?: number | null;
      pmash?: { data?: { id: string; attributes: { name?: string } } | null };
      mashabetahalich?: { data?: { id: string; attributes: { name?: string; pricePerUnit?: number; kindOf?: string | null; descrip?: string } } | null };
    };
  };

  type Props = {
    matanot: {
      id: string;
      name?: string;
      desc?: string;
      price?: number;
      quant?: number;
      kindOf?: 'total' | 'daily' | 'monthly' | 'yearly' | 'unlimited';
      currency?: string | null;
      pricingMode?: 'fixed' | 'estimated' | 'quote';
      status_of_voting?: 'draft' | 'voting' | 'active' | 'archived';
      appruved?: boolean;
      estimatedPrice?: number;
      marginPct?: number;
      pic?: { data?: { attributes?: { url?: string } } | null };
      matanot_recipe_missions?: { data?: RecipeMissionRow[] } | null;
      matanot_recipe_resources?: { data?: RecipeResourceRow[] } | null;
      process?: { data?: { id: string; attributes?: { forums?: { data?: Array<{ id: string }> } | null } } | null };
    };
  };

  let { matanot }: Props = $props();
  const money = useMoney();
  const rikmaCur = useRikmaCurrency();
  const sym = $derived(currencySymbol(rikmaCur() ?? 'ILS', money.lang));

  const isComplex = $derived(matanot.pricingMode && matanot.pricingMode !== 'fixed');
  const showBom = $derived(isComplex);
  const missionRows = $derived(matanot.matanot_recipe_missions?.data ?? []);
  // Essence-only rows link the product to its stock; they are not part of the price (bomPrice.ts).
  const resourceRows = $derived((matanot.matanot_recipe_resources?.data ?? []).filter((r) => !isEssenceOnly(r.attributes)));

  // One unit bought directly is a group of one (PLAN_POOL_PRODUCT §3.2).
  const bom = $derived(
    toBomLines(
      missionRows.map((m) => m.attributes),
      resourceRows.map((r) => r.attributes)
    )
  );
  const bomSubtotal = $derived(costAt(bom, 1));
  // How each line behaves in a group — shown only when the product has a curve,
  // so a plain product's table reads exactly as before.
  const groupCurve = $derived(hasGroupCurve(bom));
  function shapeTag(a: { costShape?: CostShape | null; stepCapacity?: number | null }) {
    const { shape, k } = effectiveShape(a);
    return shape === 'stepped' ? $translate('pooling.tag.stepped', { capacity: k }) : $translate(`pooling.tag.${shape}`);
  }

  function statusLabel(s?: string) {
    if (s === 'draft') return $translate('products.view.statusDraft');
    if (s === 'voting') return $translate('products.view.statusVoting');
    if (s === 'active') return $translate('products.view.statusActive');
    if (s === 'archived') return $translate('products.view.statusArchived');
    return s ?? '';
  }
</script>

<div class="matanot-view" dir={$isRtl ? 'rtl' : 'ltr'}>
  {#if matanot.pic?.data?.attributes?.url}
    <img class="cover" src={matanot.pic.data.attributes.url} alt={matanot.name ?? ''} />
  {/if}

  <div class="head">
    <h1 class="title">{matanot.name}</h1>
    {#if matanot.status_of_voting}
      <span class="status status-{matanot.status_of_voting}">
        {statusLabel(matanot.status_of_voting)}
      </span>
    {/if}
  </div>

  {#if !isJunkText(matanot.desc)}
    <div class="desc">
      <RichText outpot={matanot.desc} editable={false} />
    </div>
  {/if}

  {#if showBom}
    <section class="bom">
      <h2>{$translate('products.view.bomTitle')}</h2>

      <div class="bom-group">
        <h3>{$translate('products.view.missions')}</h3>
        {#if missionRows.length === 0}
          <div class="empty">{$translate('products.view.noBom')}</div>
        {:else}
          <table>
            <thead>
              <tr>
                <th></th>
                <th>{$translate('products.view.hoursPerUnit')}</th>
                <th>{$translate('products.view.unitsPerProduct')}</th>
                <th>{$translate('products.view.ratePerHour', { sym })}</th>
              </tr>
            </thead>
            <tbody>
              {#each missionRows as row (row.id)}
                {@const a = row.attributes}
                {@const name =
                  a.mesimabetahalich?.data?.attributes?.name ??
                  a.pendm?.data?.attributes?.name ??
                  '-'}
                <tr>
                  <td>{name}{#if groupCurve}<span class="shape-tag">{shapeTag(a)}</span>{/if}</td>
                  <td>{a.hoursPerUnit ?? 0}</td>
                  <td>{a.unitsPerProduct ?? 1}</td>
                  <td>{a.ratePerHour ?? 0}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        {/if}
      </div>

      <div class="bom-group">
        <h3>{$translate('products.view.resources')}</h3>
        {#if resourceRows.length === 0}
          <div class="empty">{$translate('products.view.noBom')}</div>
        {:else}
          <table>
            <thead>
              <tr>
                <th></th>
                <th>{$translate('products.view.quantity')}</th>
                <th>{$translate('products.view.pricePer', { sym })}</th>
              </tr>
            </thead>
            <tbody>
              {#each resourceRows as row (row.id)}
                {@const a = row.attributes}
                {@const name =
                  a.mashabetahalich?.data?.attributes?.name ??
                  a.pmash?.data?.attributes?.name ??
                  '-'}
                <tr>
                  <td>{name}{#if groupCurve}<span class="shape-tag">{shapeTag(a)}</span>{/if}</td>
                  <td>{a.quantityPerUnit ?? 0}</td>
                  <td>{a.pricePerUnit ?? 0}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        {/if}
      </div>

      <div class="summary">
        <div class="row">
          <span>{$translate('products.view.subtotal')}</span>
          <strong><Money amount={bomSubtotal} /></strong>
        </div>
        {#if matanot.marginPct}
          <div class="row">
            <span>{$translate('products.view.margin')}</span>
            <strong>{matanot.marginPct}%</strong>
          </div>
        {/if}
        <div class="row total">
          <span>{$translate('products.view.estimated')}</span>
          <strong>
            <Money amount={Number(matanot.estimatedPrice ?? 0)} entry={matanot} />
          </strong>
        </div>
      </div>
    </section>
  {/if}
</div>

<style>
  .shape-tag {
    display: inline-block;
    margin-inline-start: 6px;
    padding: 0 6px;
    border: 1px solid var(--surface-line);
    border-radius: 99px;
    font-size: 0.7rem;
    color: var(--surface-muted);
    white-space: nowrap;
  }
  /* Opaque on purpose: this view sits on a white card on /gift and in the lev
     card, and on a near-black var(--s1) on /deals/request, in the same theme.
     Taking the ink from the page (--text) read 1.25:1 on the white ones in
     personal light, so it paints the surface its own ink is guaranteed on. */
  .matanot-view {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.75rem;
    border: 1px solid var(--surface-line);
    border-radius: 12px;
    background: var(--surface);
    color: var(--surface-ink);
  }
  .cover {
    width: 100%;
    max-height: 280px;
    object-fit: cover;
    border-radius: 12px;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  .title {
    color: var(--surface-accent);
    font-size: 1.4rem;
    font-weight: 700;
    margin: 0;
  }
  .status {
    font-size: 0.75rem;
    font-weight: 700;
    padding: 2px 10px;
    border-radius: 99px;
    border: 1px solid var(--surface-line);
    background: var(--surface-2);
    color: var(--surface-accent);
  }
  .status-active { color: #15803d; border-color: #15803d; }
  :global(html.dark) .status-active { color: #6fcf97; border-color: #6fcf97; }
  .status-voting { border-color: var(--surface-accent); }
  .status-archived { color: var(--surface-muted); }
  .desc :global(p) { margin: 0; }

  .bom {
    background: var(--surface-2);
    border: 1px solid var(--surface-line);
    border-radius: 12px;
    padding: 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .bom h2 {
    margin: 0;
    color: var(--surface-accent);
    font-size: 1.05rem;
  }
  .bom-group h3 {
    margin: 0 0 4px 0;
    font-size: 0.9rem;
    color: var(--surface-ink);
  }
  .bom-group table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.85rem;
  }
  .bom-group th,
  .bom-group td {
    border-bottom: 1px solid var(--surface-line);
    padding: 4px 6px;
    text-align: start;
  }
  .bom-group th { color: var(--surface-muted); font-weight: 600; }
  .empty { color: var(--surface-muted); font-size: 0.8rem; }

  .summary {
    display: flex;
    flex-direction: column;
    gap: 4px;
    border-top: 1px dashed var(--surface-line);
    padding-top: 6px;
  }
  .summary .row {
    display: flex;
    justify-content: space-between;
  }
  .summary .total {
    font-size: 1.05rem;
    color: var(--surface-accent);
  }
</style>
