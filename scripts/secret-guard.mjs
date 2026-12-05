// Exact local-secret guard complements (does not replace) Gitleaks history scan.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
const tracked = execFileSync("git", ["ls-files", "-z"])
  .toString()
  .split("\0")
  .filter(Boolean);
const unsafe = tracked.filter(
  (p) =>
    (/(^|\/)\.env($|\.)/.test(p) && p !== ".env.example") ||
    /config\.local\.h$/.test(p),
);
if (unsafe.length) {
  console.error("Private credential file is tracked.");
  process.exit(1);
}
const values = existsSync(".env")
  ? readFileSync(".env", "utf8")
      .split("\n")
      .filter((l) => /PASSWORD=|TOKEN=|SECRET=/.test(l))
      .map((l) => l.slice(l.indexOf("=") + 1))
      .filter((v) => v.length >= 16)
  : [];
for (const path of tracked) {
  if (/\.(png|jpg|gif|woff2?)$/.test(path)) continue;
  const text = readFileSync(path, "utf8");
  if (values.some((value) => text.includes(value))) {
    console.error(`Local credential detected in tracked file: ${path}`);
    process.exit(1);
  }
}
console.log(
  "Tracked files do not contain generated local credentials. Run Gitleaks for generic/history scanning.",
);
