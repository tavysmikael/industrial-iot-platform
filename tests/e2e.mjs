import assert from "node:assert/strict";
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
const began = new Date().toISOString();
const prefix = "factory/v1/demo/line1/e2e-01";
const client = mqtt.connect("mqtt://127.0.0.1:1883", {
  username: "test",
  password: env.MQTT_TEST_PASSWORD,
  clientId: "iiot-e2e",
  keepalive: 5,
  reconnectPeriod: 0,
  will: { topic: `${prefix}/status`, payload: "offline", qos: 1, retain: true },
});
await new Promise((resolve, reject) => {
  client.once("connect", resolve);
  client.once("error", reject);
});
const publish = (topic, payload, retain = false) =>
  client.publishAsync(
    topic,
    typeof payload === "string" ? payload : JSON.stringify(payload),
    { qos: 1, retain },
  );
let seq = Math.floor(Date.now() / 1000);
let lastTelemetryAt = 0;
async function telemetry(temperature = 45, vibration = 0.1) {
  await publish(`${prefix}/telemetry`, {
    schema_version: 1,
    device_id: "e2e-01",
    ts: new Date().toISOString(),
    seq: ++seq,
    temperature_c: temperature,
    vibration_rms_g: vibration,
    uptime_s: seq,
  });
  lastTelemetryAt = Date.now();
}
async function query(flux) {
  const response = await fetch(
    "http://127.0.0.1:8086/api/v2/query?org=industrial",
    {
      method: "POST",
      headers: {
        Authorization: `Token ${env.INFLUX_ADMIN_TOKEN}`,
        "Content-Type": "application/vnd.flux",
        Accept: "application/csv",
      },
      body: flux,
      signal: AbortSignal.timeout(5000),
    },
  );
  assert.equal(response.status, 200, "Influx query must succeed");
  return response.text();
}
const eventsQuery = `from(bucket: "raw") |> range(start: time(v: "${began}")) |> filter(fn: (r) => r._measurement == "events" and r.device_id == "e2e-01" and r._field == "type")`;
async function until(check, label, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await check()) return Date.now() - start;
    await sleep(250);
  }
  throw new Error(`Timed out: ${label}`);
}
const evidence = { started_at: began, checks: {} };
try {
  await publish(`${prefix}/status`, "online", true);
  await telemetry();
  await until(
    async () =>
      (
        await query(
          `from(bucket: "raw") |> range(start: time(v: "${began}")) |> filter(fn: (r) => r._measurement == "telemetry" and r.device_id == "e2e-01" and r._field == "temperature_c")`,
        )
      ).includes(",45,"),
    "raw telemetry",
  );
  evidence.checks.mqtt_to_influx = "passed";
  for (let i = 0; i < 3; i++) {
    await telemetry(92, 1.3);
    await sleep(2000);
  }
  await until(
    async () => (await query(eventsQuery)).split("alarm_open").length >= 3,
    "both alarm openings",
  );
  evidence.checks.temperature_and_vibration_open = "passed";
  for (let i = 0; i < 3; i++) {
    await telemetry();
    await sleep(2000);
  }
  await until(
    async () => (await query(eventsQuery)).split("alarm_close").length >= 3,
    "both alarm closures",
  );
  evidence.checks.temperature_and_vibration_close = "passed";
  await until(
    async () =>
      (
        await query(
          `from(bucket: "raw") |> range(start: time(v: "${began}")) |> filter(fn: (r) => r._measurement == "events" and r.device_id == "e2e-01" and r._field == "reason" and r._value == "watchdog")`,
        )
      ).includes("watchdog"),
    "10-second watchdog",
    15000,
  );
  evidence.checks.watchdog_latency_ms = Date.now() - lastTelemetryAt;
  assert.ok(
    evidence.checks.watchdog_latency_ms <= 15000,
    "Watchdog visible in Influx within 15 seconds of last PUBACK",
  );
  await telemetry();
  await until(
    async () => (await query(eventsQuery)).includes("communication_close"),
    "communication recovery",
  );
  evidence.checks.communication_recovery = "passed";
  const quarantined = new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("quarantine timeout")),
      5000,
    );
    client.once("message", (_topic, raw) => {
      clearTimeout(timer);
      resolve(JSON.parse(raw));
    });
  });
  await client.subscribeAsync("factory/quarantine", { qos: 1 });
  await publish(`${prefix}/telemetry`, '{"temperature_c":"invalid"}');
  assert.equal((await quarantined).reason, "schema");
  evidence.checks.quarantine = "passed";
  // Abrupt TCP close with no MQTT DISCONNECT proves broker-generated LWT.
  // Allow host/container wall clocks to differ slightly; prior LWT is >10s old.
  const beforeLwt = new Date(Date.now() - 1000).toISOString();
  client.stream.destroy();
  const lwtLatency = await until(
    async () =>
      (
        await query(
          `from(bucket: "raw") |> range(start: time(v: "${beforeLwt}")) |> filter(fn: (r) => r._measurement == "events" and r.device_id == "e2e-01" and r._field == "reason" and r._value == "lwt")`,
        )
      ).includes("lwt"),
    "broker LWT",
    15000,
  );
  evidence.checks.lwt_latency_ms = lwtLatency;
  const health = await fetch("http://127.0.0.1:1880/healthz");
  assert.equal(health.status, 200);
  evidence.checks.node_red_health = "passed after invalid message";
  evidence.finished_at = new Date().toISOString();
  mkdirSync("test-results", { recursive: true });
  writeFileSync(
    "test-results/e2e.json",
    JSON.stringify(evidence, null, 2) + "\n",
  );
  console.log(JSON.stringify(evidence, null, 2));
} finally {
  client.end(true);
}
