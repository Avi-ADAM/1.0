/**
 * SvelteKit 3 still serves `$env/dynamic/*` but no longer ships its types. The names come
 * from `src/env.ts`, so reading a variable that is not declared there is a type error.
 */
declare module '$env/dynamic/private' {
  export const env: typeof import('$app/env/private');
}

declare module '$env/dynamic/public' {
  export const env: typeof import('$app/env/public');
}
