# Contributing

Thanks for helping improve this unofficial Grok CLI Chat extension.

## Ground rules

- Be respectful. Assume good intent.
- Do not attach `auth.json`, tokens, session transcripts, proprietary code, or unsanitized prompts to issues or PRs.
- Prefer small, focused pull requests.
- For large design changes, open an issue first.

## Architecture boundaries

- The extension is a **language-model backend** for VS Code Chat, not a second agent.
- VS Code owns tool approval, execution, and user prompts.
- The official Grok CLI owns authentication and subscription access.
- Never reimplement xAI OAuth or call private billing APIs.
- Never enable Grok CLI tools during Agent bridge calls.

## Setup

```bash
npm ci
npm test
npm run package:vsix
```

Requirements: Node.js LTS, npm, VS Code for manual smoke tests.

## Checks before a PR

- [ ] `npm ci`
- [ ] `npm test`
- [ ] `npm run package:vsix` (or `npm run verify:package` when available)
- [ ] Docs updated if user-facing behavior changed
- [ ] No secrets, absolute personal paths, or local VSIX files committed
- [ ] New behavior covered by deterministic tests (no real Grok network/auth in CI)

## Platform notes

- macOS and Windows are the maintainer targets.
- Linux is community-supported: path discovery and install reports are especially welcome.

## Commit style

Prefer conventional, descriptive messages, for example:

- `feat: harden Windows CLI discovery`
- `fix: keep sign-in args out of shell strings`
- `docs: clarify unofficial disclaimer`
- `test: cover missing auth UX`
