import { writable } from "svelte/store";


export const linkos = writable(/** @type {any} */ (""));



export const updateidr = () => {
    linkos.set(undefined)
}

