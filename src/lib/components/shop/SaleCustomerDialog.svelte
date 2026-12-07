<script lang="ts">
  /**
   * Say whose payment a sale was (`setSaleCustomerRef`,
   * PLAN_EXTERNAL_SUBSCRIPTIONS S6). The tag is the shop's or the
   * subscription system's own id for the customer — the same one its API
   * sends on orders — so a sale reported by hand can be found again with
   * that customer's other payments. Any member may tag, change or remove it;
   * the amount, holder and split never move, so nobody is asked.
   */
  import { t } from '$lib/translations';
  import { toast } from 'svelte-sonner';
  import { invalidate } from '$app/navigation';
  import { executeAction } from '$lib/client/actionClient';
  import type { ShopSaleRow } from '$lib/shop/manage';
  import { shopOrdersKey } from '$lib/shop/keys';
  import ShopSheet from './ShopSheet.svelte';

  let {
    open = $bindable(false),
    sale,
    projectId
  }: { open?: boolean; sale: ShopSaleRow | null; projectId: string } = $props();

  // Same alphabet the server keeps (`customerRefOf`), so the sheet says it first.
  const REF_RE = /^[A-Za-z0-9._:@\-]{1,64}$/;

  let ref = $state('');
  let busy = $state(false);
  let failed = $state(false);
  let invalid = $state(false);

  // Each time the sheet opens it starts from what the sale has now.
  $effect(() => {
    if (open) {
      ref = sale?.customerRef ?? '';
      failed = false;
      invalid = false;
    }
  });

  async function send(customerRef: string, doneKey: 'shop.sales.tag.saved' | 'shop.sales.tag.removed') {
    if (!sale) return;
    busy = true;
    failed = false;
    const res = await executeAction(
      'setSaleCustomerRef' as any,
      { projectId, saleId: sale.id, customerRef },
      { showErrorToast: false }
    ).catch(() => null);
    busy = false;
    if (res?.success) {
      open = false;
      toast.success($t(doneKey));
      invalidate(shopOrdersKey(projectId));
    } else {
      failed = true;
    }
  }

  function save() {
    const v = ref.trim();
    invalid = !REF_RE.test(v);
    if (invalid) return;
    send(v, 'shop.sales.tag.saved');
  }
</script>

<ShopSheet bind:open label={$t('shop.sales.tag.title')}>
  <form
    class="sc"
    onsubmit={(e) => {
      e.preventDefault();
      save();
    }}
  >
    <h2 class="sh-title sc-title">{$t('shop.sales.tag.title')}</h2>
    {#if sale}
      <p class="sc-sale">{sale.productName ?? '—'}</p>
    {/if}
    <p>{$t('shop.sales.tag.body')}</p>
    <label class="sh-field">
      {$t('shop.sales.tag.label')}
      <input
        class="sh-input"
        bind:value={ref}
        maxlength="64"
        dir="ltr"
        autocomplete="off"
        spellcheck="false"
        aria-invalid={invalid}
      />
    </label>
    {#if invalid}<p class="sc-err" role="alert">{$t('shop.sales.tag.invalid')}</p>{/if}
    {#if failed}<p class="sc-err" role="alert">{$t('shop.sales.tag.failed')}</p>{/if}
    <div class="sc-actions">
      {#if sale?.customerRef}
        <button type="button" class="sh-btn sh-btn-quiet sc-remove" onclick={() => send('', 'shop.sales.tag.removed')} disabled={busy}>
          {$t('shop.sales.tag.remove')}
        </button>
      {/if}
      <button type="button" class="sh-btn sh-btn-quiet" onclick={() => (open = false)} disabled={busy}>{$t('shop.sales.tag.close')}</button>
      <button type="submit" class="sh-btn sh-btn-primary" disabled={busy}>{$t('shop.sales.tag.save')}</button>
    </div>
  </form>
</ShopSheet>

<style>
  .sc {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .sc-title {
    font-size: 22px;
  }
  .sc p {
    font-size: 14px;
    line-height: 1.6;
  }
  .sc-sale {
    font-weight: 600;
  }
  .sc-err {
    color: var(--sh-accent-ink) !important;
    font-weight: 600;
  }
  .sc-actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    flex-wrap: wrap;
  }
  .sc-remove {
    margin-inline-end: auto;
    color: var(--sh-accent-ink);
  }
</style>
