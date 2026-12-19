import { writable } from "svelte/store";


export const total = writable(/** @type {any} */ (0));



export const updatesTotal = () => {
    total.set(undefined)
}

