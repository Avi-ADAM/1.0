<script lang="ts">
  /** Where it happens: in words, with the map behind a press. */
  import { t } from '$lib/translations';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import LocationPicker, { type LocationValue } from '$lib/components/location/LocationPicker.svelte';
  import NegoField from '$lib/components/nego/NegoField.svelte';
  import TermChange from '$lib/components/nego/TermChange.svelte';
  import { placeText } from '$lib/components/nego/placeText';
  import { sameTerm } from '$lib/nego/versions';

  const nowhere = (): LocationValue => ({
    location_mode: 'unspecified',
    isOnline: false,
    lat: null,
    lng: null,
    radius: 15,
    location_hint: ''
  });

  type Props = {
    /** The version on the table. */
    location?: any;
    locationb?: any;
    lebel?: string;
  };
  let { location = null, locationb = $bindable(), lebel = '' }: Props = $props();

  let editing = $state(false);
  const changed = $derived(!sameTerm('place', location, locationb));
  function edit() {
    locationb ??= nowhere();
    editing = true;
  }
</script>

<NegoField
  label={lebel}
  {changed}
  onundo={() => {
    locationb = location ? { ...location } : nowhere();
    editing = false;
  }}
>
  {#if editing}
    <LocationPicker bind:value={locationb} height="280px" />
    <button type="button" class="nego-soft" onclick={() => (editing = false)}><EntityIcon kind="done" size={16} />{$t('nego.acts.done')}</button>
  {:else}
    <div class="row">
      {#if changed}
        <TermChange field={{ key: 'place', label: '', kind: 'place' }} from={location} to={locationb} />
      {:else}
        <span class="place" dir="auto">{placeText(locationb, $t)}</span>
      {/if}
      <button type="button" class="nego-soft" onclick={edit}><EntityIcon kind="place" size={15} />{$t('nego.v.edit')}</button>
    </div>
  {/if}
</NegoField>

<style>
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 16px;
  }
  .place {
    flex: 1 1 10rem;
    overflow-wrap: anywhere;
    color: var(--surface-ink, #2b2620);
  }
</style>
