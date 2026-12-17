# 1lev1 — Cursor Marketplace additions

Cursor installs a plugin from a public, open-source repo. Ours is
`Avi-ADAM/1lev1-agent` (MIT). It already has `plugins/1lev1/plugin.json` and the
skill, but no `mcp.json`, so in Cursor the plugin would install without the
server connection. This folder holds only the missing files, at the paths they
take in that repo:

- `.cursor-plugin/marketplace.json` (the plugin is not at the repo root)
- `plugins/1lev1/mcp.json`
- `plugins/1lev1/assets/logo.png`

Copy them there, test from `~/.cursor/plugins/local/1lev1`, then submit the repo
link at https://cursor.com/marketplace/publish.

Sign-in works only once the server with Cursor's callbacks in
`src/lib/server/oauth/redirects.ts` is deployed.
