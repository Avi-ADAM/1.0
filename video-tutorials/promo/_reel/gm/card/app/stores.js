import { readable } from 'svelte/store'; import { page as p } from './state.js';
export const page = readable(p), navigating = readable(null), updated = readable(false);
