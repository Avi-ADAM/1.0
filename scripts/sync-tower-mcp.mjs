#!/usr/bin/env node
/**
 * Vendor Ivory Tower's agent tools: build them in the sibling checkout and copy
 * the bundle to src/lib/server/tower/vendor/towerMcp.js, which /api/mcp/tower
 * serves (docs/inprogress/PLAN_MCP_GATEWAY.md). The bundle is committed here, so the
 * VPS image needs no second repository at build time.
 *
 *   npm run tower:sync                       (expects ../Ivory-Tower)
 *   TOWER_REPO=<path> npm run tower:sync
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tower = path.resolve(process.env.TOWER_REPO ?? path.join(ROOT, '..', 'Ivory-Tower'));
const script = path.join(tower, 'scripts', 'build-mcp.mjs');
if (!existsSync(script)) {
	console.error(`No Ivory-Tower checkout with scripts/build-mcp.mjs at ${tower} (set TOWER_REPO).`);
	process.exit(1);
}
const out = path.join(ROOT, 'src', 'lib', 'server', 'tower', 'vendor', 'towerMcp.js');
execFileSync(process.execPath, [script, '--out', out], { cwd: tower, stdio: 'inherit' });
