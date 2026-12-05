import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
const pio = existsSync(".venv/bin/pio") ? ".venv/bin/pio" : "pio";
const version =
  process.platform === "darwin" && process.arch === "arm64"
    ? "1.21100.241030"
    : "1.21100.230717";
const options = {
  stdio: "inherit",
  env: { ...process.env, PLATFORMIO_CORE_DIR: resolve(".local/platformio") },
};
// PlatformIO publishes different exact package revisions for macOS ARM and Linux.
execFileSync(
  pio,
  [
    "pkg",
    "install",
    "--global",
    "--tool",
    `platformio/tool-cppcheck@${version}`,
  ],
  options,
);
execFileSync(pio, ["check", "-d", "firmware", "--fail-on-defect", "high"], {
  stdio: "inherit",
  env: { ...process.env, PLATFORMIO_CORE_DIR: resolve(".local/platformio") },
});
