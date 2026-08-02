# Architecture

## Trust boundaries

```text
┌──────────────────────────────┐
│ VS Code Chat / Agent UI      │  owns tool approvals & execution
└──────────────┬───────────────┘
               │ LanguageModelChatProvider API
┌──────────────▼───────────────┐
│ This extension (UI host)     │  spawns local process only
│  provider.ts / cli.ts        │
└──────────────┬───────────────┘
               │ spawn(cli, args, { shell: false })
┌──────────────▼───────────────┐
│ Official Grok CLI            │  owns OAuth, subscription, sessions
│  auth under ~/.grok/         │
└──────────────────────────────┘
```

## Provider discovery

1. VS Code activates the extension (`onStartupFinished`).
2. `registerLanguageModelChatProvider("grok-cli", …)` registers the vendor.
3. `provideLanguageModelChatInformation` reads the CLI model cache (or fallback) and advertises models with `isUserSelectable: true`, `toolCalling`, and `imageInput`.
4. If not logged in and the request is not silent, offer Sign In / Show Status / Cancel without blocking the model list.

## Ask path

1. Flatten messages to a headless prompt (`messagesToPrompt`).
2. Collect image parts; if any, write a mode-`0600` temporary JSON prompt file.
3. Spawn `grok` with streaming JSON output and language-model isolation flags.
4. Stream text parts to VS Code; strip ANSI from errors; clean up prompt files always.

## Agent bridge path

1. Build a schema-constrained tool-selection prompt (`toolAwarePrompt`).
2. Force CLI tools off (deny-list + empty-by-intersection allowlist).
3. Call `runStructuredCompletion` with a JSON schema limited to advertised VS Code tool names.
4. Validate kind/text/toolCalls; emit `LanguageModelToolCallPart` with new call IDs.
5. VS Code executes tools and returns results on later turns — this extension never calls `invokeTool`.

## Auth path

1. Presence check on the CLI auth file only.
2. Sign-in uses `vscode.ProcessExecution(executable, ["login", "--device-auth"])` when possible.
3. Usage opens the official web page; no token parsing.

## Process isolation

- `shell: false` on all spawns
- Neutral cwd: user home (not remote workspace `fsPath`)
- Cancellation sends `SIGTERM` to the child
- Logs omit prompts, tool arguments, and token-shaped values

## Remote and web

- VS Code for the Web: unsupported
- Remote SSH/Codespaces: unsupported until designed; local CLI cannot see remote FS as the tool owner
