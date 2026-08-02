# Marketplace publication checklist (manual upload)

Use this for the first `1.0.0` release. Publisher ID is permanent: **`adrian-francisco-lopez`**.

Extension ID: **`adrian-francisco-lopez.grok-vscode-chat`**

## Before you open the portal

1. Confirm publisher **`adrian-francisco-lopez`** exists under your Microsoft account at [https://marketplace.visualstudio.com/manage](https://marketplace.visualstudio.com/manage).
2. Download the **exact** GitHub Release asset for `v1.0.0`:
   - `grok-vscode-chat-1.0.0.vsix`
   - `SHA256SUMS.txt`
3. Verify checksum: `shasum -a 256 -c SHA256SUMS.txt`
4. Do **not** rebuild a second VSIX for Marketplace if the GitHub asset already matches `1.0.0`.

## Portal steps

1. Sign in → open publisher **adrian-francisco-lopez**.
2. Click **New extension** → **Visual Studio Code**.
3. Choose **Upload extension** / browse and select `grok-vscode-chat-1.0.0.vsix`.
4. Wait for validation/signing. Fix any portal errors (publisher mismatch, icon, license) if reported.
5. Review the listing preview (README from the VSIX is the Marketplace page body).
6. Set visibility to **Public** if the portal asks.
7. Save / publish.
8. After processing, open the public page anonymously and install by ID in a clean VS Code profile:

```bash
code --install-extension adrian-francisco-lopez.grok-vscode-chat
```

## Fields the VSIX already supplies

These come from `package.json` / packaged files — you usually do **not** retype them:

| Field | Value |
| --- | --- |
| Name | `grok-vscode-chat` |
| Display name | Grok Subscription in Copilot Chat VS Code |
| Publisher | `adrian-francisco-lopez` |
| Version | `1.0.0` |
| License | MIT |
| Icon | `assets/icon.png` (256×256 PNG) |
| Categories | AI, Chat, Other |
| README | packaged `README.md` |
| Changelog | packaged `CHANGELOG.md` |

## Optional portal-only fields

If the dashboard shows free-text boxes beyond the VSIX:

- **Q&A / support**: GitHub Issues URL  
  `https://github.com/Adrian-Francisco-Lopez/grok-vscode-chat/issues`
- **Repository**:  
  `https://github.com/Adrian-Francisco-Lopez/grok-vscode-chat`
- **Short description** (if asked separately from package description): use the one-liner in [MARKETPLACE_LISTING.md](MARKETPLACE_LISTING.md).

## Screenshots

Optional. If the portal offers screenshot upload, use files under `assets/screenshots/` (PNG). Keep them free of personal paths, emails, tokens, and private chat content.

## After publication

1. Copy the public Marketplace URL.
2. Optionally open a small docs PR to add the Marketplace badge/link to README.
3. Do not delete or reuse version `1.0.0` if something is wrong — ship `1.0.1`.
