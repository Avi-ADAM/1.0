import { writable } from "svelte/store";

export const email = writable(/** @type {any} */ (''));   

export const updateEmail = () => {
    email.set(undefined)
}