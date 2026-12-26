<script module>
    import { localizeVocab } from '$lib/translation/vocab.svelte';

    /**
     * One relation of catalog rows (`{ data: [...] }`) with its names in the
     * reader's language (PLAN_UGC_TRANSLATION §19). A copy: the rows handed in
     * keep the name as it was typed, so a language change can read them again.
     *
     * kind = "skillName" | "workWayName" | "roleDescription" | "valueName"
     */
    export function oneLangAdj (datar,lang,kind = "skillName"){
            if (!Array.isArray(datar?.data)) return datar
            return { ...datar, data: localizeVocab(datar.data, kind, lang) }
        }
</script>
