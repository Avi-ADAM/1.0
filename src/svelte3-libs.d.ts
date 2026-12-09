// Types for two Svelte 3 libraries that ship none. Without these, svelte-check
// reads their .svelte sources as legacy classes and rejects every use of them
// as "not assignable to ConstructorOfATypedSvelteComponent".

declare module 'svelte-accessible-dialog' {
	import type { Component } from 'svelte';
	export const DialogOverlay: Component<Record<string, any>>;
	export const DialogContent: Component<Record<string, any>>;
}

declare module 'svelte-tour' {
	import type { Component } from 'svelte';
	export const Tour: Component<Record<string, any>>;
	export const TourItem: Component<Record<string, any>>;
	export const TourTip: Component<Record<string, any>>;
	export function register(el: HTMLElement): void;
	export function unregister(el: HTMLElement): void;
	export function run(): void;
	export function stop(): void;
	export const subscribe: import('svelte/store').Readable<{ active: boolean; items: HTMLElement[] }>['subscribe'];
}
