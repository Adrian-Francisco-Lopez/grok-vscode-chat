# Support

## How to get help

1. Read [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md).
2. Search [GitHub Issues](https://github.com/Adrian-Francisco-Lopez/grok-vscode-chat/issues).
3. Open a new issue with the bug report template.

## What to include

- Extension version
- VS Code version
- Copilot Chat version (if applicable)
- Grok CLI version (`grok --version`)
- OS and architecture
- Ask vs Agent mode
- Sanitized **Grok Chat** output channel lines only

## Do not include

- `auth.json` or any tokens
- Full Grok session transcripts
- Proprietary source or private prompts
- Screenshots that show personal paths, emails, or secrets

## Scope

| In scope | Out of scope |
| --- | --- |
| Extension install, model picker, CLI discovery, auth UX, Ask/Agent bridge bugs | Official Grok CLI bugs (report upstream to xAI) |
| Documentation gaps | xAI subscription billing disputes |
| Community Linux fixes | Commercial support SLAs |
| Reproducible regressions with tests | VS Code for the Web |

## Linux

Linux is **community-supported**. Please label reports with `platform:linux` and prefer pull requests with path/process fixes plus tests.

## Windows owner gate

Stable Marketplace promotion requires the checklist in [docs/WINDOWS_TEST_CHECKLIST.md](docs/WINDOWS_TEST_CHECKLIST.md) on the exact GitHub Release VSIX.
