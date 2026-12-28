<script>
  import { onMount } from 'svelte';
  import moment from 'moment';
  import { resourceValue } from '$lib/resources/value';
  import { isRtl, t } from '$lib/translations';
  import { lang } from '$lib/stores/lang.js';
  import Money from '$lib/components/money/Money.svelte';

  let { meData = $bindable([]) } = $props();

  function formatKindOf(kind) {
    if (kind === 'total') return $t('mash.total');
    if (kind === 'perUnit') return $t('mash.perUnit');
    if (kind === 'daily') return $t('mash.daily');
    if (kind === 'monthly') return $t('mash.monthly');
    if (kind === 'yearly') return $t('mash.yearly');
    if (kind === 'rent') return $t('mash.rent');
    return kind ?? '';
  }

  function formatSchedule(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleString($lang, { dateStyle: 'full', timeStyle: 'medium' });
  }
  function remove(id) {
    console.log(id);
  }
  function edit(id) {
    console.log(id);
  }
  onMount(async () => {
    myMissionH();
  });

  let km = false;
  let ky = $state(false);
  let kc = $state(false);

  function myMissionH() {
    km = false;
    ky = false;
    kc = false;
    let is = [];

    for (let i = 0; i < meData.length; i++) {
      if (meData[i].attributes.kindOf === 'monthly') {
        let b = moment(meData[i].attributes.sqadualed);
        let a = moment(meData[i].attributes.sqadualedf);
        meData[i].monts = a.diff(b, 'months', true).toFixed(2);
        ky = true;
        meData[i].m = true;
        meData[i].ky = true;
        meData[i].kc = false;
        meData[i].r = false;
        meData[i].y = false;
        meData[i].total = meData[i].monts * meData[i].attributes.price;
        meData[i].totaltotal = meData[i].monts * meData[i].attributes.easy;
      } else if (meData[i].attributes.kindOf === 'yearly') {
        let b = moment(meData[i].attributes.sqadualed);
        let a = moment(meData[i].attributes.sqadualedf);
        meData[i].years = a.diff(b, 'years', true).toFixed(2);
        ky = true;
        meData[i].y = true;
        meData[i].m = false;
        meData[i].r = false;
        meData[i].ky = true;
        meData[i].kc = false;
        meData[i].total = (
          meData[i].years * meData[i].attributes.price
        ).toFixed(2);
        meData[i].totaltotal = (
          meData[i].years * meData[i].attributes.easy
        ).toFixed(2);
      } else if (meData[i].attributes.kindOf === 'daily') {
        const a = meData[i].attributes;
        const terms = { kindOf: 'daily', units: a.hm, start: a.sqadualed, end: a.sqadualedf };
        ky = true;
        meData[i].ky = true;
        meData[i].y = false;
        meData[i].m = false;
        meData[i].r = false;
        meData[i].kc = false;
        meData[i].total = resourceValue({ ...terms, price: Number(a.price) || 0 });
        meData[i].totaltotal = resourceValue({ ...terms, price: Number(a.easy) || 0 });
      } else if (meData[i].attributes.kindOf === 'rent') {
        meData[i].y = false;
        ky = true;
        meData[i].r = true;
        meData[i].ky = true;
        meData[i].m = false;
        meData[i].kc = false;
        meData[i].total = meData[i].attributes.price;
        meData[i].totaltotal = meData[i].attributes.easy;
      } else if (meData[i].attributes.kindOf === 'perUnit') {
        meData[i].y = false;
        meData[i].kc = true;
        meData[i].ky = false;
        meData[i].m = false;
        meData[i].r = false;
        kc = true;
        meData[i].total = meData[i].attributes.hm * meData[i].attributes.price;
        meData[i].totaltotal =
          meData[i].attributes.hm * meData[i].attributes.easy;
      } else if (meData[i].attributes.kindOf === 'total') {
        meData[i].y = false;
        meData[i].kc = false;
        meData[i].ky = false;
        meData[i].m = false;
        meData[i].r = false;
        meData[i].to = true;
        meData[i].total = meData[i].attributes.price;
        meData[i].totaltotal = meData[i].attributes.easy;
      }
    }
  }
</script>

<div class="dd md:items-center border-2 border-gold rounded">
  <div class="body items-center">
    <table dir={$isRtl ? 'rtl' : 'ltr'}>
      <caption class="sm:text-start md:text-center text-start">
        <h1 class="md:text-center text-2xl md:text-2xl font-bold">
          {$t('moach.tables.publishedResources')}
        </h1>
      </caption>
      <thead>
      <tr class="gg">
        <th class="gg"></th>
        {#each meData as data, i}
          <td class="gg" style="font-size: 3rem">
            {i + 1}
          </td>
        {/each}
      </tr>
      <tr class="ggr">
        <th class="ggr">{$t('moach.tables.name')}</th>
        {#each meData as data, i}
          <td class="ggr">
            {data.attributes.name}
          </td>
        {/each}
      </tr>
      <tr>
        <th>{$t('moach.tables.description')}</th>
        {#each meData as data, i}
          <td>
            {#if data.attributes.descrip}
            <span class="text-sm">{data.attributes.descrip}</span>
            {/if}
          </td>
        {/each}
      </tr>
      <tr>
        <th>{$t('moach.tables.kind')}</th>
        {#each meData as data, i}
          <td>
            <h1>{formatKindOf(data.attributes.kindOf)}</h1>
          </td>
        {/each}
      </tr>
      <tr style="display:{kc ? '' : 'none'};">
        <th>{$t('moach.tables.quantity')}</th>
        {#each meData as data, i}
          <td>
            {data.attributes.hm}
          </td>{/each}
      </tr><tr style="display:{ky ? '' : 'none'};">
        <th>{$t('moach.tables.startDate')}</th>
        {#each meData as data, i}
          <td
            ><h1 style="display:{meData[i].ky ? '' : 'none'};">
              {formatSchedule(data.attributes.sqadualed)}
            </h1></td
          >
        {/each}
      </tr>
      <tr style="display:{ky ? '' : 'none'};">
        <th>{$t('moach.tables.endDate')}</th>
        {#each meData as data, i}
          <td
            ><h1 style="display:{meData[i].ky ? '' : 'none'};">
              {formatSchedule(data.attributes.sqadualedf)}
            </h1></td
          >
        {/each}
      </tr>
      <tr>
        <th>{$t('moach.tables.specialNotes')}</th>
        {#each meData as data, i}
          <td
            >{#if data.attributes.spnot}
              {data.attributes.spnot}{/if}</td
          >
        {/each}
      </tr>
      <tr>
        <th>{$t('moach.tables.cost')}</th>
        {#each meData as data, i}
          <td>
            <small
              >{$t('moach.tables.monetaryValue')} <span style="display:{meData[i].m ? '' : 'none'};"
                >{$t('moach.tables.perMonth')}</span
              ><span style="display:{meData[i].y ? '' : 'none'};">{$t('moach.tables.perYear')}</span
              ><span style="display:{meData[i].r ? '' : 'none'};"
                >{$t('moach.tables.forWholePeriod')}</span
              ><span style="display:{meData[i].kc ? '' : 'none'};">{$t('moach.tables.perUnit')}</span>
            </small>
            <h2><Money amount={data.attributes.price} /></h2>
          </td>{/each}
      </tr><tr>
        <th>{$t('moach.tables.maxRikmaValue')}</th>
        {#each meData as data, i}
          <td>
            <small
              >{$t('moach.tables.monetaryValue')} <span style="display:{meData[i].m ? '' : 'none'};"
                >{$t('moach.tables.perMonth')}</span
              ><span style="display:{meData[i].y ? '' : 'none'};">{$t('moach.tables.perYear')}</span
              ><span style="display:{meData[i].r ? '' : 'none'};"
                >{$t('moach.tables.forWholePeriod')}</span
              ><span style="display:{meData[i].kc ? '' : 'none'};">{$t('moach.tables.perUnit')}</span>
            </small>
            <Money amount={data.attributes.easy} />
          </td>{/each}
      </tr><tr style="display:{kc || ky ? '' : 'none'};">
        <th>{$t('moach.tables.totalCost')}</th>
        {#each meData as data, i}
          <td>
            <h3
              style="display:{meData[i].m ||
              meData[i].y ||
              meData[i].kc ||
              meData[i].to
                ? ''
                : 'none'};"
            >
              <Money amount={data.total} />
            </h3>
          </td>{/each}
      </tr><tr style="display:{kc || ky ? '' : 'none'};">
        <th>{$t('moach.tables.totalMaxValue')}</th>
        {#each meData as data, i}
          <td>
            <h3
              style="display:{meData[i].m ||
              meData[i].y ||
              meData[i].kc ||
              meData[i].to
                ? ''
                : 'none'};"
            >
              <Money amount={data.totaltotal} />
            </h3>
          </td>{/each}
      </tr>
      <tr>
        <th>{$t('moach.tables.resourceLink')}</th>
        {#each meData as data, i}
          <td
            >{#if data.attributes.linkto}{data.attributes.linkto}{/if}
          </td>
        {/each}
      </tr>
    </thead>
    </table>
  </div>
</div>

<style>
  .gg {
    position: sticky;
    top: 1px;
    background-color: #6b0f1a;
    background-image: linear-gradient(315deg, #6b0f1a 0%, #b91372 74%);

    border-width: 4px;
    border-color: rgb(103, 232, 249);
    border-radius: 4%;
    opacity: 1;
    color: rgb(132, 241, 223);
  }
  .ggd {
    position: sticky;
    bottom: 1px;
    background-color: #6b0f1a;
    background-image: linear-gradient(315deg, #6b0f1a 0%, #b91372 74%);

    border-width: 4px;
    border-color: rgb(103, 232, 249);
    border-radius: 4%;
    opacity: 1;
    color: rgb(132, 241, 223);
  }
  .ggr {
    position: sticky;
    top: 77px;
    background-color: #6b0f1a;
    background-image: linear-gradient(315deg, #6b0f1a 0%, #b91372 74%);

    opacity: 1;
    color: rgb(132, 241, 223);
  }
  .ggr:hover,
  .gg:hover,
  .ggd:hover {
    background: var(--barbi-pink);
  }
  .dd {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
  }
  .body {
    overflow-x: auto;
    overflow-y: auto;
    max-height: 100vh;
    width: 96vw;
    padding-inline-end: 0.5em;
    padding-inline-start: 0.5em;
  }

  table,
  th,
  td {
    border-collapse: collapse;
    border-width: 4px;
    border-color: rgb(103, 232, 249);
    border-radius: 4%;
  }
  table {
    text-align: center;
    color: var(--barbi-pink);
    margin: 0 auto;
  }

  th {
    background-color: #6b0f1a;
    background-image: linear-gradient(315deg, #6b0f1a 0%, #b91372 74%);
    color: rgb(132, 241, 223);
  }
  td {
    background-color: #5efaf2;
    background-image: linear-gradient(8deg, #5efaf2 0%, #eee 74%);
  }
  th:hover {
    background: var(--barbi-pink);
  }
  td:hover {
    background: rgb(132, 241, 223);
  }
</style>
