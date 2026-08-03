# Grok CLI Chat for VS Code — Public Release Implementation Plan

Status: `v1.0.0` stable baseline; local `v1.0.1` Agent reliability patch candidate installed for owner testing
Plan date: 2026-08-02  
Current local version: `1.0.1` (unpublished patch candidate)
Current source: the repository directory containing this plan  
Recommended GitHub repository: `Adrian-Francisco-Lopez/grok-vscode-chat`  
Target distribution: GitHub source + GitHub Releases + Visual Studio Marketplace  
Optional later distribution: Open VSX

## 1. Objective

Turn the working private extension into a trustworthy public VS Code extension that lets a user select Grok in VS Code Chat and Agent mode while using the user's existing official Grok CLI authentication and subscription.

The finished project must:

- remain an unofficial, independent integration;
- never request or store an xAI API key for the normal subscription path;
- never copy, export, upload, or bundle the user's Grok CLI authentication files;
- leave tool approval and execution to VS Code in Agent mode;
- publish auditable source and reproducible VSIX artifacts on GitHub;
- be installable and auto-updatable through the Visual Studio Marketplace;
- support macOS and Windows as maintainer-tested platforms;
- treat Linux as best-effort/community-supported without blocking publication;
- provide enough documentation and diagnostics for community bug reports and pull requests.

## 2. Instructions for the implementing agent

This document is the execution checklist and progress record. The implementing agent must work through it in order.

- [ ] Read this entire document before changing files.
- [ ] Work in the extension repository directory containing this plan, not in the Venezia repository.
- [ ] Preserve the currently working `0.2.0` installation and VSIX as a local recovery artifact.
- [ ] Never read, print, copy, commit, upload, or inspect the contents of `~/.grok/auth.json` beyond the minimum presence/validity check already required by the extension.
- [ ] Never place Marketplace credentials, Azure credentials, tokens, or GitHub tokens in files, logs, command arguments, issues, releases, or commits.
- [ ] Use `npm ci` and the committed lockfile in CI and release builds.
- [ ] Do not use `pip`, `npm publish`, a remote `curl | shell` installer, or a custom package manager as the end-user installation method.
- [ ] Do not publish to GitHub or the Marketplace until the corresponding release gate in this plan is satisfied.
- [ ] Do not rewrite or replace a published tag, GitHub Release artifact, or Marketplace version. Fixes receive a new patch version.
- [ ] Mark checkboxes as work is completed and add dated entries to the progress log at the end of this file.
- [ ] End each milestone with a small, coherent commit and the verification evidence named by that milestone.
- [ ] Stop for user input only at checkpoints explicitly labelled `USER ACTION` or when an external identity/consent decision cannot safely be inferred.

## 3. Explicit scope and non-goals

### In scope

- Public repository creation and configuration.
- Source, documentation, tests, CI, release automation, and Marketplace metadata.
- Cross-platform path discovery and sign-in launching for macOS and Windows.
- Linux-compatible code where practical, without requiring a Linux human tester.
- GitHub Release VSIX artifacts and checksums.
- First Visual Studio Marketplace publication.
- A maintainable patch-release process after publication.

### Out of scope for the first public release

- Reimplementing xAI OAuth.
- Reading or directly using Grok bearer/refresh tokens.
- Calling xAI APIs directly instead of going through the official Grok CLI.
- Bundling or auto-installing the Grok CLI.
- Shipping the Grok CLI binary inside the VSIX.
- Using the Grok CLI's own tools behind VS Code's back.
- Linux maintainer certification or Linux-specific support guarantees.
- VS Code for the Web, because a web extension cannot spawn the local Grok executable.
- Commercial support, paid features, telemetry, analytics, or sponsorship in the first release.

## 4. User-owned actions versus agent-owned actions

The goal is maximum agent autonomy, but identity providers require a few actions by the account owner.

### Agent-owned

- [ ] All code and documentation changes.
- [ ] Git initialization, commits, repository creation, repository settings available through `gh`, and pushing.
- [ ] CI workflows, release workflow, VSIX packaging, checksums, release notes, tags, and GitHub Releases.
- [ ] Marketplace-ready manifest and assets.
- [ ] Publisher and extension availability checks that can be performed read-only.
- [ ] Running local and CI verification.
- [ ] Publishing with `vsce` once the owner has completed the required Marketplace identity setup and authorized the action.
- [ ] Post-publication installation and metadata verification.

### USER ACTION — unavoidable identity or manual-product checks

- [ ] Choose and approve the permanent Visual Studio Marketplace publisher ID. Publisher IDs cannot be changed later.
- [ ] Sign in to the Marketplace/Azure DevOps publisher portal and create or grant access to that publisher when prompted.
- [ ] Provide publication authorization through the approved Microsoft identity flow. Do not send a token in chat.
- [ ] Perform the separate Windows functional test and report pass/fail. The implementing agent must not delay repository/documentation preparation while this test is pending.
- [ ] Approve the final public GitHub push, GitHub Release, and Marketplace publication when the agent requests external-write authorization.

## 5. Current-state audit

The implementing agent must verify this list again before editing, because the code may have changed since the plan was written.

- [x] The extension works locally on macOS.
- [x] Version `0.2.0` was the original installed local baseline; `0.2.4` is now installed for owner testing.
- [x] Ask mode streams Grok CLI output.
- [x] Agent mode advertises `toolCalling: true` and returns `LanguageModelToolCallPart` objects.
- [x] Agent tool selection was live-tested through the Grok subscription CLI.
- [x] Eleven deterministic provider/capability/isolation tests pass in the `0.2.4` hardening candidate.
- [x] The source has an MIT license file.
- [x] VSIX packaging works.
- [x] Image input is advertised and forwarded to the CLI as ACP image blocks.
- [x] Grok 4.5's 500,000-token catalog window is exposed as a conservative 400,000-token input budget using its 80% compaction threshold.
- [x] Reasoning effort defaults to the selected model's catalog default and can be changed with a command.
- [x] Ask and Agent decisions omit `--max-turns` by default, matching the Grok CLI's native unlimited behavior; optional positive safety caps remain available.
- [x] Grok models contribute Copilot Chat's native `reasoningEffort` configuration schema and forward the per-request selection to the CLI.
- [x] A subscription-usage command opens the official Grok usage page without reading tokens or relying on an undocumented billing API.
- [x] The Grok CLI's interactive-only `ask_user_question` and plan channels are blocked in headless mode; clarification uses an advertised VS Code question/input tool or ordinary chat text.
- [x] All Grok CLI tools are disabled in both Ask and Agent mode with a current-tool denylist plus an empty-by-intersection session allowlist, including user-configured MCP and future tools.
- [ ] The source directory is not yet a Git repository.
- [ ] `package.json` still uses the local-only publisher ID `local-adrian`.
- [x] `package.json` uses `private: true`; keep this npm safety guard because Marketplace publication uses `vsce`, not `npm publish`.
- [ ] The README still describes the extension as private/local and contains machine-specific paths.
- [ ] The license copyright line says `local use only`, which is inappropriate for a public MIT project.
- [ ] Old local VSIX files exist in the source directory. They are ignored and must not be committed.
- [ ] There is no CI, release workflow, changelog, support policy, security policy, privacy disclosure, contribution guide, issue templates, or Marketplace artwork.
- [ ] Windows path discovery and login launching are not yet publication-quality.
- [ ] Linux has not been manually tested and must be labelled community-supported.

## 5.1 Pre-release hardening baseline added after the initial plan

Versions `0.2.1` through `0.2.4` fix issues discovered during real Agent use. The implementing agent must preserve these behaviors while publicizing the project:

- [ ] Keep `capabilities.imageInput: true` and regression tests proving VS Code `LanguageModelDataPart` images reach both Ask and Agent CLI calls.
- [ ] Keep image transport on private short-lived JSON prompt files rather than command-line base64, which can exceed Windows' command-line limit.
- [ ] Keep prompt-file cleanup on success, error, and cancellation; never log image bytes or prompt-file contents.
- [ ] Keep the native per-model `configurationSchema.properties.reasoningEffort` selector in the `navigation` group, populated from each model's `reasoning_efforts` catalog.
- [ ] Keep the catalog's supported default (`high` for the current Grok 4.5 metadata) as the native selector default; keep extension setting `auto` only as the compatibility fallback.
- [ ] Keep explicit effort validation against each model's `reasoning_efforts` catalog and give `options.modelConfiguration.reasoningEffort` precedence over the extension fallback setting.
- [ ] Keep `grokChat.agentDecisionMaxTurns` separate from Ask-mode `grokChat.maxTurns`; both default to `0`, meaning the extension omits `--max-turns` and preserves the CLI's unlimited behavior. A positive value is an explicit user-selected safety cap.
- [ ] Preserve the specific actionable error if the Agent decision limit is still exhausted.
- [ ] Derive the advertised input budget from the CLI catalog's context window and compaction threshold, reserving space for output/reasoning/protocol overhead.
- [ ] Keep image-aware and tool-result-aware token estimation; document that it remains an estimate.
- [ ] Keep subscription usage safe: open the official usage page or a future documented CLI command. Do not parse `auth.json`, scrape internal logs, or call the CLI's private billing extension directly.
- [ ] Keep Grok CLI tools unconditionally disabled in both Ask and Agent mode. Do not restore the removed `grokChat.disableCliTools` escape hatch: headless CLI tool execution bypasses VS Code's tool visibility and approvals.
- [ ] Preserve both isolation layers: deny known underlying/client-facing Grok tool IDs and pass the positive `--tools ask_user_question` clamp while also denying `ask_user_question`, yielding an empty toolset even for configured MCP or newly added CLI tools.
- [ ] Keep the tool-aware prompt rule: use `vscode_askQuestions` (verified present in the installed Copilot Chat 0.59.0 bundle) or another VS Code question/input tool when one is advertised, otherwise ask one concise question as normal chat text, and never report that the Grok CLI question channel is closed.
- [ ] Treat Grok CLI `--no-plan`, `--no-subagents`, and `--no-ask-user` as insufficient isolation until upstream headless options explicitly propagate them. The `0.2.4` audit used `xai-org/grok-build` commit `a4221165824e5b1f5c4c10b7459f65e78dd6448d`.
- [ ] Add the `0.2.1`, `0.2.2`, `0.2.3`, and `0.2.4` changes to the public changelog before the first GitHub prerelease.

## 6. Definition of done

The public-release project is complete only when all of the following are true:

- [ ] A public GitHub repository contains the reviewed source and documentation.
- [ ] No secret, auth file, generated session, local absolute path, or private project data exists in Git history or release artifacts.
- [ ] Required CI checks pass from a clean clone.
- [ ] A tagged GitHub Release contains the VSIX, checksum file, release notes, and optional provenance attestation.
- [ ] The Windows owner-test gate is recorded as passed for the version being promoted.
- [ ] The exact tested GitHub Release VSIX is published to the Visual Studio Marketplace; it is not rebuilt separately.
- [ ] The Marketplace listing renders correctly and installs by extension ID in a clean VS Code profile.
- [ ] Ask mode, Agent mode, authentication guidance, cancellation, and diagnostics work on maintainer-tested macOS and Windows environments.
- [ ] Linux is clearly labelled best-effort/community-supported, with contribution instructions for fixes.
- [ ] The release and rollback procedures are documented well enough for another agent to publish a patch safely.

---

# Milestone A — Freeze decisions and create a recovery baseline

## A1. Preserve the known-good state

- [x] Run `npm test` in the current source directory and save only the summary in the progress log.
- [x] Preserve the private `0.2.0` through `0.2.3` VSIX files, then run `npm run package` and confirm the hardened `0.2.4` VSIX can be built.
- [x] Record the SHA-256 of the known-good local `0.2.0` VSIX in the progress log.
- [ ] Copy the known-good VSIX to a local backup directory outside the future Git repository if one does not already exist.
- [x] Keep the `0.2.0` through `0.2.3` VSIX files as recovery artifacts; upgrading the installed extension to the tested `0.2.4` candidate is permitted.

## A2. Fix public identity decisions

Recommended defaults:

- Repository: `Adrian-Francisco-Lopez/grok-vscode-chat`
- Extension package name: `grok-vscode-chat`
- Display name: `Grok CLI Chat (Subscription)`
- Short description: `Use your Grok CLI subscription as a selectable model in VS Code Chat and Agent mode—no xAI API key required.`
- License: MIT
- Public prerelease line: `0.3.x`
- First stable Marketplace version: `1.0.0`

Checklist:

- [ ] Read-only check that the proposed GitHub repository name is available.
- [ ] Read-only check that the proposed Marketplace publisher and extension identifier do not collide.
- [ ] `USER ACTION`: approve the permanent Marketplace publisher ID before creating it.
- [ ] Decide whether the public author name is `Adrian Francisco López`, `Adrian-Francisco-Lopez`, or another deliberate public identity.
- [ ] Replace the license copyright line with the chosen public author identity and year.
- [ ] Record final identifiers in the decision log below.

## A3. Versioning policy

- [ ] Keep `0.2.0` as the original private/local recovery baseline, `0.2.1` as the first hardening artifact, `0.2.2` as the unlimited-turn correction, `0.2.3` as the native-reasoning-selector artifact, and `0.2.4` as the headless-tool-isolation pre-publication baseline.
- [ ] Use `0.3.0` for the first public GitHub prerelease candidate after repository polish.
- [ ] If Windows testing finds a problem, publish the fix as `0.3.1`, `0.3.2`, and so on; never replace `0.3.0` assets.
- [ ] Publish `1.0.0` to the Marketplace only after the chosen `0.3.x` candidate passes the owner-run Windows gate.
- [ ] After `1.0.0`, use SemVer: patch for fixes, minor for backward-compatible features, major for breaking settings/identity/protocol changes.
- [ ] Never reuse a Marketplace version number, even if a bad version is removed.

### Milestone A exit evidence

- [ ] Baseline test summary recorded.
- [ ] Baseline VSIX checksum recorded.
- [ ] Public name, author identity, publisher placeholder, and version path recorded.
- [ ] Commit: `docs: establish public release baseline and identity`

---

# Milestone B — Convert the folder into a clean public repository

## B1. Repository hygiene

- [ ] Initialize Git with `main` as the default branch.
- [ ] Review `.gitignore`; it must exclude `node_modules/`, `out/`, `*.vsix`, logs, editor caches, OS files, Grok sessions, auth files, environment files, and temporary diagnostics.
- [ ] Add explicit secret patterns such as `.env*`, `*.pem`, `*.key`, and local auth/session exports while allowing a safe `.env.example` if ever needed.
- [ ] Confirm no parent-directory files are accidentally included.
- [ ] Confirm old `0.1.x` and `0.2.0` VSIX files remain untracked.
- [ ] Confirm generated `out/` is built by CI and not committed unless a documented Marketplace requirement later makes that necessary.
- [ ] Add `.editorconfig` for UTF-8, LF, final newline, two-space JSON/Markdown indentation, and project-appropriate TypeScript formatting.
- [ ] Add `.gitattributes` to normalize text and mark PNG/VSIX assets as binary.

## B2. Git history secret and privacy audit

Before the first commit:

- [ ] Search source and generated output for `auth.json`, bearer tokens, refresh tokens, API keys, local usernames, `/Users/`, Windows user paths, Venezia content, and copied prompt/session text.
- [ ] Inspect source maps for embedded machine paths. Source maps must not be packaged publicly unless verified safe.
- [ ] Run a secret scanner if available; otherwise use targeted `rg` patterns and `git diff --cached` inspection.
- [ ] Inspect `npm pack --dry-run` or `vsce ls` output to see exactly what packaging would include.
- [ ] Confirm the VSIX contains only the manifest, license, public README, icon/assets, and runtime JavaScript required by the extension.

## B3. Initial commits

- [ ] Make an initial source commit without generated VSIX files or `node_modules`.
- [ ] Use a conventional, descriptive commit message.
- [ ] Run `git status --short` and confirm it is clean.
- [ ] Do not create the remote repository until Milestones C–F have at least local drafts, unless the owner explicitly prefers incremental private work in a public repo.

### Milestone B exit evidence

- [ ] Clean Git status.
- [ ] Package-content list reviewed.
- [ ] Secret scan shows no findings.
- [ ] Commit: `chore: initialize public extension repository`

---

# Milestone C — Productionize cross-platform CLI and authentication behavior

## C1. Make CLI discovery testable and cross-platform

Refactor path discovery into a pure/testable function that accepts platform, home directory, environment PATH, and filesystem probes.

- [ ] Respect `grokChat.cliPath` first.
- [ ] Validate a configured path and provide a clear actionable error if it is missing or not executable.
- [ ] Resolve `grok` from `PATH` without invoking a shell.
- [ ] Support macOS candidates including `~/.grok/bin/grok`, `~/.local/bin/grok`, `/usr/local/bin/grok`, and `/opt/homebrew/bin/grok` where applicable.
- [ ] Support Windows candidates including `%USERPROFILE%\.grok\bin\grok.exe` and PATH resolution of `grok.exe`/`grok.cmd` as appropriate to the official installer.
- [ ] Keep reasonable Linux candidates, but label Linux runtime support as community-tested rather than maintainer-certified.
- [ ] Do not search broad system directories recursively.
- [ ] Do not execute an arbitrary detected file until its path is resolved and reported to the user through Status/Diagnostics.

## C2. Replace shell-dependent login command construction

The current quoted terminal string may fail under PowerShell or another shell.

- [ ] Replace raw `terminal.sendText('"<path>" login ...')` construction with a cross-platform process/task API such as `vscode.ProcessExecution` so the executable and arguments remain separate.
- [ ] Use the official `grok login --device-auth` flow for the command named `Sign In (CLI)`.
- [ ] Make the login task visible in an integrated terminal so users can read the URL/code and errors.
- [ ] Do not invoke a shell with concatenated user-controlled text.
- [ ] Do not open an authentication URL guessed by the extension; let the official CLI own the flow.
- [ ] After login completion or auth-file creation, refresh model information without requiring extension reinstallation.

## C3. Improve missing/expired authentication UX

- [ ] When no CLI auth file is present, keep the model discoverable but show a clear `Sign In` action on first interactive use.
- [ ] If VS Code performs silent model discovery, do not show disruptive UI.
- [ ] On an actual user request without credentials, offer `Sign In`, `Show Status`, and `Cancel` instead of only returning unexplained model text.
- [ ] Continue to let the official CLI handle refreshable OAuth tokens.
- [ ] Detect common unauthorized/expired-session CLI errors and offer reauthentication.
- [ ] Never log auth-file contents or token-shaped values.
- [ ] Make README wording accurate: the extension may read/parse the local auth file only to detect an existing CLI login; it does not extract, copy, or use token values itself.

## C4. CLI compatibility and failure handling

- [ ] Run `grok --version` with a timeout and expose the result in `Show Status`.
- [ ] Document the Grok CLI version used for release testing (`0.2.118` at plan creation).
- [ ] Determine a defensible minimum CLI version or fail gracefully when required flags/output fields are absent.
- [ ] Accept both `structuredOutput` and `structured_output` where compatibility requires it.
- [ ] Handle malformed JSON, empty output, nonzero exit, missing binary, cancellation, timeout, network failure, and authentication failure with sanitized messages.
- [ ] Preserve cancellation by terminating the direct child process; verify behavior on Windows.
- [ ] Ensure CLI stderr is not displayed with ANSI escapes.
- [ ] Do not include the complete prompt or tool arguments in default logs.
- [ ] Consider a small concurrency limit so multiple VS Code requests do not create avoidable auth-lock contention or uncontrolled CLI process fan-out.

## C5. Workspace and remote-host behavior

- [ ] Decide deliberately where the extension host should run. Because it spawns a local executable, evaluate `extensionKind: ["ui"]` for remote workspaces.
- [ ] Do not pass a remote workspace `fsPath` as a local process working directory.
- [ ] Consider using a neutral local working directory for CLI inference because VS Code already supplies context and owns tools.
- [ ] Document that the CLI stores its normal local session history under the user's Grok data directory.
- [ ] Document Remote SSH/Codespaces behavior accurately or state it is unsupported until verified.
- [ ] State explicitly that VS Code for the Web is unsupported.

### Milestone C exit evidence

- [ ] macOS CLI discovery tests pass.
- [ ] Windows CLI discovery and login-command unit tests pass without requiring a Windows machine.
- [ ] Missing CLI and missing auth UX have deterministic tests.
- [ ] No shell string concatenation remains in the authentication launch path.
- [ ] Commit: `feat: harden cross-platform CLI authentication`

---

# Milestone D — Harden the Agent bridge and provider contract

## D1. Preserve the successful architecture

- [ ] Keep `isUserSelectable: true`.
- [ ] Keep `capabilities.toolCalling: true` so the model is eligible for Agent and editor model pickers.
- [ ] Keep VS Code as the owner of tool approval, execution, and result delivery.
- [ ] Keep Grok CLI tools forcibly disabled for Agent bridge calls regardless of the Ask-mode setting.
- [ ] Keep schema-constrained tool selection through the official CLI subscription path.
- [ ] Do not claim that the extension is an official Copilot or xAI provider.

## D2. Provider correctness

- [ ] Validate every structured tool call: known tool name, object arguments, maximum tool-call count, and nonempty required selection.
- [ ] Serialize prior assistant tool calls and user tool results with stable call IDs.
- [ ] Preserve text-only final responses.
- [ ] Preserve multiple parallel tool calls where VS Code supports them.
- [ ] Respect `LanguageModelChatToolMode.Auto` and `Required`.
- [ ] Ensure invalid output produces a useful provider error rather than invoking an unknown tool.
- [ ] Keep input-size and output-size limits honest; do not advertise unsupported image input.
- [ ] Review token counting. Document the four-characters-per-token estimate or adopt a better local tokenizer only if it adds no heavy runtime dependency.
- [ ] Confirm no prompt/tool schema is written to the extension's own log channel.

## D3. Security boundaries

- [ ] Ensure all CLI calls use `spawn`/process APIs with argument arrays and `shell: false` behavior.
- [ ] Treat `grokChat.cliPath` as an explicit user-authorized executable override and document the risk.
- [ ] Keep the CLI's filesystem, web, subagent, memory, and internal tool paths disabled during Agent bridge calls.
- [ ] Confirm VS Code still shows normal tool approvals and tool progress.
- [ ] Confirm the extension does not invoke `vscode.lm.invokeTool` itself unless a future design explicitly requires it.
- [ ] Add regression tests ensuring a malicious tool name or arguments cannot become shell syntax.

### Milestone D exit evidence

- [ ] Unit tests cover text, one tool, multiple tools, required mode, invalid tool, prior tool results, cancellation, malformed CLI output, and CLI error.
- [ ] Existing live macOS behavior still works.
- [ ] Commit: `test: harden Grok Agent bridge contract`

---

# Milestone E — Public documentation, policies, and community files

## E1. Rewrite `README.md` as the Marketplace page

The README must contain, in this order:

- [ ] Original extension icon/title and one-sentence value proposition.
- [ ] A prominent unofficial-project disclaimer near the top.
- [ ] Status badges for CI, latest release, Marketplace version, license, and supported VS Code version after URLs exist.
- [ ] A concise explanation of subscription-backed CLI use versus BYOK.
- [ ] Feature list: selectable models, Ask streaming, Agent tool loop, official CLI authentication, diagnostics.
- [ ] Compatibility table:
  - macOS: maintainer-tested;
  - Windows: maintainer-tested after owner gate;
  - Linux: best-effort/community-supported;
  - VS Code Web: unsupported;
  - remote workspaces: exact status based on Milestone C.
- [ ] Prerequisites with links to the official Grok CLI install docs and VS Code.
- [ ] Marketplace installation instructions first.
- [ ] GitHub Release/VSIX installation as the fallback, with the note that manual VSIX installs do not receive normal Marketplace auto-updates.
- [ ] Official Grok CLI installation commands for macOS/Linux and Windows, copied only from current official documentation.
- [ ] Sign-in flow and what happens when credentials are missing or expired.
- [ ] Ask-mode usage.
- [ ] Agent-mode usage and a simple architecture explanation.
- [ ] Command and setting tables.
- [ ] Security/privacy summary.
- [ ] Local session-storage disclosure for the Grok CLI.
- [ ] Troubleshooting links.
- [ ] Known limitations and performance/latency note for schema-constrained Agent steps.
- [ ] Contribution invitation, explicitly welcoming Linux fixes and verification reports.
- [ ] License and trademark disclaimer.
- [ ] No personal absolute filesystem paths.

Recommended disclaimer:

> Unofficial community project. This extension is not affiliated with, endorsed by, or sponsored by xAI, GitHub, or Microsoft. Grok and xAI are trademarks of their respective owners. GitHub Copilot and Visual Studio Code are trademarks of their respective owners. The extension requires the separately installed official Grok CLI and uses credentials managed by that CLI.

The agent must confirm the final wording is descriptive and does not imply legal endorsement.

## E2. Add project documentation

- [ ] `CHANGELOG.md` using Keep a Changelog style, with `0.2.0` documented as the local technical baseline and `0.3.0` as the public prerelease.
- [ ] `CONTRIBUTING.md` with setup, `npm ci`, build, tests, packaging, architecture boundaries, issue-first guidance for large changes, and PR expectations.
- [ ] `SECURITY.md` with supported versions, private vulnerability-reporting instructions, threat boundaries, and a prohibition on attaching auth/session files to issues.
- [ ] `SUPPORT.md` explaining GitHub Issues, diagnostics collection, what is in scope, and community-supported Linux status.
- [ ] `PRIVACY.md` explaining no extension telemetry, no extension-owned credential storage, what is passed to the CLI, local CLI session history, and that xAI/VS Code data handling is governed by their respective products and user agreements.
- [ ] `docs/ARCHITECTURE.md` documenting provider discovery, Ask path, Agent bridge path, auth path, process isolation, and trust boundaries.
- [ ] `docs/TROUBLESHOOTING.md` covering model absent in picker, Agent versus Ask, missing CLI, login, expired login, output format changes, Windows paths, network/proxy, logs, and safe diagnostics.
- [ ] `docs/RELEASING.md` containing the exact clean-build, tag, GitHub Release, Marketplace promotion, verification, and patch-release procedure.
- [ ] `docs/WINDOWS_TEST_CHECKLIST.md` for the owner-run external test; this remains separate from the implementation process.

## E3. Community templates

- [ ] `.github/ISSUE_TEMPLATE/bug_report.yml` requesting OS, VS Code version, Copilot Chat version if applicable, Grok CLI version, extension version, mode, sanitized logs, and reproduction steps.
- [ ] Explicit warning in the bug form: never attach `auth.json`, tokens, Grok session transcripts, proprietary code, or unsanitized prompts.
- [ ] `.github/ISSUE_TEMPLATE/feature_request.yml`.
- [ ] `.github/ISSUE_TEMPLATE/config.yml` linking security reports to `SECURITY.md`.
- [ ] `.github/PULL_REQUEST_TEMPLATE.md` with tests, docs, security/privacy, platform impact, and checklist update fields.
- [ ] Optional `CODE_OF_CONDUCT.md` using a recognized standard if the owner wants community governance; otherwise document expected respectful behavior in `CONTRIBUTING.md`.
- [ ] Optional `CODEOWNERS` naming the maintainer.

### Milestone E exit evidence

- [ ] Markdown links pass a local link check or manual validation.
- [ ] No private/local wording or personal absolute path remains.
- [ ] Disclaimer appears in README, Marketplace content, and release notes.
- [ ] Commit: `docs: prepare public documentation and community policies`

---

# Milestone F — Marketplace manifest and visual assets

## F1. Update `package.json`

After the permanent publisher ID is approved:

- [ ] Replace `publisher: "local-adrian"` with the permanent Marketplace publisher ID.
- [ ] Keep `private: true` to prevent accidental npm publication. This does not prevent packaging or publishing with `vsce`.
- [ ] Keep a stable extension `name`; changing it later creates a different Marketplace identity.
- [ ] Set the public display name and concise description.
- [ ] Add `repository`, `homepage`, and `bugs` URLs pointing to the public GitHub repository.
- [ ] Add `license: "MIT"`.
- [ ] Add `icon: "assets/icon.png"`.
- [ ] Add a restrained `galleryBanner` color/theme.
- [ ] Add `pricing: "Free"` if desired for explicit Marketplace labelling.
- [ ] Review categories and keywords against the current Marketplace schema; use only accepted values.
- [ ] Review `engines.vscode` against the first VS Code version that actually supports every API and model-picker field used by the extension. Do not claim `^1.104.0` without verification.
- [ ] Add `extensionKind` only after remote/local behavior is verified.
- [ ] Do not add an extension dependency on GitHub Copilot unless clean-profile testing proves it is technically required.
- [ ] Pin `@vscode/vsce` as a dev dependency instead of using an unbounded floating `npx --yes` release tool.
- [ ] Add scripts for `clean`, `compile`, `typecheck`, `test`, `lint`, `format:check`, `package:vsix`, and `verify:package`.

## F2. Original artwork and screenshots

- [ ] Create an original 256x256 or larger PNG icon; Marketplace requires PNG of at least 128x128.
- [ ] Do not copy the Grok, xAI, GitHub, Copilot, Microsoft, or VS Code logos.
- [ ] Avoid an icon that implies official affiliation.
- [ ] Keep the source design file in `assets/source/` only if its format and license are safe; exclude unnecessary source assets from the VSIX.
- [ ] Capture a sanitized screenshot of the model picker showing `Grok (subscription)`.
- [ ] Capture a sanitized Ask response screenshot.
- [ ] Capture a sanitized Agent tool-approval screenshot after the owner Windows test if useful.
- [ ] Ensure screenshots contain no proprietary repository names, usernames, filesystem paths, prompts, tokens, or personal notifications.
- [ ] Use HTTPS GitHub-hosted image URLs or safe relative repository paths compatible with `vsce`.
- [ ] Do not use an SVG as the Marketplace icon; `vsce` rejects user-provided SVG icons.

## F3. Package allowlist

- [ ] Tighten `.vscodeignore` so the VSIX includes runtime output, README, CHANGELOG if desired, LICENSE, icon, and necessary assets only.
- [ ] Exclude TypeScript source maps unless deliberately published after confirming they contain no local paths.
- [ ] Exclude tests, docs not needed at runtime, workflows, issue templates, local VSIX files, and development config from the VSIX.
- [ ] Run `vsce ls` and save the package file list in CI logs.
- [ ] Unzip the VSIX in a temporary directory and assert no forbidden files or strings.

### Milestone F exit evidence

- [ ] `vsce package` completes without warnings that affect publication.
- [ ] Marketplace README preview renders correctly.
- [ ] Icon and screenshots are original and sanitized.
- [ ] Package content audit passes.
- [ ] Commit: `chore: add Marketplace metadata and assets`

---

# Milestone G — Tests, linting, CI, and dependency maintenance

## G1. Deterministic test expansion

No CI test may use a real Grok subscription, auth file, or network inference call.

- [ ] Keep the existing provider tests.
- [ ] Add pure CLI-path tests for macOS, Windows, and Linux.
- [ ] Add tests for configured executable path and PATH fallback.
- [ ] Add login task/process argument tests for Windows and macOS.
- [ ] Add missing-auth, expired-auth-message, missing-CLI, malformed-output, cancellation, and nonzero-exit tests.
- [ ] Add structured bridge tests listed in Milestone D.
- [ ] Add package-manifest tests asserting publisher/name/version/engine/capabilities/commands/settings.
- [ ] Add a package-content verification script.
- [ ] Add an activation smoke test if it can run without accessing a language model.

## G2. Code quality tooling

- [ ] Add a minimal TypeScript-aware ESLint configuration.
- [ ] Add Prettier or another deterministic formatter.
- [ ] Run TypeScript in strict mode and keep `skipLibCheck` justified.
- [ ] Avoid blanket type suppression.
- [ ] Keep runtime dependencies at zero unless a clear benefit outweighs supply-chain cost.
- [ ] Commit the npm lockfile and use exact/reproducible CI installation.

## G3. GitHub Actions CI

Create `.github/workflows/ci.yml` for pushes and pull requests:

- [ ] Use pinned major versions of official GitHub actions.
- [ ] Use a supported Node LTS version compatible with the target VS Code extension host.
- [ ] Run `npm ci`.
- [ ] Run formatting check.
- [ ] Run lint.
- [ ] Run TypeScript compile/typecheck.
- [ ] Run all deterministic tests.
- [ ] Package a VSIX with the pinned `vsce` dependency.
- [ ] Run package-content verification.
- [ ] Upload the VSIX as a temporary CI artifact.
- [ ] Run on `ubuntu-latest` as the basic CI host; this does not claim Linux functional certification.
- [ ] Optionally add Windows and macOS matrix jobs for path/process unit tests if CI time remains reasonable.
- [ ] Never provide Grok auth or subscription secrets to CI.
- [ ] Use least-privilege workflow permissions, normally `contents: read`.

## G4. Dependency and repository automation

- [ ] Add Dependabot for npm and GitHub Actions on a modest weekly schedule.
- [ ] Configure grouped patch/minor development dependency updates where sensible.
- [ ] Add CodeQL for JavaScript/TypeScript if it adds value without excessive maintenance.
- [ ] Enable GitHub secret scanning and dependency alerts where available for a public repository.
- [ ] Add a branch ruleset after CI exists: protect `main`, block force pushes/deletion, and require CI for pull requests while preserving a documented maintainer emergency path.

### Milestone G exit evidence

- [ ] A clean local run passes every CI command.
- [ ] CI passes on the remote repository after it is created.
- [ ] The CI artifact installs in a temporary VS Code profile.
- [ ] Commit: `ci: add reproducible extension verification`

---

# Milestone H — Create and configure the public GitHub repository

## H1. Pre-push review

- [ ] Review every tracked file with `git ls-files`.
- [ ] Review the entire initial diff/history for secrets and private paths.
- [ ] Confirm `README.md` is suitable to become public immediately.
- [ ] Confirm the repository contains no generated VSIX or `node_modules`.
- [ ] Confirm license author identity is correct.
- [ ] Confirm the repository description and topics below.

Recommended repository description:

> Use your Grok CLI subscription as a selectable model in VS Code Chat and Agent mode—no xAI API key required. Unofficial community extension.

Recommended topics:

- `vscode-extension`
- `grok`
- `xai`
- `copilot-chat`
- `language-model`
- `agent-mode`
- `typescript`
- `cli`

## H2. Create the remote

- [ ] `USER APPROVAL`: obtain approval for creating a public repository and pushing the initial history.
- [ ] Create `Adrian-Francisco-Lopez/grok-vscode-chat` as public using `gh repo create` or the GitHub API.
- [ ] Set `origin` to the canonical repository.
- [ ] Push `main`.
- [ ] Set description, homepage, and topics.
- [ ] Enable Issues.
- [ ] Enable Discussions only if the owner wants a community Q&A surface; otherwise use Issues.
- [ ] Enable private vulnerability reporting if available.
- [ ] Configure the branch ruleset after the first CI run is green.
- [ ] Add repository social preview artwork only if it is original and sanitized.

## H3. Remote validation

- [ ] Open the public repository anonymously and verify all images/links render.
- [ ] Clone into a clean temporary directory.
- [ ] Run `npm ci`, tests, and packaging from the clean clone.
- [ ] Confirm CI passes.
- [ ] Confirm no GitHub Actions workflow has write permissions except the release workflow where required.

### Milestone H exit evidence

- [ ] Public repository URL recorded.
- [ ] Clean-clone build passes.
- [ ] Initial CI run link recorded.
- [ ] Commit/push: `chore: prepare first public prerelease`

---

# Milestone I — Build and publish the GitHub prerelease candidate

## I1. Release workflow

Create `.github/workflows/release.yml` with these properties:

- [ ] Trigger on tags matching `v*.*.*` and optionally a guarded `workflow_dispatch` dry run.
- [ ] Require the tag version to equal `package.json` and `package-lock.json` versions.
- [ ] Check out the exact tag.
- [ ] Run `npm ci`, formatting, lint, typecheck, and tests.
- [ ] Build one VSIX from the clean tag.
- [ ] Verify package contents.
- [ ] Name the file deterministically: `grok-vscode-chat-<version>.vsix`.
- [ ] Generate `SHA256SUMS.txt`.
- [ ] Optionally generate an SBOM and GitHub artifact provenance attestation.
- [ ] Create a GitHub Release and upload the exact VSIX and checksum.
- [ ] Use least privilege: `contents: write` only in the release job; add `id-token: write` only if provenance attestation is enabled.
- [ ] Never publish to the Visual Studio Marketplace automatically from this workflow until the first stable process has been proven.

## I2. Prepare `0.3.0`

- [ ] Update `package.json`, lockfile, and changelog to `0.3.0`.
- [ ] Ensure `0.3.0` is described as a public prerelease candidate, not stable Marketplace availability.
- [ ] Generate release notes covering features, requirements, tested platforms, Linux community status, privacy, disclaimer, known limitations, and safe bug-report instructions.
- [ ] Commit: `release: prepare v0.3.0`.
- [ ] Create an annotated `v0.3.0` tag.
- [ ] `USER APPROVAL`: push the tag and permit GitHub Release creation.

## I3. Verify GitHub Release

- [ ] Download the VSIX from the public release as an anonymous user.
- [ ] Verify its SHA-256 against `SHA256SUMS.txt`.
- [ ] Install it into a clean VS Code profile using `code --install-extension <path> --force`.
- [ ] Confirm the installed manifest version and publisher ID.
- [ ] Confirm macOS Ask and Agent smoke tests still work.
- [ ] Confirm the release is marked prerelease until Windows passes.
- [ ] Do not alter the release asset after publication. A failure produces `0.3.1`.

### Milestone I exit evidence

- [ ] GitHub Release URL recorded.
- [ ] Public artifact checksum recorded.
- [ ] Clean-profile install recorded.

---

# Milestone J — Separate owner-run Windows gate

This milestone is intentionally separate. The implementing agent prepares the checklist but does not perform or block earlier repository work on the owner's behalf.

The owner tests the exact downloaded GitHub Release VSIX, not a local rebuild.

## J1. Minimum Windows acceptance checklist

- [ ] Install the current official Grok CLI using the official Windows PowerShell instructions.
- [ ] Confirm `grok --version` works in a new terminal.
- [ ] Test extension installation from the downloaded VSIX.
- [ ] Test automatic CLI discovery from PATH.
- [ ] Test `Grok Chat: Show Status`.
- [ ] Test missing-auth flow or sign out temporarily if convenient.
- [ ] Test `Grok Chat: Sign In (CLI)` and browser/device authentication.
- [ ] Test the model appears in Ask mode.
- [ ] Test a streamed Ask response.
- [ ] Test the model appears in Agent mode.
- [ ] Test a read-only Agent tool call and normal VS Code approval.
- [ ] Test a benign edit tool call and review the proposed change.
- [ ] Test cancellation.
- [ ] Test `Grok Chat: Show Logs` and confirm no prompt/tool arguments/tokens appear.
- [ ] Test a CLI path containing spaces if practical.
- [ ] Record Windows version, VS Code version, Copilot Chat version, Grok CLI version, and extension version.

## J2. Outcome handling

- [ ] If all required Windows checks pass, mark the candidate approved for stable promotion.
- [ ] If a check fails, open a sanitized issue or give the agent the error and relevant log lines.
- [ ] Fix the failure on a new patch version (`0.3.1+`).
- [ ] Publish a new GitHub prerelease and retest only the affected paths plus core Ask/Agent smoke tests.
- [ ] Never replace the failed candidate's public asset.
- [ ] Linux remains non-blocking and community-supported.

### Milestone J exit evidence

- [ ] Passing candidate version recorded.
- [ ] Windows environment versions recorded.
- [ ] Any known limitations recorded in README/changelog.

---

# Milestone K — Create the Marketplace publisher and publication authorization

Marketplace publisher setup is identity-sensitive. The agent prepares and verifies everything possible, while the owner completes browser consent.

## K1. Publisher creation

- [ ] Review the current official VS Code Marketplace publishing documentation immediately before setup because authentication requirements can change.
- [ ] `USER ACTION`: sign in to Visual Studio Marketplace publisher management with the chosen Microsoft account.
- [ ] Create the approved permanent publisher ID and display name.
- [ ] Add a public support/repository URL and other safe publisher metadata.
- [ ] Do not claim verified-publisher status; new publishers are not eligible immediately.
- [ ] Record the publisher ID in `package.json` and the decision log.
- [ ] Confirm the resulting extension ID is `<publisher>.grok-vscode-chat`.

## K2. Authentication strategy

As of this plan, Microsoft recommends Entra ID/workload identity rather than long-lived Azure DevOps PATs, and global PATs are scheduled for retirement on 2026-12-01.

Preferred order:

1. Manual first upload through the Marketplace publisher management page using the already-built VSIX. This avoids storing a publishing secret and is acceptable for the first release.
2. Entra ID/workload-identity automation for later releases if the owner wants fully automated Marketplace publishing.
3. A short-lived PAT only as a temporary fallback before retirement, never committed or sent in chat.

Checklist:

- [ ] Choose and document the first-publication method.
- [ ] Do not add a PAT-based GitHub Actions workflow as the durable default.
- [ ] If Entra automation is configured, use workload identity federation and least privilege, assign only Marketplace Contributor rights, and verify `vsce publish --azure-credential` against current official docs.
- [ ] If manual upload is chosen, the agent must still produce and checksum the exact VSIX; the owner only performs the portal upload/confirmation.
- [ ] Never rebuild during Marketplace publication.

### Milestone K exit evidence

- [ ] Publisher management URL/ID recorded without credentials.
- [ ] Publication method recorded.
- [ ] Package publisher matches the Marketplace publisher.

---

# Milestone L — Promote the passing candidate to `1.0.0`

## L1. Stable release preparation

- [ ] Confirm the Windows gate passed on the latest `0.3.x` candidate.
- [ ] Confirm macOS smoke tests pass on the same source commit.
- [ ] Confirm all CI checks pass.
- [ ] Confirm no open severity-high security or credential-handling issue exists.
- [ ] Confirm README compatibility claims exactly match tested reality.
- [ ] Confirm Marketplace manifest, icon, screenshots, links, disclaimer, license, support, and privacy text are final.
- [ ] Update version to `1.0.0` in `package.json` and lockfile.
- [ ] Update CHANGELOG with the complete stable release entry.
- [ ] Mark `1.0.0` as the first supported public release in `SECURITY.md`.
- [ ] Commit: `release: prepare v1.0.0`.

## L2. Build once, promote the same artifact

- [ ] Tag `v1.0.0` and let the release workflow build the VSIX.
- [ ] Download the release artifact and verify its checksum.
- [ ] Install it into a clean profile and perform short macOS smoke tests.
- [ ] Confirm the VSIX's publisher, name, version, engine, commands, settings, icon, and package contents.
- [ ] Use this exact VSIX for Marketplace publication.
- [ ] Do not run a separate local `vsce package` for the Marketplace.

## L3. Publish to Visual Studio Marketplace

- [ ] `USER APPROVAL`: obtain explicit approval for the public Marketplace write.
- [ ] Publish using the method chosen in Milestone K.
- [ ] Wait for Marketplace processing/signing.
- [ ] Open the Marketplace page anonymously and verify title, author, disclaimer, images, links, version, license, support, privacy, and changelog.
- [ ] Install by public extension ID into a clean VS Code profile.
- [ ] Confirm the Marketplace-installed copy reports `1.0.0` and receives the normal publisher-trust prompt.
- [ ] Run Ask and Agent smoke tests.
- [ ] Add the Marketplace URL/badge to README and repository homepage in a small follow-up documentation commit if it could not be known before publication.
- [ ] Update the GitHub `v1.0.0` release notes with the Marketplace installation link without replacing artifacts.

### Milestone L exit evidence

- [ ] GitHub stable Release URL recorded.
- [ ] Marketplace listing URL recorded.
- [ ] Marketplace clean-profile installation recorded.
- [ ] Exact VSIX checksum recorded for both channels.

---

# Milestone M — Post-publication operations

## M1. First 72 hours

- [ ] Monitor GitHub Issues and Marketplace reviews for install/auth/model-picker failures.
- [ ] Triage reports by extension version, VS Code version, Grok CLI version, OS, and mode.
- [ ] Ask for sanitized `Grok Chat` output only; never ask for auth/session files.
- [ ] Label Linux reports `platform:linux` and welcome community pull requests.
- [ ] If a serious defect is confirmed, prepare a patch release rather than replacing `1.0.0`.
- [ ] If a credential leak or remote-code vulnerability is found, follow `SECURITY.md`, publish a fixed patch urgently, and consider unpublishing only when necessary.

## M2. Normal patch release procedure

- [ ] Reproduce and add a regression test.
- [ ] Implement the smallest fix.
- [ ] Update CHANGELOG and patch version.
- [ ] Run all checks.
- [ ] Tag and publish a GitHub Release.
- [ ] Promote the exact GitHub VSIX to Marketplace.
- [ ] Verify Marketplace installation.
- [ ] Never delete the latest Marketplace version casually; Marketplace version deletion/removal is irreversible and version numbers cannot be reused.

## M3. Optional future work

- [ ] Publish to Open VSX only after verifying the target editor provides compatible Chat/Language Model APIs.
- [ ] Add Marketplace publishing automation with Entra workload identity if manual releases become burdensome.
- [ ] Add community-confirmed Linux status after a reproducible report or accepted PR.
- [ ] Add Remote SSH/Codespaces support if the local/remote CLI architecture is explicitly designed and tested.
- [ ] Consider a lightweight compatibility adapter if future Grok CLI output schemas change.
- [ ] Consider a `Copy Sanitized Diagnostics` command.
- [ ] Consider signed GitHub artifacts/provenance and an SBOM if not included in `1.0.0`.
- [ ] Apply for Marketplace verified-publisher status only after eligibility requirements are met; it is not a launch blocker.

---

# Release gate summary

## Gate 1 — Safe to make GitHub repository public

- [ ] Milestones A–H complete.
- [ ] No secrets/private paths.
- [ ] Public README and license correct.
- [ ] CI green.
- [ ] Owner approves public repository creation/push.

## Gate 2 — Safe to publish GitHub prerelease

- [ ] Milestone I complete.
- [ ] Clean tagged build.
- [ ] VSIX and checksum generated by CI.
- [ ] macOS smoke test passes.
- [ ] Owner approves public prerelease.

## Gate 3 — Safe to publish Marketplace stable

- [ ] Latest GitHub candidate passed the separate Windows gate.
- [ ] macOS smoke test passes on the same source.
- [ ] Milestones K and L complete.
- [ ] Publisher identity and publication method ready.
- [ ] Exact GitHub VSIX selected for Marketplace.
- [ ] Owner approves Marketplace publication.

---

# Recommended commands for the implementing agent

These commands are examples, not permission to perform external writes without approval.

```bash
# Local verification
npm ci
npm test
npm run lint
npm run format:check
npm run package:vsix
npm run verify:package

# Repository inspection
git status --short
git diff --check
git ls-files

# Proposed public repository creation after approval
gh repo create Adrian-Francisco-Lopez/grok-vscode-chat \
  --public \
  --source=. \
  --remote=origin \
  --push \
  --description "Use your Grok CLI subscription as a selectable model in VS Code Chat and Agent mode—no xAI API key required. Unofficial community extension."

# Install a release VSIX in a clean/temporary profile
code --user-data-dir <temporary-profile-dir> \
  --extensions-dir <temporary-extensions-dir> \
  --install-extension ./grok-vscode-chat-<version>.vsix
```

Do not place credentials directly in a command. Follow current official Marketplace identity documentation at publication time.

---

# Decision log

Fill this before creating permanent public identities.

- GitHub owner: `Adrian-Francisco-Lopez`
- GitHub repository: `grok-vscode-chat` (proposed)
- Marketplace publisher ID: `adrian-francisco-lopez` (proposed permanent; owner must create in portal)
- Marketplace publisher display name: `Adrian Francisco López` (proposed)
- Extension name/ID component: `grok-vscode-chat` (proposed)
- Public display name: `Grok Subscription in Copilot Chat VS Code` (approved)
- Public author/copyright identity: `Adrian Francisco López` (approved)
- License: `MIT`
- Maintainer-tested OS: `macOS; Windows unit-tested only (no owner desktop for 1.0.0)`
- Community-supported OS: `Linux`
- First public prerelease: `0.3.0`
- First stable Marketplace release: `1.0.0`
- Marketplace publishing method: `manual exact-VSIX upload for first release`
- Open VSX: `post-1.0 optional`

---

# Progress log

Add one entry per working session or milestone. Do not write secrets here.

| Date | Milestone | Result | Verification/commit/release link |
| --- | --- | --- | --- |
| 2026-08-01 | Planning | Detailed public-release plan created from working local `0.2.0` | `PUBLIC_RELEASE_IMPLEMENTATION_PLAN.md` |
| 2026-08-01 | Recovery baseline | Preserved the original private `0.2.0` VSIX | SHA-256 `01738da9069b7f97ae2f2d7dfecac77450198d58ce9fb8b944fbb039b01efb9e` |
| 2026-08-01 | Pre-release hardening | Added image input, catalog-aware reasoning/context, safe usage link, and a separate Agent internal-turn setting in local `0.2.1`; removed personal absolute paths from packaged documentation | 7/7 tests pass; packaged-content privacy scan passes; VSIX SHA-256 `8f33fc5c732c07f212a9d68732af06d513c75245a58202164144c9806515930e` |
| 2026-08-01 | Unlimited-turn correction | Removed the extension-imposed Ask and Agent turn caps by default in `0.2.2`; `0`/unset omits `--max-turns`, while positive settings remain explicit safety caps | 8/8 tests pass; packaged-content privacy scan passes; VSIX SHA-256 `16d437b43963c3d333547b3252645a2447de8b22486e15224090a94ad1eb36d1` |
| 2026-08-01 | Native reasoning selector | Added Copilot Chat's per-model Thinking Effort schema and forwarded its request-specific Low/Medium/High value to Grok in `0.2.3`; installed for owner testing | 8/8 tests pass, including native schema/default and request propagation; packaged-content privacy scan passes; VSIX SHA-256 `b68dd1d86111dbfe7c639f6e94373a142f8cd6fb8c97b9aca41bc169c2619471` |
| 2026-08-02 | Milestone A–G local | Identity locked (display name approved); LICENSE author; CLI discovery + ProcessExecution sign-in; public docs; CI/release workflows; original icon; package publisher adrian-francisco-lopez; 15/15 tests; package verify OK; old local VSIX cleaned (0.2.4 kept + external backup) | 0.2.4 VSIX SHA-256 `34c67d6f852a7d25687de006f760ae97f40d51a4ff252c520c17148b229d6e83` |
| 2026-08-02 | Milestones H–I | Public repo created; CI green on main; v0.3.0 prerelease published by release workflow; clean checksum verified | https://github.com/Adrian-Francisco-Lopez/grok-vscode-chat · release https://github.com/Adrian-Francisco-Lopez/grok-vscode-chat/releases/tag/v0.3.0 · CI VSIX SHA-256 `a422c26ed9e03dd8a3de2a23cd79416d314c3323b3ddaded0fdf01a1fd67da18` |
| 2026-08-02 | Milestone L 1.0.0 | Folded 0.3.1 Agent loop fixes into stable 1.0.0; Windows desktop gate waived (no PC); package+verify OK; Marketplace manual upload by owner | local VSIX SHA-256 `adb438849660d67d0028627a637f4d20c94e7a41ee60f2f3591a78da396b8edd` (prefer GitHub Release asset after tag CI) |
| 2026-08-02 | Local 0.3.1 continuation/UI audit | Added one automatic repair for progress-only Agent responses; suppressed text preambles on tool-call steps; documented that terminal expanders and image previews are VS Code-owned UI; excluded release checksums from the VSIX payload | 18/18 tests and typecheck pass; ten-file package verification passes; local VSIX SHA-256 `91cfd52ec99061386bddaba26c295366421bdc6d76e7b67d24a7300639eaf8b5` |
| 2026-08-02 | Headless tool isolation | Fixed Grok's terminal-only `ask_user_question` closed-channel failure; routed clarification to Copilot Chat's verified `vscode_askQuestions` tool or text; made CLI tool isolation unconditional and added a final empty-by-intersection allowlist that blocks configured MCP and future CLI tools | 11/11 tests pass; eight-file packaged-content privacy scan passes; VSIX SHA-256 `34c67d6f852a7d25687de006f760ae97f40d51a4ff252c520c17148b229d6e83` |
| 2026-08-03 | Local 1.0.1 Agent reliability | Reproduced a genuine stop on “Fixing both.” and two transient missing JSON-schema responses from the saved Copilot transcript/log; broadened progress-only repair and added two bounded internal structured-decision retries by default | 19/19 tests and typecheck pass; ten-file package verification passes; installed local VSIX SHA-256 `ad5a0b6f0370b2941e9e1ea1a47769d88666fa286365f94848da39a96fc008d8` |

---

# Authoritative references to re-check during implementation

- VS Code extension publishing: <https://code.visualstudio.com/api/working-with-extensions/publishing-extension>
- VS Code Marketplace installation and VSIX behavior: <https://code.visualstudio.com/docs/configure/extensions/extension-marketplace>
- VS Code Language Model Chat Provider API: <https://code.visualstudio.com/api/extension-guides/ai/language-model-chat-provider>
- VS Code Language Model Tool API: <https://code.visualstudio.com/api/extension-guides/ai/tools>
- Official Grok Build overview/install: <https://docs.x.ai/build/overview>
- Official Grok CLI reference: <https://docs.x.ai/build/cli/reference>
- Official Grok Build source: <https://github.com/xai-org/grok-build>
- Open VSX, if pursued later: <https://github.com/eclipse-openvsx/openvsx>

The implementing agent must prefer current official documentation over remembered commands, especially for Marketplace authentication, publisher creation, accepted manifest fields, VS Code engine compatibility, and Grok CLI flags.
