import { writable } from 'svelte/store';

export const uPic = writable();
export const updpic = writable(/** @type {number | undefined} */ (0));
export const updatePic = () => {
    updpic.set(undefined)
};

export const updateuPic = () => {
    uPic.set(undefined)
};
