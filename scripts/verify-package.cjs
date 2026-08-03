#!/usr/bin/env node
/**
 * Verify a packaged VSIX (or dry-run list) does not contain secrets or forbidden paths.
 */
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const vsce = path.join(root, "node_modules", "@vscode", "vsce", "vsce");

function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const required = [
    "publisher",
    "name",
    "version",
    "engines",
    "main",
    "icon",
    "license",
    "repository",
  ];
  for (const key of required) {
    if (!pkg[key]) {
      throw new Error(`package.json missing ${key}`);
    }
  }
  if (pkg.publisher === "local-adrian") {
    throw new Error("publisher is still local-adrian");
  }
  if (!pkg.private) {
    throw new Error("keep private:true to prevent accidental npm publish");
  }

  const list = execFileSync(
    process.execPath,
    [vsce, "ls"],
    { cwd: root, encoding: "utf8" },
  );
  console.log("Package file list:\n" + list);

  const forbiddenPath =
    /(^|\/)(src|test|scripts|docs|\.github|node_modules|assets\/source)(\/|$)|auth\.json|\.env|\.map$|PUBLIC_RELEASE|SHA256SUMS[^/]*\.txt$/i;
  for (const line of list.split("\n").map((l) => l.trim()).filter(Boolean)) {
    // vsce ls prints relative packaged paths only
    if (forbiddenPath.test(line)) {
      throw new Error(`Forbidden package path: ${line}`);
    }
  }

  const requiredFiles = [
    "package.json",
    "README.md",
    "LICENSE",
    "assets/icon.png",
    "out/extension.js",
    "out/cli.js",
    "out/provider.js",
  ];
  for (const rel of requiredFiles) {
    if (!list.split("\n").some((line) => line.trim() === rel || line.includes(rel))) {
      throw new Error(`Missing required packaged file: ${rel}`);
    }
  }

  const secretSnippets = [
    /sk-[a-zA-Z0-9]{10,}/,
    /Bearer\s+[A-Za-z0-9._\-]{20,}/,
    /-----BEGIN (RSA |OPENSSH )?PRIVATE KEY-----/,
  ];
  const filesToScan = ["README.md", "package.json", "LICENSE", "CHANGELOG.md"];
  for (const rel of filesToScan) {
    const text = fs.readFileSync(path.join(root, rel), "utf8");
    for (const re of secretSnippets) {
      if (re.test(text)) {
        throw new Error(`Secret-like pattern in ${rel}`);
      }
    }
    if (text.includes("/Users/") && rel !== "CHANGELOG.md") {
      // README and public docs must not contain personal absolute paths
      if (rel === "README.md" || rel === "package.json") {
        throw new Error(`Personal absolute path in ${rel}`);
      }
    }
  }

  console.log("verify-package: OK");
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
