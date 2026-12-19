import { writable } from "svelte/store";

export const showFoot = writable(/** @type {any} */ (true));

export const updateshowv = () => {
    showFoot.set(undefined)
}

