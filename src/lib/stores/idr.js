import { writable } from "svelte/store";


export const idr = writable(/** @type {any} */ (0));



export const updateidr = () => {
    idr.set(undefined)
}

