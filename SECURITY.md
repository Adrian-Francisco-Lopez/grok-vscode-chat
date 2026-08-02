# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| `1.0.x` (Marketplace stable, when published) | Yes |
| `0.3.x` public prereleases | Best-effort until `1.0.0` |
| Local `0.2.x` pre-publication builds | Security fixes only if still widely used |
| Older local VSIX builds | No |

## Reporting a vulnerability

Please **do not** open a public issue for credential leaks, remote code execution, or auth bypass.

1. Prefer GitHub **private vulnerability reporting** on this repository when enabled.
2. Otherwise email the maintainer through the GitHub profile contact options for [Adrian-Francisco-Lopez](https://github.com/Adrian-Francisco-Lopez).
3. Include extension version, VS Code version, OS, and a minimal reproduction.
4. **Never** attach `auth.json`, bearer/refresh tokens, Grok session files, or full proprietary prompts.

We aim to acknowledge reports within 7 days and ship a patch release rather than rewriting published artifacts.

## Threat boundaries

In scope for this extension:

- Accidental logging of secrets or prompt contents
- Shell injection via CLI path or arguments
- Enabling Grok CLI tools behind VS Code’s back
- Packaging secrets into the VSIX or repository

Out of scope / owned by other products:

- Security of the official Grok CLI binary and xAI services
- VS Code / Copilot Chat tool sandboxing and approval UI
- User-installed malicious tools or MCP servers in VS Code
- Compromised local machines or stolen OS user credentials

## Hard rules for contributors and agents

- Do not read, print, commit, or upload `~/.grok/auth.json` contents beyond a presence/validity check.
- Spawn the CLI with argument arrays and `shell: false`.
- Treat `grokChat.cliPath` as an explicit user-authorized executable override.
- Never request Marketplace, Azure, or GitHub tokens in chat logs.
