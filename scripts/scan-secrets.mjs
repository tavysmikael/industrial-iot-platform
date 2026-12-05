import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, copyFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
// Scan only Git's proposed source snapshot, never .env, tool caches or runtime
// volumes. Gitleaks reports are redacted; no history is invented for this scan.
mkdirSync(".local", { recursive: true });
const folder = mkdtempSync(resolve(".local/secret-snapshot-"));
const paths = execFileSync("git", ["ls-files", "-z"])
  .toString()
  .split("\0")
  .filter(Boolean);
for (const file of paths) {
  const target = join(folder, file);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(file, target);
}
execFileSync(
  "docker",
  [
    "run",
    "--rm",
    "-v",
    `${folder}:/scan:ro`,
    "ghcr.io/gitleaks/gitleaks:v8.24.3@sha256:e1b35e12a8c6fa8901f060459cfb6b2fc4c484d3afbe3b029733a3bbfab07055",
    "dir",
    "/scan",
    "--redact",
    "--no-banner",
  ],
  { stdio: "inherit" },
);
