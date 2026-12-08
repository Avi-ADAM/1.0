#!/usr/bin/env node
// Print a new Ed25519 key for signing rikma bundles (G2,
// docs/inprogress/PLAN_DISTRIBUTED_EXECUTION.md track G).
//
//   node scripts/gen-rikma-bundle-key.mjs
//
// Put the RIKMA_BUNDLE_SIGNING_KEY line into the server env (the VPS
// sveltekit-api and Vercel — the same value in both, or devices will see two
// kids, which also works). Never commit it. The kid is derived from the public
// key; it is printed only so you can recognise it in the logs.
import { createHash, generateKeyPairSync } from 'node:crypto';

const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const der = privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64');
const x = publicKey.export({ format: 'jwk' }).x;
const kid = createHash('sha256').update(Buffer.from(x, 'base64url')).digest('base64url').slice(0, 16);
console.log(`RIKMA_BUNDLE_SIGNING_KEY=${der}`);
console.log(`# kid ${kid} · public ${x}`);
