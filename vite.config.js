import { sveltekit } from '@sveltejs/kit/vite';
import { alias, kitOptions } from './kit.config.js';

import tailwindcss from "@tailwindcss/vite";
import fs from 'fs'
import path from 'node:path';
//import {defineConfig} from 'vite';
import devtoolsJson from 'vite-plugin-devtools-json';

// Set by `tauri android dev` so the device's WebView can reach the dev server over LAN
const tauriDevHost = process.env.TAURI_DEV_HOST;

// Sibling apps and build output that live in the repo but are not part of the
// SvelteKit app. Vite's watcher opens an fs.watch handle per directory, and on
// Windows src-tauri (Rust target/, ~4 GB) + remotion + build cost ~75 s
// of blocked event loop at startup — long enough that SSR's fetchModule hits
// its 60 s "transport invoke timed out" and the dev server never serves a page.
// Vite merges these with its own defaults (.git, node_modules, cacheDir).
const WATCH_IGNORED = [
  // Full checkouts of other branches (.claude/worktrees). Anchored to this root: a
  // `**/.claude/**` would also match every file of a dev server run inside one of them.
  `${path.resolve('.claude').replaceAll('\\', '/')}/**`,
  '**/src-tauri/**',
  '**/remotion/**',
  '**/video-tutorials/**',
  '**/socket-server/**',
  '**/build/**',
  '**/.svelte-kit/output/**',
  '**/.mastra/**',
  '**/docs/**',
  '**/scratch/**',
  '**/outputs/**',
  '**/brain/**'
];

/** @type {import('vite').UserConfig} */
const config = {
  server: tauriDevHost
    ? {
        // Set by `tauri android dev` so the device's WebView can reach the dev server over LAN
        host: tauriDevHost,
        port: 5173,
        strictPort: true,
        hmr: { protocol: 'ws', host: tauriDevHost, port: 5183 },
        watch: { ignored: WATCH_IGNORED }
      }
    : {
        // hosts-file alias (127.0.0.1 dev.1lev1.com) for testing VITE_API_BASE
        // against api.1lev1.com with same-site cookies — see PLAN_PROXY_SECURITY §9
        allowedHosts: ['dev.1lev1.com'],
        watch: { ignored: WATCH_IGNORED }
      },
  build: {
    // The per-chunk gzip report is pure log output, and on this many chunks it
    // was the memory peak that got Docker's VM killed ("computing gzip size...").
    reportCompressedSize: false
  },
  resolve: {
    alias
  },
  ssr: {
    external: ['pdf-parse'],
    noExternal: [
      'three', 
      'troika-three-text',
      'd3-array',
      'd3-format',
      'd3-geo',
      'd3-hierarchy',
      'd3-scale',
      'd3-shape',
      'layercake',
      'topojson-client',
      'bits-ui'
    ]
  },
  // The database on the member's device ($lib/device/db.worker) is a module of its own.
  worker: { format: 'es' },
  optimizeDeps: {
    // It finds its .wasm beside itself, and a bundled copy would look for it in the cache folder.
    exclude: ['@sqlite.org/sqlite-wasm'],
    include: [
      'd3-array',
      'd3-format',
      'd3-geo',
      'd3-hierarchy',
      'd3-scale',
      'd3-shape',
      'layercake',
      'topojson-client',
      // Found only when /hascama first renders the 3D globe. Discovered that late,
      // Vite re-optimizes mid-session and the page ends up with two copies of a
      // chunk — threlte's interactivity() then calls getContext outside a
      // component and the client-side hop from /wish/new dies (QA C-2). Bundled
      // up front, there is nothing left to discover.
      'three'
    ]
  },
  plugins: [
    sveltekit(kitOptions()),
    tailwindcss(),
     devtoolsJson()
  ],
  /*  server:{
    https:{
      key: fs.readFileSync('./cert.key'),
      cert: fs.readFileSync('./cert.crt')
    },
    host: true,
    port: 5173
  }*/
};

export default config;


