import { writable } from 'svelte/store';
import skill from '$lib/data/skills.json'
import tafkidim from '$lib/data/tafkidim.json'
import workways from '$lib/data/workways.json'
import vallues from '$lib/data/vallues.json'
/** The open missions being edited; starts as 0 until the editor fills it. */
export const mi = writable(/** @type {any} */ (0))
export const skil = writable(skill)
export const ww = writable(/** @type {any[]} */ (workways));
export const role = writable(tafkidim);
export const valluesStore = writable(vallues);