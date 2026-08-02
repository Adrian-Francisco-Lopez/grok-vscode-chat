# Windows owner test checklist

Test the **exact** GitHub Release VSIX (downloaded), not a local rebuild.

## Environment

- [ ] Windows version: ________
- [ ] VS Code version: ________
- [ ] Copilot Chat version: ________
- [ ] Grok CLI version: ________
- [ ] Extension version (from VSIX): ________

## Steps

- [ ] Install official Grok CLI (official PowerShell instructions)
- [ ] `grok --version` works in a new terminal
- [ ] Install the downloaded VSIX
- [ ] Automatic CLI discovery from PATH (or `~\.grok\bin\grok.exe`)
- [ ] **Grok Chat: Show Status**
- [ ] Missing-auth flow or temporary sign-out if convenient
- [ ] **Grok Chat: Sign In (CLI)** device auth completes
- [ ] Model appears in Ask mode
- [ ] Streamed Ask response works
- [ ] Model appears in Agent mode
- [ ] Read-only Agent tool call + normal VS Code approval
- [ ] Benign edit tool call; review proposed change
- [ ] Cancellation works
- [ ] **Grok Chat: Show Logs** — no prompts, tool args, or tokens
- [ ] CLI path containing spaces (if practical)

## Result

- [ ] PASS — approve for stable promotion
- [ ] FAIL — note errors (sanitized) and version; agent will ship `0.3.x+1`

## Known limitations observed

_Write any non-blocking notes here._
