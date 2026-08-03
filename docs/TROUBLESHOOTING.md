# Troubleshooting

## Model does not appear in the picker

1. Confirm VS Code ≥ 1.104 and Chat is available.
2. Run **Grok Chat: Show Status**.
3. Reload the window after install.
4. Confirm the extension is enabled (`adrian-francisco-lopez.grok-vscode-chat` after publication, or `local-adrian.grok-vscode-chat` for old local builds).

## Grok CLI not found

1. Install the official CLI and ensure `grok --version` works in a new terminal.
2. Set `grokChat.cliPath` to the full executable path if auto-discovery fails.
3. On Windows, prefer `grok.exe` under `%USERPROFILE%\.grok\bin\`.

## Not signed in / unauthorized

1. Run **Grok Chat: Sign In (CLI)** or `grok login --device-auth`.
2. Complete the device/browser flow owned by the official CLI.
3. Do not copy `auth.json` from another machine.

## Agent mode fails or is slow

- Schema-constrained decisions can take longer than streamed Ask replies.
- Confirm VS Code shows tool approvals — that is expected and correct.
- If you hit a configured turn cap, set `grokChat.agentDecisionMaxTurns` to `0` (unlimited) or a higher value.
- Each tool batch is one step in the same request. VS Code executes it and automatically asks the model for the next step; version 1.0.1 also repairs terse present-progress responses such as “Fixing both.” that would otherwise end the loop.
- A **Recovered from a request error** card means Copilot retried a failed provider decision. Version 1.0.1 first retries transient missing/malformed Grok JSON internally (`grokChat.agentStructuredRetries`, default `2`), so this should now appear only after those retries are exhausted or for a non-structural error.
- The extension does not insert permanent `Thinking...` chat messages. While a structured decision is pending, use VS Code’s existing request spinner and **Grok Chat: Show Logs** for diagnostics.

## Tool card jumps, does not expand, or shows an oversized image

- Tool cards, terminal expanders, image previews, avatars, and **Save** buttons are rendered by VS Code / Copilot Chat, not by this language-model provider.
- A terminal or image-aware tool result can legitimately contain an image part; Copilot may render that image at preview size with a **Save** action. It is not the Grok model avatar.
- Reload the VS Code window and retry in a fresh chat if a long conversation’s tool-card anchor jumps to the wrong location or no longer expands.
- If reproducible with a first-party Copilot model in the same VS Code build, report it to VS Code/Copilot. Include the VS Code and Copilot versions plus a sanitized screenshot, but no private terminal output.

## Ask mode streams nothing

1. Open **Grok Chat: Show Logs**.
2. Check network/proxy issues affecting the CLI (not this extension).
3. Confirm cancellation was not requested mid-request.

## Windows path with spaces

Sign-in uses ProcessExecution with separate args. If you use a custom `grokChat.cliPath`, set the full path without shell metacharacters tricks.

## Safe diagnostics

Share only:

- Extension, VS Code, CLI, OS versions
- High-level log lines from **Grok Chat** output

Never share:

- `auth.json`, tokens, full prompts, proprietary code, session dumps
