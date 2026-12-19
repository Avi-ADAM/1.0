import { writable } from "svelte/store";


export const sneed = writable(/** @type {any} */ ([]));



export const updatesneed = () => {
    sneed.set(undefined)
}

