<script>
	import { lang } from './../../stores/lang.js';
  let { value, value2 } = $props();
    let local = $lang == "en" ?"en-GB" : "he";
    let dateStr = $derived(value ? (new Date(value)).toLocaleDateString(local) : "-");
    let dateStr2 = $derived(value2 ? (new Date(value2)).toLocaleDateString(local) : "-");
  
      
    
</script>
  
  <div dir="ltr" class="text-barbi">{dateStr ? dateStr : "-"} - {dateStr2 ? dateStr2 : "-"}</div>