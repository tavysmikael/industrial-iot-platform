import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  openSync,
  closeSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
const root = process.cwd();
mkdirSync(".local", { recursive: true });
mkdirSync("test-results", { recursive: true });
const directory = mkdtempSync(resolve(".local/rehearsal-"));
execFileSync("git", ["checkout-index", "--all", `--prefix=${directory}/`]);
const project = `iiot-rehearsal-${Date.now()}`;
const env = { ...process.env, COMPOSE_PROJECT_NAME: project };
const log = openSync(resolve(".local/rehearsal.log"), "a", 0o600);
const run = (command, args, cwd = directory, processEnv = env) =>
  execFileSync(command, args, {
    cwd,
    env: processEnv,
    stdio: ["ignore", log, log],
  });
const result = {
  kind: "clean tracked-source snapshot, not a remote clone",
  started_at: new Date().toISOString(),
};
try {
  run("docker", ["compose", "stop"], root, process.env);
  const start = Date.now();
  run(process.execPath, ["scripts/bootstrap.mjs"]);
  run("docker", [
    "compose",
    "up",
    "-d",
    "--build",
    "--wait",
    "--wait-timeout",
    "240",
  ]);
  assert.equal((await fetch("http://127.0.0.1:1880/healthz")).status, 200);
  // This test waits for an actual point and proves both alarm lifecycles.
  run(process.execPath, ["tests/e2e.mjs"]);
  result.start_to_e2e_pass_ms = Date.now() - start;
  assert.ok(
    result.start_to_e2e_pass_ms < 600000,
    "Under 10 minutes with cached image downloads",
  );
  result.isolation =
    "fresh env and fresh named volumes; prior deployment stopped, data preserved";
  result.finished_at = new Date().toISOString();
  writeFileSync(
    resolve(root, "test-results/clean-start.json"),
    JSON.stringify(result, null, 2) + "\n",
  );
  console.log(JSON.stringify(result, null, 2));
} finally {
  // Keep the rehearsal volumes for investigation. Do not delete persisted data.
  run("docker", ["compose", "down"]);
  run(
    "docker",
    ["compose", "up", "-d", "--wait", "--wait-timeout", "180"],
    root,
    process.env,
  );
  closeSync(log);
}
