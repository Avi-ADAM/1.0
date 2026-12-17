# 1lev1 — Gemini CLI extension

Connects [Gemini CLI](https://geminicli.com) to the 1lev1 MCP server at
`https://api.1lev1.com/api/mcp`. Sign-in is OAuth: the first call opens a
browser, and the CLI registers itself (DCR) with a `localhost` callback.

## Publish to the gallery

The gallery at geminicli.com/extensions indexes public repos on its own. It
needs `gemini-extension.json` at the **root** of a repo, so these files go to a
separate public repo:

1. Create a public repo (e.g. `Avi-ADAM/1lev1-gemini`) and copy
   `gemini-extension.json`, `GEMINI.md` and this README to its root.
2. Add the topic `gemini-cli-extension` in the repo's About section.
3. Push a tag, e.g. `v1.1.0`. It shows up in 24–48 hours if it passes validation.

Install: `gemini extensions install https://github.com/Avi-ADAM/1lev1-gemini`

Keep `version` in step with the MCP registry entry (`io.github.Avi-ADAM/1lev1`).
