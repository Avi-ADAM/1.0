<script>
  import { untrack } from 'svelte';
  import { goto } from '$app/navigation';
  import { MapPin } from '@lucide/svelte';
  import RichText from '$lib/celim/ui/richText.svelte';
  import Spinner from '$lib/celim/Spinner.svelte';
  import LocationPicker from '$lib/components/location/LocationPicker.svelte';
  import Money from '$lib/components/money/Money.svelte';
  import OptionRow from '$lib/components/prPr/missionForm/OptionRow.svelte';
  import { executeAction } from '$lib/client/actionClient';
  import { DEFAULT_CURRENCY } from '$lib/money/currencies';
  import { currencySymbol } from '$lib/money/format';
  import { homeRikmaName } from '$lib/offerings/homeRikmaName';
  import { UNLIMITED } from '$lib/prefill/productDraft';
  import { locationOf } from '$lib/shop/productEditor';
  import { locale, t } from '$lib/translations';

  /**
   * A product an agent prepared (`/me?action=createproduct&draft=…`), as its buyer will
   * see it, with every field open to change and a plain list of what will be created in
   * the member's name. Nothing exists before the publish button; it sends the draft's
   * key, so a double click, a refresh or the same link again makes no second product.
   *
   * @type {{
   *   page: import('$lib/server/prefill/productDraftPage').ProductDraftPage,
   *   username?: string,
   *   onClose: () => void
   * }}
   */
  let { page, username = '', onClose } = $props();

  // The draft is where the form starts; from there the form is the member's.
  const start = untrack(() => page.draft);
  let name = $state(start?.name ?? '');
  let descrip = $state(start?.descrip ?? '');
  let price = $state(/** @type {number | null} */ (start?.price ?? null));
  let unlimited = $state(start?.quant === UNLIMITED);
  let quant = $state(/** @type {number | null} */ (start?.quant && start.quant > 0 ? start.quant : null));
  let kindOf = $state(/** @type {string} */ (start?.kindOf ?? 'total'));
  let place = $state(
    /** @type {import('$lib/components/location/LocationPicker.svelte').LocationValue} */ ({
      location_mode: start?.location?.location_mode ?? 'unspecified',
      isOnline: start?.location?.location_mode === 'online',
      lat: start?.location?.lat ?? null,
      lng: start?.location?.lng ?? null,
      radius: start?.location?.radius ?? 15,
      location_hint: start?.location?.location_hint ?? ''
    })
  );
  // The map opens by itself when the draft names a physical place and no point on it.
  let placeOpen = $state(
    untrack(() => ['onsite', 'hybrid'].includes(place.location_mode) && place.lat == null)
  );
  let host = $state(/** @type {'home' | 'new'} */ (start?.rikmaName ? 'new' : 'home'));
  let rikmaName = $state(start?.rikmaName ?? '');

  let cover = $state(untrack(() => page.cover));
  let picId = $state(/** @type {string | null} */ (start?.picId ?? null));
  let coverUrl = $state(/** @type {string | null} */ (start?.picId ? null : (start?.coverUrl ?? null)));
  let coverBroken = $state(false);
  let uploading = $state(false);
  let picError = $state(false);

  let publishing = $state(false);
  let error = $state('');

  const currency = $derived((host === 'home' && page.home?.currency) || DEFAULT_CURRENCY);
  const missing = $derived(
    [
      !name.trim() && $t('offerings.review.mName'),
      !(Number(price) > 0) && $t('offerings.review.mPrice'),
      !unlimited && !(Number.isInteger(quant) && Number(quant) > 0) && $t('offerings.review.mQuant'),
      host === 'new' && !rikmaName.trim() && $t('offerings.review.mRikma')
    ].filter(Boolean)
  );

  const KINDS = ['total', 'monthly', 'yearly', 'daily', 'unlimited'];
  const input =
    'mt-1 w-full rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-gray-900 dark:text-gray-100 focus:border-barbi focus:outline-none disabled:opacity-50';
  const label = 'text-xs font-semibold text-gray-600 dark:text-gray-300';
  const card =
    'rounded-xl border border-gray-100 bg-white p-5 shadow-lg dark:border-gray-700 dark:bg-gray-800';

  /** @param {Event & { currentTarget: HTMLInputElement }} e */
  async function pickPicture(e) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    uploading = true;
    picError = false;
    try {
      const body = new FormData();
      body.append('files', file);
      const res = await fetch('/api/upload', { method: 'POST', body });
      const stored = res.ok ? (await res.json())?.[0] : null;
      if (!stored?.id || !stored.url) throw new Error(`upload ${res.status}`);
      picId = String(stored.id);
      cover = stored.url;
      coverUrl = null;
      coverBroken = false;
    } catch (err) {
      console.warn('[ProductDraftReview] picture upload failed', err);
      picError = true;
    }
    uploading = false;
  }

  function removePicture() {
    cover = picId = coverUrl = null;
    coverBroken = picError = false;
  }

  // Online has no place: a point or an address chosen before switching to it stays behind.
  const location = $derived(
    locationOf(place.location_mode === 'online' ? { location_mode: 'online' } : place)
  );
  const placeStatus = $derived.by(() => {
    if (!location) return $t('offerings.review.placeNone');
    const mode = {
      online: $t('offerings.review.placeOnline'),
      onsite: $t('offerings.review.placeOnsite'),
      hybrid: $t('offerings.review.placeHybrid'),
      unspecified: ''
    }[location.location_mode];
    const where = location.location_hint || (location.lat != null && $t('offerings.compose.locationSelected'));
    return [mode, where].filter(Boolean).join(' · ');
  });

  async function publish() {
    if (publishing || uploading || missing.length) return;
    publishing = true;
    error = '';
    const result = await executeAction('createPersonalMatanot', {
      draftKey: page.draftKey,
      name: name.trim(),
      descrip,
      price: Number(price),
      quant: unlimited ? UNLIMITED : Number(quant),
      kindOf,
      ...(picId ? { picId } : coverUrl ? { coverUrl } : {}),
      ...(location ? { location } : {}),
      ...(host === 'new' ? { newRikmaName: rikmaName.trim() } : {})
    }).catch((e) => ({ success: false, data: null, error: { message: e?.message } }));

    if (result.success && result.data?.matanotId) {
      // Replaces the draft in the history, so "back" does not reopen it.
      await goto(`/gift/${result.data.matanotId}`, { replace: true });
      return;
    }
    error = result.error?.message || '';
    publishing = false;
  }
</script>

{#if page.published && !publishing}
  <main class="mx-auto flex min-h-[70vh] max-w-lg flex-col justify-center px-4 py-10">
    <section class="{card} space-y-3 text-center">
      <h1 class="text-2xl font-bold text-barbi">{$t('offerings.review.doneTitle')}</h1>
      <p class="text-gray-600 dark:text-gray-300">{$t('offerings.review.doneBody')}</p>
      <div class="flex flex-wrap justify-center gap-3 pt-2">
        <a
          href={`/gift/${page.published}`}
          class="rounded-xl bg-gradient-to-r from-barbi to-mpink px-5 py-2.5 font-bold text-white"
          >{$t('offerings.review.doneOpen')}</a
        >
        <button class="rounded-xl border border-gray-300 px-5 py-2.5 font-semibold text-gray-700 dark:border-gray-600 dark:text-gray-200" onclick={onClose}>
          {$t('offerings.review.doneBack')}
        </button>
      </div>
    </section>
  </main>
{:else}
  <main class="mx-auto max-w-5xl px-4 pb-28 pt-6 text-start">
    <header class="{card} mb-6">
      {#if start}<p class="text-sm font-semibold text-gray-600 dark:text-gold">{$t('offerings.review.eyebrow')}</p>{/if}
      <h1 class="text-3xl font-extrabold text-barbi">{$t('offerings.review.title')}</h1>
      <p class="mt-1 text-gray-700 dark:text-gray-200">{$t('offerings.review.lede')}</p>
      {#if page.unreadable}
        <p class="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-100" role="alert">
          {$t('offerings.review.unreadable')}
        </p>
      {/if}
    </header>

    <div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
      <!-- What the buyer sees: the same parts, in the same order, as /gift/<id> -->
      <section class="lg:col-start-2 lg:row-start-1" aria-labelledby="pdr-preview">
        <div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
          <h2 id="pdr-preview" class="bg-gray-50 px-5 py-2 text-sm font-bold text-gray-700 dark:bg-gray-700/50 dark:text-gray-200">{$t('offerings.review.preview')}</h2>
          {#if cover && !coverBroken}
            <img src={cover} alt={name} referrerpolicy="no-referrer" onerror={() => (coverBroken = true)} class="h-56 w-full object-cover" />
          {/if}
          <div class="p-5">
            <h3 dir="auto" class="mb-3 border-b-2 border-barbi/20 pb-2 text-2xl font-bold text-barbi">
              {name.trim() || $t('offerings.review.noName')}
            </h3>
            {#if descrip}
              <div class="prose mb-4 max-w-none text-gray-600 dark:prose-invert dark:text-gray-300">
                <RichText outpot={descrip} editable={false} />
              </div>
            {/if}
            <p class="w-fit rounded-lg bg-gray-50 p-3 text-xl font-bold text-gray-800 dark:bg-gray-700/50 dark:text-gray-100">
              {#if Number(price) > 0}
                <Money amount={price} {currency} />
                <span class="text-sm font-normal text-gray-500 dark:text-gray-300">
                  {#if kindOf === 'daily'}{$t('offerings.products.kind_daily')}
                  {:else}{$t(`pages.gift.${kindOf === 'total' ? 'perUnit' : kindOf}`)}{/if}
                </span>
              {:else}
                <span class="text-sm font-normal text-gray-500 dark:text-gray-300">{$t('offerings.review.noPrice')}</span>
              {/if}
            </p>
            {#if unlimited || Number(quant) > 0}
              <p class="mt-3 w-fit rounded-full bg-barbi/10 px-3 py-1 text-sm font-medium text-barbi">
                {unlimited ? $t('offerings.compose.unlimitedQuant') : `${quant} ${$t('pages.gift.left')}`}
              </p>
            {/if}
          </div>
        </div>
      </section>

      <section class="{card} space-y-4 lg:col-start-1 lg:row-span-2 lg:row-start-1" aria-labelledby="pdr-edit">
        <h2 id="pdr-edit" class="text-lg font-bold text-gray-900 dark:text-gray-100">{$t('offerings.review.edit')}</h2>
        <label class="block">
          <span class={label}>{$t('offerings.products.name')}</span>
          <input type="text" dir="auto" maxlength="120" bind:value={name} class={input} />
        </label>
        <div>
          <span class={label}>{$t('offerings.products.descrip')}</span>
          <div class="mt-1"><RichText bind:outpot={descrip} /></div>
        </div>

        <div>
          <span class={label}>{$t('offerings.review.picture')}</span>
          <div class="mt-1 flex flex-wrap items-center gap-2">
            <label class="cursor-pointer rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 focus-within:border-barbi hover:border-barbi dark:border-gray-600 dark:text-gray-200">
              {uploading
                ? $t('offerings.review.uploading')
                : cover
                  ? $t('offerings.review.picChange')
                  : $t('offerings.review.picAdd')}
              <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" disabled={uploading} onchange={pickPicture} />
            </label>
            {#if cover}
              <button class="px-2 py-2 text-sm text-gray-600 underline dark:text-gray-300" onclick={removePicture}>{$t('offerings.review.picRemove')}</button>
            {/if}
          </div>
          {#if picError}
            <p class="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">{$t('offerings.review.picFailed')}</p>
          {:else if coverBroken}
            <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">{$t('offerings.review.picBroken')}</p>
          {/if}
        </div>

        <div class="grid grid-cols-2 gap-3">
          <label class="block">
            <span class={label}>{$t('offerings.products.price')} ({currencySymbol(currency, $locale)})</span>
            <input type="number" min="0" step="any" bind:value={price} class={input} />
          </label>
          <label class="block">
            <span class={label}>{$t('offerings.products.kind')}</span>
            <select bind:value={kindOf} class={input}>
              {#each KINDS as k (k)}<option value={k}>{$t(`offerings.products.kind_${k}`)}</option>{/each}
            </select>
          </label>
        </div>

        <div>
          <label class="block">
            <span class={label}>{$t('offerings.products.quant')}</span>
            <input type="number" min="1" step="1" bind:value={quant} disabled={unlimited} class={input} />
          </label>
          <label class="mt-2 flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-100">
            <input type="checkbox" bind:checked={unlimited} class="h-4 w-4 accent-[#c8155f]" />
            {$t('offerings.compose.unlimitedQuant')}
          </label>
          <p class="mt-1 text-xs text-gray-600 dark:text-gray-300">{$t('offerings.review.quantHelp')}</p>
        </div>

        <OptionRow icon={MapPin} title={$t('offerings.review.place')} status={placeStatus} bind:open={placeOpen}>
          <LocationPicker
            bind:value={place}
            label={$t('offerings.compose.locationTitle')}
            helper={$t('offerings.compose.locationHelper')}
            height="280px"
          />
        </OptionRow>

        <fieldset>
          <legend class={label}>{$t('offerings.review.where')}</legend>
          <div class="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-800 dark:text-gray-100">
            <label class="flex items-center gap-2"><input type="radio" name="pdr-host" value="home" bind:group={host} class="accent-[#c8155f]" />{$t('offerings.review.whereHome')}</label>
            <label class="flex items-center gap-2"><input type="radio" name="pdr-host" value="new" bind:group={host} class="accent-[#c8155f]" />{$t('offerings.review.whereNew')}</label>
          </div>
          {#if host === 'new'}
            <label class="mt-2 block">
              <span class={label}>{$t('offerings.flow.rikma_name')}</span>
              <input type="text" dir="auto" maxlength="100" bind:value={rikmaName} class={input} />
            </label>
          {/if}
        </fieldset>
      </section>

      <section class="{card} space-y-3 lg:col-start-2" aria-labelledby="pdr-makes">
        <h2 id="pdr-makes" class="text-lg font-bold text-gray-900 dark:text-gray-100">{$t('offerings.review.makes')}</h2>
        <ul class="list-disc space-y-1.5 ps-5 text-gray-700 dark:text-gray-200">
          <li>{$t('offerings.review.makesProduct', { name: name.trim() || $t('offerings.review.noName') })}</li>
          <li>
            {#if host === 'new'}
              {$t('offerings.review.makesNamed', { name: rikmaName.trim() || '…' })}
            {:else if page.home}
              {$t('offerings.review.makesHomeExists', { name: page.home.name })}
            {:else if page.home === null}
              {$t('offerings.review.makesHomeNew', { name: homeRikmaName(username) })}
            {:else}
              {$t('offerings.review.makesHomeMaybe')}
            {/if}
          </li>
        </ul>

        {#if error}
          <p class="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200" role="alert">
            {error}
            <span class="block">{$t('offerings.review.failed')}</span>
          </p>
        {/if}
        {#if missing.length}
          <p class="text-sm text-gray-700 dark:text-gray-200">{$t('offerings.review.missing', { list: missing.join(', ') })}</p>
        {/if}
        <div class="flex flex-wrap items-center gap-3">
          <button
            class="flex min-w-[10rem] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-barbi to-mpink px-5 py-3 text-lg font-bold text-white shadow-md hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={publishing || uploading || missing.length > 0}
            onclick={publish}
          >
            {#if publishing}<Spinner size="sm" />{/if}
            {publishing ? $t('offerings.review.publishing') : $t('offerings.review.publish')}
          </button>
          <button class="px-3 py-3 font-semibold text-gray-700 dark:text-gray-200" disabled={publishing} onclick={onClose}>
            {$t('offerings.review.cancel')}
          </button>
        </div>
      </section>
    </div>
  </main>
{/if}
