# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Public repository packaging: documentation, CI, Marketplace metadata, cross-platform CLI discovery tests
- ProcessExecution-based sign-in task (shell-quoting independent)
- Pure `discoverCliPath` for macOS, Windows, and Linux candidates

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

## [0.3.0] - TBD

Public GitHub prerelease candidate (not Marketplace stable). Promoted after repository polish, CI, and packaging gates.

## [1.0.0] - TBD

First stable Visual Studio Marketplace release after the owner-run Windows gate passes on a `0.3.x` candidate.
