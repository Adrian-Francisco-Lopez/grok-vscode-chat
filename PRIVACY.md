# Privacy

## Summary

This extension does **not** implement its own telemetry, analytics, advertising, or cloud account.

It spawns the **official Grok CLI** on your machine and participates in **VS Code Chat**. Data handling by xAI (via the CLI) and by Microsoft/GitHub (via VS Code / Copilot Chat) is governed by those products’ terms and privacy policies.

## What this extension does

- Reads configuration from VS Code settings
- Resolves a path to the Grok CLI
- Checks whether a local CLI auth file exists and is non-empty JSON (presence only; tokens are not extracted or logged)
- Reads the local CLI model cache when present
- Sends conversation text, optional images, and tool schemas to the CLI for inference
- Writes short-lived private prompt files for image-bearing requests, then deletes them
- Writes high-level diagnostics to the **Grok Chat** output channel (model id, tool counts, errors) — not full prompts, tool arguments, or tokens

## What this extension does not do

- Store passwords, API keys, or OAuth tokens in extension storage
- Upload credentials to GitHub, Marketplace, or any extension-operated server
- Bundle or auto-install the Grok CLI
- Call private billing APIs or scrape auth files for usage quotas
- Enable Grok CLI filesystem/web/subagent tools during Agent mode

## Local CLI data

The official Grok CLI may keep session history and caches under the user’s Grok data directory (commonly under `~/.grok/`). That storage is owned by the CLI and xAI’s software, not by this extension.

## Third parties

| Party | Role |
| --- | --- |
| You | Control local machine, CLI login, and VS Code settings |
| xAI / Grok CLI | Authentication, subscription inference, CLI-local files |
| Microsoft / GitHub / VS Code | Editor, Chat UI, tool approvals, Marketplace distribution |
| This extension | Local bridge only |

## Contact

Privacy concerns that are also security issues should follow [SECURITY.md](SECURITY.md).
