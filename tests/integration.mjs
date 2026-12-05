import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import mqtt from "mqtt";
const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split("\n")
    .filter((x) => /^[A-Z_]+=/.test(x))
    .map((x) => {
      const i = x.indexOf("=");
      return [x.slice(0, i), x.slice(i + 1)];
    }),
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const evidence = { started_at: new Date().toISOString(), checks: {} };
const adminHeaders = { Authorization: `Token ${env.INFLUX_ADMIN_TOKEN}` };
const grafanaHeaders = {
  Authorization: `Basic ${Buffer.from(`admin:${env.GRAFANA_ADMIN_PASSWORD}`).toString("base64")}`,
};
async function influx(path) {
  const r = await fetch(`http://127.0.0.1:8086${path}`, {
    headers: adminHeaders,
  });
  assert.equal(r.status, 200);
  return r.json();
}
async function grafana(path) {
  const r = await fetch(`http://127.0.0.1:3000${path}`, {
    headers: grafanaHeaders,
  });
  assert.equal(r.status, 200, path);
  return r.json();
}
function tokenFor(service) {
  return execFileSync(
    "docker",
    ["compose", "exec", "-T", service, "cat", "/tokens/token"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  ).trim();
}
async function query(token, flux) {
  const response = await fetch(
    "http://127.0.0.1:8086/api/v2/query?org=industrial",
    {
      method: "POST",
      headers: {
        Authorization: `Token ${token}`,
        "Content-Type": "application/vnd.flux",
      },
      body: flux,
    },
  );
  return { status: response.status, text: await response.text() };
}
const buckets = (await influx("/api/v2/buckets?org=industrial")).buckets;
assert.equal(
  buckets.find((b) => b.name === "raw").retentionRules[0].everySeconds,
  30 * 86400,
);
assert.equal(
  buckets.find((b) => b.name === "aggregate").retentionRules[0].everySeconds,
  365 * 86400,
);
evidence.checks.retention_configuration = "30d raw / 365d aggregate";
const read = tokenFor("grafana");
const write = tokenFor("node-red");
assert.notEqual(read, write);
const writeRead = await query(
  write,
  'from(bucket: "raw") |> range(start: -1m) |> limit(n: 1)',
);
assert.ok(
  [403, 404].includes(writeRead.status),
  "Node-RED token must not read raw data (Influx may hide existence with 404)",
);
const deniedWrite = await fetch(
  "http://127.0.0.1:8086/api/v2/write?org=industrial&bucket=raw",
  {
    method: "POST",
    headers: { Authorization: `Token ${read}` },
    body: "permission_probe value=1",
  },
);
assert.equal(deniedWrite.status, 403, "Grafana token must not write");
evidence.checks.scoped_tokens =
  "write token cannot read; read token cannot write";
const dashboards = await grafana("/api/search?type=dash-db");
for (const uid of ["plant", "machine", "alarms", "communication"])
  assert.ok(dashboards.some((d) => d.uid === `iiot-${uid}`));
assert.equal(
  (await grafana("/api/datasources/uid/influx/health")).status,
  "OK",
);
assert.equal((await grafana("/api/v1/provisioning/alert-rules")).length, 3);
evidence.checks.grafana_provisioning =
  "four dashboards, healthy Flux datasource, three state-based alert rules";
const anonymous = mqtt.connect("mqtt://127.0.0.1:1883", {
  reconnectPeriod: 0,
  connectTimeout: 3000,
});
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => {
    anonymous.end(true);
    reject(new Error("anonymous auth timeout"));
  }, 5000);
  anonymous.once("connect", () => {
    clearTimeout(timer);
    anonymous.end(true);
    reject(new Error("anonymous access allowed"));
  });
  anonymous.once("error", () => {
    clearTimeout(timer);
    anonymous.end(true);
    resolve();
  });
});
evidence.checks.anonymous_mqtt = "rejected";
// MQTT 5 reports ACL failures in PUBACK. A denied publish must not be accepted.
const restricted = mqtt.connect("mqtt://127.0.0.1:1883", {
  username: "firmware",
  password: env.MQTT_FIRMWARE_PASSWORD,
  protocolVersion: 5,
  reconnectPeriod: 0,
});
await new Promise((resolve, reject) => {
  restricted.once("connect", resolve);
  restricted.once("error", reject);
});
try {
  let denied = false;
  try {
    await restricted.publishAsync(
      "factory/v1/demo/line1/machine-01/telemetry",
      "{}",
      { qos: 1 },
    );
  } catch {
    denied = true;
  }
  assert.equal(
    denied,
    true,
    "Firmware must not impersonate a simulator machine",
  );
  evidence.checks.mqtt_acl = "cross-device publish rejected";
} finally {
  restricted.end(true);
}

const tasks = (await influx("/api/v2/tasks?org=industrial")).tasks;
const task = tasks.find((t) => t.name === "telemetry-1m");
assert.ok(task);
const flux = readFileSync("influxdb/downsample.flux", "utf8");
// Explicit operator test applies the currently versioned task, then executes it.
const updated = await fetch(`http://127.0.0.1:8086/api/v2/tasks/${task.id}`, {
  method: "PATCH",
  headers: { ...adminHeaders, "Content-Type": "application/json" },
  body: JSON.stringify({ flux }),
});
assert.equal(updated.status, 200);
const taskRun = await fetch(
  `http://127.0.0.1:8086/api/v2/tasks/${task.id}/runs`,
  {
    method: "POST",
    headers: { ...adminHeaders, "Content-Type": "application/json" },
    body: "{}",
  },
);
assert.equal(taskRun.status, 201);
const run = await taskRun.json();
let runStatus;
for (let i = 0; i < 40; i++) {
  runStatus = await influx(`/api/v2/tasks/${task.id}/runs/${run.id}`);
  if (["success", "failed"].includes(runStatus.status)) break;
  await sleep(500);
}
assert.equal(runStatus.status, "success", "Flux task execution");
evidence.checks.flux_task = "manual execution succeeded";
const aggregated = await query(
  read,
  'from(bucket: "aggregate") |> range(start: -10m) |> filter(fn: (r) => r._measurement == "telemetry") |> limit(n: 1)',
);
assert.equal(aggregated.status, 200);
for (const stat of ["min", "mean", "max"])
  assert.ok(
    aggregated.text.includes(stat),
    `${stat} aggregate exists; run after at least one complete minute of telemetry`,
  );
evidence.checks.aggregates = "min/mean/max persisted";

if (process.argv.includes("--restart")) {
  const cutoff = new Date().toISOString();
  const historyStart = new Date(Date.parse(cutoff) - 3600000).toISOString();
  const historical = `from(bucket: "raw") |> range(start: time(v: "${historyStart}"), stop: time(v: "${cutoff}")) |> filter(fn: (r) => r._measurement == "telemetry" and r._field == "temperature_c") |> group() |> count()`;
  const before = await query(read, historical);
  assert.ok(
    before.text.includes("machine") || /,\d+\s*$/.test(before.text.trim()),
  );
  execFileSync(
    "docker",
    ["compose", "restart", "influxdb", "node-red", "mosquitto"],
    { stdio: "pipe" },
  );
  let after;
  for (let i = 0; i < 60; i++) {
    try {
      after = await query(read, historical);
      if (after.status === 200) break;
    } catch {
      /* startup */
    }
    await sleep(1000);
  }
  assert.equal(after.status, 200);
  assert.equal(
    after.text,
    before.text,
    "history before the fixed cutoff must persist exactly",
  );
  evidence.checks.restart_persistence =
    "historical count unchanged across broker/gateway/database restart";
}
evidence.finished_at = new Date().toISOString();
mkdirSync("test-results", { recursive: true });
writeFileSync(
  "test-results/integration.json",
  JSON.stringify(evidence, null, 2) + "\n",
);
console.log(JSON.stringify(evidence, null, 2));
