import { writable } from "svelte/store";


export const skillsNew = writable(/** @type {any} */ ([0]));



export const updateaddS = () => {
    skillsNew.set(undefined)
}

