<script>
  import { isRtl, t } from '$lib/translations';
    import { page } from '$app/state';
  import MobileModal from '$lib/celim/ui/mobileModal.svelte';
  import MultiSelect from 'svelte-multiselect';
  import Arrow from '$lib/celim/icons/arrow.svelte';
  import { showFoot } from '$lib/stores/showFoot';
    import { lang } from '$lib/stores/lang.js' 
    import {mi} from './mi.js'
    import { skil, ww, role } from './mi.js';
  import Button from '$lib/celim/ui/button.svelte';
  import Mission from "./mission.svelte";
  import { idPr } from '../../stores/idPr.js'
  import { sendToSer } from '$lib/send/sendToSer.js';

/**
 * @typedef {Object} Props
 * @property {any} [pn]
 * @property {any} [pl]
 * @property {any} [restime]
 * @property {any} [projectUsers]
 * @property {any} [alit]
 * @property {() => void} [onClose] - Callback when the component should close.
 * @property {{name?:string, descrip?:string, nhours?:number, valph?:number, skills?:string[], roles?:string[], workways?:string[], vocab?:{skills?:{id:string,name:string}[], roles?:{id:string,name:string}[], workways?:{id:string,name:string}[]}}|null} [prefillSpec]
 * @property {any} [mission1]
 * @property {any} [children]
 * @property {any} [selected]
 * @property {any} [processContext]
 * @property {any} [name]
 * @property {any} [initialDescrip]
 *   Full AI prefill forwarded to mission.svelte's `initialSpec`. Supersedes
 *   `initialDescrip` (kept for backward compatibility) so suggestions richer
 *   than a description — skills, roles, hours — survive into the form.
 */

/** @type {Props} */
 let { mission1 = [], children, pn, pl, restime, projectUsers, alit, onClose, selected = $bindable([]), processContext = null, name: initialName = '', initialDescrip = '', prefillSpec = null } = $props();

 let newcontent = $state(true);
let newcontentR = $state(true);
let newcontentW = $state(true);
let error8

import { onMount } from 'svelte';
onMount(() => {
  findT();
});

async function findT() {
    /*TODO: כאשר מחפשים כישורים וכן לגבי כל שאר האובייקטים להציג את היגרסה העברית והאנגלית כך שהחיפוש יוכל למצוא את כולן*/
    try {
      const res = await sendToSer({}, '283getSkillsRolesWorkways', 0, 0, false, fetch);
    let  skills2 = res.data.skills.data;
      if ($lang == 'he') {
        for (let i = 0; i < skills2.length; i++) {
          if (skills2[i].attributes.localizations.data.length > 0) {
            skills2[i].attributes.skillName =
              skills2[i].attributes.localizations.data[0].attributes.skillName;
          }
        }
      }
      skills2 = skills2;
     let roles = res.data.tafkidims.data;
      if ($lang == 'he') {
        for (let i = 0; i < roles.length; i++) {
          if (roles[i].attributes.localizations.data.length > 0) {
            roles[i].attributes.roleDescription =
              roles[
                i
              ].attributes.localizations.data[0].attributes.roleDescription;
          }
        }
      }
      roles = roles;
    let  workways2 = res.data.workWays.data;
      if ($lang == 'he') {
        for (let i = 0; i < workways2.length; i++) {
          if (workways2[i].attributes.localizations.data.length > 0) {
            workways2[i].attributes.workWayName =
              workways2[
                i
              ].attributes.localizations.data[0].attributes.workWayName;
          }
        }
      }
      workways2 = workways2;
      skil.set(skills2);
      ww.set(workways2);
      role.set(roles);
      newcontent = false;
      newcontentR = false;
      newcontentW = false;
    } catch (e) {
      error8 = e;
      console.log(error8);
    }
}



function find_mission_id(mission_name_arr){
     let  arr = [];
      for (let j = 0; j< mission_name_arr.length; j++ ){
      for (let i = 0; i< mission1.length; i++){
        if(mission1[i].attributes.missionName === mission_name_arr[j]){
          arr.push(mission1[i].id);
        }
      }
      }
      return arr;
};
let moving = $state([]);
let id = $state(0)
let ugug = $state(``);// When a prefill name arrives via URL param, start with the mission form directly open
let name = $state('')
$effect(() => { if (initialName && !name) name = initialName; })
let before = $state(false);

  function add(){
    findT();
    if (!mission1.map(c => c.attributes.missionName).includes(selected[0])){
      name = selected[0]
      id = 0;
    } else {
      name = selected[0]   
      id = find_mission_id(selected)[0] || 0;
    }
    before = false;
  }

let noRiset = $state(true)
let showMobileModal = $state(false);

function openMobileModal() {
  showMobileModal = true;
  if (page.data.isDesktop === false) {
    showFoot.set(false);
  }
}

function closeMobileModal() {
  showMobileModal = false;
  if (page.data.isDesktop === false) {
    showFoot.set(true);
  }
}

</script>

<div dir="{$isRtl ? 'rtl' : 'ltr'}" >
  {#if children}{@render children()}{:else if before}
<h2 class="text-barbi font-bold">{$t('project.choosMission.head')}</h2>
  {/if}
            {#if before}
        <h3>{$t('project.choosMission.mn')}</h3>
      {/if}
      {#if before && noRiset}
      <div  class=" w-full flex-row	flex items-center justify-center space-x-2">
          <MultiSelect
          closeDropdownOnSelect='if-mobile'
          outerDivClass="!bg-gold !text-barbi"
          inputClass="!bg-gold !text-barbi"
          liSelectedClass="!bg-barbi !text-gold"
        loading={mission1.length > 0 ? false : true}
        createOptionMsg={$t('project.choosMission.addn', { name: ugug })}
        allowUserOptions={"append"}
         bind:searchText={ugug}
          bind:selected
          placeholder={$t('project.choosMission.placeholder')}
          options={mission1.map(c => c.attributes.missionName)}
        maxSelect={1}
          />
          {#if selected[0]}
        <Button onClick={add} ><Arrow back={!$isRtl}/></Button>
        {/if}</div>
        {/if}
{#if before == false}
        <Mission    
        {name}
        {id}
         {pn}
        {pl}
        {restime}
        {newcontent}
        {newcontentR}
        {newcontentW}
        pu={projectUsers}
        userslength={projectUsers.length}
        vallues={alit}
        projectId={$idPr}
        {processContext}
        missionTemplates={mission1}
        onClose={onClose}
        initialSpec={prefillSpec
          ? { ...prefillSpec, name: prefillSpec.name ?? name }
          : initialDescrip
            ? { name, descrip: initialDescrip }
            : null}
        />
        {/if}
 </div>
