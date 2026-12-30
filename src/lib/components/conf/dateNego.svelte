<script lang="ts">
  /**
   * A date with its hour. `dateb` stays exactly `date` until it is changed, and is then
   * written `HH:mm DD/MM/YYYY`, which is what the forms read back.
   */
  import { t } from '$lib/translations';
  import NegoField from '$lib/components/nego/NegoField.svelte';
  import TermValue from '$lib/components/nego/TermValue.svelte';
  import { termTime } from '$lib/nego/versions';

  type Props = {
    /** The version on the table. */
    date?: any;
    dateb?: any;
    lebel?: string;
    /** The day alone matters, not the hour. */
    dayOnly?: boolean;
    /** False where the server reads "no date" as "the date that stands". */
    clearable?: boolean;
  };
  let { date, dateb = $bindable(), lebel = '', dayOnly = false, clearable = true }: Props = $props();

  const id = $props.id();
  const two = (n: number) => String(n).padStart(2, '0');
  const at = $derived(termTime(dateb));
  const day = $derived.by(() => {
    if (at == null) return '';
    const d = new Date(at);
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  });
  const hour = $derived(at == null ? '' : `${two(new Date(at).getHours())}:${two(new Date(at).getMinutes())}`);
  const changed = $derived(termTime(date) !== at);

  function write(nextDay: string, nextHour: string) {
    if (!nextDay) {
      dateb = termTime(date) == null || !clearable ? date : null;
      return;
    }
    const [y, m, d] = nextDay.split('-');
    const next = `${nextHour || '00:00'} ${d}/${m}/${y}`;
    dateb = termTime(next) === termTime(date) ? date : next;
  }
</script>

<NegoField label={lebel} inputId={id} {changed} onundo={() => (dateb = date)}>
  <div class="when">
    <input {id} class="nego-input" type="date" value={day} onchange={(e) => write(e.currentTarget.value, hour)} />
    {#if day}
      {#if !dayOnly}
        <input class="nego-input hour" type="time" value={hour} aria-label={$t('nego.v.hour')} onchange={(e) => write(day, e.currentTarget.value)} />
      {/if}
      {#if clearable || termTime(date) == null}
        <button type="button" class="nego-soft" onclick={() => write('', '')}>{$t('nego.v.clear')}</button>
      {/if}
    {/if}
  </div>
  {#if changed}
    <p class="was">{$t('nego.v.wasOnTable')} <TermValue field={{ key: 'date', label: '', kind: 'date' }} value={date} /></p>
  {/if}
</NegoField>

<style>
  .when {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .when .nego-input {
    flex: 1 1 150px;
    width: auto;
  }
  .when .hour {
    flex: 0 1 112px;
  }
  .was {
    margin: 0;
    font-size: 0.87rem;
    color: var(--surface-muted, #6b6156);
  }
</style>
