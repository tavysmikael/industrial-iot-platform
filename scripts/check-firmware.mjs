import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
execFileSync(
  ".venv/bin/pio",
  ["check", "-d", "firmware", "--fail-on-defect", "high"],
  {
    stdio: "inherit",
    env: { ...process.env, PLATFORMIO_CORE_DIR: resolve(".local/platformio") },
  },
);
