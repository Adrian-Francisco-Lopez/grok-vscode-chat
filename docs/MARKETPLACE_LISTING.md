# Marketplace listing copy (paste-ready)

Use these strings in the Visual Studio Marketplace publisher dashboard if a field is empty or editable. The packaged README is the main long description for most uploads.

---

## Display name

```text
Grok Subscription in Copilot Chat VS Code
```

## One-line description (≤ short blurb)

```text
Use your Grok CLI subscription as a selectable model in VS Code Chat and Agent mode—no xAI API key required.
```

## Categories / tags (if free-form)

```text
AI, Chat, Grok, xAI, Copilot, language model, agent, CLI, subscription
```

## Unofficial disclaimer (always keep visible)

```text
Unofficial community project. This extension is not affiliated with, endorsed by, or sponsored by xAI, GitHub, or Microsoft. Grok and xAI are trademarks of their respective owners. GitHub Copilot and Visual Studio Code are trademarks of their respective owners. Requires the separately installed official Grok CLI and uses credentials managed by that CLI.
```

## Long description (Markdown — only if the portal asks for a separate overview)

```markdown
# Grok Subscription in Copilot Chat VS Code

Use your **Grok CLI subscription** (SuperGrok / X Premium+) as a selectable model in **VS Code Chat** and **Agent mode**—**no xAI API key required**.

> **Unofficial community project.** Not affiliated with, endorsed by, or sponsored by xAI, GitHub, or Microsoft.

## What you get

- Grok models under **Grok (subscription)** in the Chat model dropdown
- **Ask** mode with streamed answers from the official CLI
- **Agent** mode where Grok selects tools and **VS Code** owns approval and execution
- Sign-in via official `grok login --device-auth` (no reimplemented OAuth)
- Image attachments forwarded through private short-lived prompt files
- Native Thinking Effort control when the model catalog supports it

## Requirements

1. VS Code 1.104+
2. Official Grok CLI installed and signed in
3. SuperGrok / X Premium+ (CLI subscription path)
4. VS Code Chat / Copilot Chat available

Install the CLI from the official docs: https://docs.x.ai/build/overview

```bash
grok --version
grok login --device-auth
```

## Install

Search the Marketplace for **Grok Subscription in Copilot Chat VS Code**, or:

```text
adrian-francisco-lopez.grok-vscode-chat
```

## Privacy

- No extension telemetry
- No extension-owned API keys
- Does not upload your `auth.json`
- Source: https://github.com/Adrian-Francisco-Lopez/grok-vscode-chat

## Support

Issues: https://github.com/Adrian-Francisco-Lopez/grok-vscode-chat/issues  
Never attach `auth.json`, tokens, or unsanitized prompts.

## Platforms

| Platform | Status |
| --- | --- |
| macOS | Maintainer-tested |
| Windows | Unit-tested discovery/login args; community verification welcome |
| Linux | Community-supported |
| VS Code for the Web | Unsupported |
```

## Q&A sample answers (optional)

**Does this need an xAI API key?**  
No. It uses the official Grok CLI subscription login.

**Is this official?**  
No. Independent MIT-licensed community extension.

**Where is auth stored?**  
In the official Grok CLI data directory (for example under `~/.grok/`), not in this extension.

**Agent mode changes my files?**  
Only through normal VS Code tool approvals. The Grok CLI’s own tools stay disabled.
