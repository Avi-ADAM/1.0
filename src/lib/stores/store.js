import { writable } from 'svelte/store';
export const userName = writable(/** @type {any} */ ("אל.פלוני"));
export const updateName = () => {
    userName.set(undefined)
}
