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
