# Releasing

## Principles

- Build once from a clean tag; promote the **same** VSIX to GitHub Release and Marketplace.
- Never rewrite a published tag, release asset, or Marketplace version.
- Never put secrets in commands, logs, or commits.
- Use `npm ci` and the committed lockfile.

## Local verification

```bash
npm ci
npm test
npm run package:vsix
npm run verify:package
```

## Public prerelease (`0.3.x`)

1. Update `package.json` version and `CHANGELOG.md`.
2. Commit: `release: prepare v0.3.x`.
3. Tag annotated: `git tag -a v0.3.x -m "v0.3.x"`.
4. Push tag after owner approval.
5. Release workflow builds VSIX, checksum, GitHub Release (prerelease).
6. Download anonymously, verify SHA-256, install in a clean profile, smoke-test macOS.

## Windows gate

Owner runs [WINDOWS_TEST_CHECKLIST.md](WINDOWS_TEST_CHECKLIST.md) on the **downloaded** Release VSIX.

## Stable Marketplace (`1.0.0`)

1. Confirm Windows gate passed on the candidate source.
2. Bump to `1.0.0`, changelog, tag, GitHub Release.
3. Publish the **exact** GitHub VSIX via Marketplace portal (manual first release) or approved Entra automation later.
4. Verify Marketplace listing and clean-profile install by extension ID.

## Patch releases

1. Fix + regression test.
2. Patch version + changelog.
3. New tag and assets — never replace old ones.

## Rollback

Marketplace version numbers cannot be reused. Ship a fixed patch. Unpublish only for severe security issues and document the reason.
