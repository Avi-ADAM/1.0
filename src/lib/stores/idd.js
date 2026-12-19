import { writable } from "svelte/store";


export const idd = writable(/** @type {number | undefined} */ (0));

export const updateIdd = () => {
    idd.set(undefined)
}

