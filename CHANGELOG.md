# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.4] - 2026-08-27

### Changed

- Updated the extension icon with the new transparent 512x512 WebP artwork.

## [1.0.3] - 2026-08-27

### Added

- First-class **Grok 4.6** support (auto-discovered from `~/.grok/models_cache.json`); `xhigh` reasoning effort now advertised when the catalog provides it.
- Automatic latest-model detection: the extension reads whatever the Grok CLI currently advertises (grok-4.6, future grok-4.7, …), sorts newest-first, and exposes new models without a code update.

### Changed

- `grokChat.defaultModel` fallback defaults to `grok-4.6` (was `grok-4.5`) and is only used when the model cache cannot be read; normally the cache is the source of truth.
- `grokChat.reasoningEffort` enum now includes `xhigh` (grok-4.6 Extra High) — discovered dynamically from the catalog so future levels appear automatically.
- Fallback model metadata updated to 500k context / 400k safe input budget with high-default reasoning matching both 4.5 and 4.6 catalog entries.

### Fixed

- `spawn ENAMETOOLONG` on Windows in Agent mode: the Grok CLI previously received the full transcript inline via `-p <prompt>`, which routinely exceeded the 32,767-char Windows command-line limit (prompt + tool results + images). The extension now **always** passes the prompt as ACP JSON content blocks via a private temp `--prompt-file` (already in 1.0.2 on `main`; included here in the packaged VSIX you install).

## [1.0.1] - 2026-08-03

### Fixed

- Recognize present-progress Agent replies such as “Fixing both.” and repair them into the next VS Code tool call instead of ending the task.
- Retry transient missing, malformed, or invalid structured-output decisions inside the bridge before exposing an error/recovery card in Copilot Chat.

### Added

- `grokChat.agentStructuredRetries` controls the bounded structured-decision retries (`2` by default, `0` to disable, maximum `5`).

## [1.0.0] - 2026-08-02

### Added

- First stable public / Marketplace release
- Cross-platform CLI discovery (macOS, Windows, Linux candidates) with unit tests
- ProcessExecution-based official CLI sign-in (`grok login --device-auth`)
- Agent bridge hardening: progress-only response repair, mixed text/tool normalization, empty tool-call text
- Public documentation, CI, release workflow, original Marketplace icon
- Package verification that excludes sources, maps, VSIX checksums, and plan files

### Fixed

- Progress-only Agent replies (e.g. “Continuing…”) no longer end an unfinished VS Code tool loop (one schema-constrained repair attempt)
- Mixed text/tool structured responses are normalized to tool calls only
- SHA256SUMS and other non-runtime files excluded from the VSIX

### Changed

- Display name: **Grok Subscription in Copilot Chat VS Code**
- Extension identity: `adrian-francisco-lopez.grok-vscode-chat`
- Windows listed as unit-tested / community-verified (no maintainer Windows desktop available for this release)
- Linux remains community-supported

### Notes

- Unofficial community project; not affiliated with xAI, GitHub, or Microsoft
- Requires the separately installed official Grok CLI and subscription login
- Prefer installing from Marketplace after publication for auto-updates

## [0.3.1] - 2026-08-02

### Fixed

- Prevent progress-only Agent responses such as “Continuing…” from prematurely ending an unfinished VS Code tool loop; one schema-constrained repair attempt now forces the next tool action.
- Normalize mixed text/tool responses to tool calls only, avoiding final-looking preambles and inconsistent `kind=text` plus tool-call output.
- Exclude release checksum files from the VSIX payload and make package verification reject them.

### Changed

- Agent prompts now state explicitly that a tool batch is one step of the same task and that VS Code automatically returns tool results for the next step.
- Tool-call steps keep `text` empty and rely on VS Code’s active tool UI instead of writing permanent “Thinking…” placeholders into chat history.

### Notes

- This is a local patch candidate until separately released. VS Code owns terminal-card expanders and image/tool-result rendering; the extension cannot patch that workbench UI.

## [0.3.0] - 2026-08-02

### Added

- First public GitHub prerelease candidate
- Public repository packaging: documentation, CI, Marketplace metadata, cross-platform CLI discovery tests
- ProcessExecution-based sign-in task (shell-quoting independent)
- Pure `discoverCliPath` for macOS, Windows, and Linux candidates
- Original Marketplace icon and package identity (`adrian-francisco-lopez.grok-vscode-chat`)
- Community docs: ARCHITECTURE, TROUBLESHOOTING, RELEASING, WINDOWS_TEST_CHECKLIST, SECURITY, PRIVACY, SUPPORT, CONTRIBUTING

### Changed

- Display name: **Grok Subscription in Copilot Chat VS Code**
- Publisher ID set to `adrian-francisco-lopez` (Marketplace portal creation still required by owner)
- Neutral local cwd for CLI processes; `shell: false` on spawns
- Missing-auth UX offers Sign In / Show Status / Cancel

### Notes

- Not a Marketplace stable release. Promote to `1.0.0` only after the owner Windows gate on this VSIX.
- Linux remains community-supported.

## [0.2.4] - 2026-08-02

### Security

- Expanded CLI tool isolation deny-list and empty-by-intersection allowlist so headless Grok cannot run agent/interactive tools behind VS Code
- Clarified Agent prompts: never claim interactive channels are closed; route clarification through VS Code tools

### Changed

- Always apply language-model isolation args on Ask and Agent headless calls
- Removed the Ask-mode setting that could re-enable CLI tools

## [0.2.3] - 2026-08-01

### Added

- Native per-model Thinking Effort (`reasoningEffort`) configuration schema for Copilot Chat
- Forward request-specific effort to the Grok CLI as `--effort`

## [0.2.2] - 2026-08-01

### Fixed

- Default Ask and Agent decision turns are unlimited (`0` omits `--max-turns`), matching CLI native behavior

## [0.2.1] - 2026-08-01

### Added

- Image input via ACP image blocks and private short-lived prompt files
- Catalog-aware input token budget and reasoning effort handling
- Safe subscription usage command (opens official page)
- Separate `grokChat.agentDecisionMaxTurns` setting

## [0.2.0] - 2026-08-01

### Added

- Local technical baseline: Ask streaming, Agent tool bridge, CLI auth checks, model cache discovery

## [1.0.0] - TBD

First stable Visual Studio Marketplace release after the owner-run Windows gate passes on a `0.3.x` candidate.
