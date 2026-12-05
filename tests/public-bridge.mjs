import mqtt from "mqtt";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split("\n")
    .filter((x) => /^[A-Z_]+=/.test(x))
    .map((x) => {
      const i = x.indexOf("=");
      return [x.slice(0, i), x.slice(i + 1)];
    }),
);
// Only fabricated values and the random public namespace leave this host.
const client = mqtt.connect("mqtt://test.mosquitto.org:1883", {
  reconnectPeriod: 0,
  connectTimeout: 10000,
});
await new Promise((resolve, reject) => {
  client.once("connect", resolve);
  client.once("error", reject);
});
const seq = Math.floor(Date.now() / 1000);
const topic = `${env.PUBLIC_TOPIC_PREFIX}/factory/v1/demo/line1/esp32-01`;
const began = new Date(Date.now() - 1000).toISOString();
try {
  await client.publishAsync(`${topic}/status`, "online", {
    qos: 1,
    retain: true,
  });
  const point = {
    schema_version: 1,
    device_id: "esp32-01",
    ts: new Date().toISOString(),
    seq,
    temperature_c: 56,
    vibration_rms_g: 0.12,
    uptime_s: seq,
  };
  await client.publishAsync(`${topic}/telemetry`, JSON.stringify(point), {
    qos: 1,
    retain: false,
  });
  let found = false;
  const start = Date.now();
  while (Date.now() - start < 20000) {
    const r = await fetch("http://127.0.0.1:8086/api/v2/query?org=industrial", {
      method: "POST",
      headers: {
        Authorization: `Token ${env.INFLUX_ADMIN_TOKEN}`,
        "Content-Type": "application/vnd.flux",
      },
      body: `from(bucket: "raw") |> range(start: time(v: "${began}")) |> filter(fn: (r) => r._measurement == "telemetry" and r.device_id == "esp32-01" and r._field == "seq" and r._value == ${seq})`,
    });
    assert.equal(r.status, 200);
    if ((await r.text()).includes(String(seq))) {
      found = true;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.ok(
    found,
    "Synthetic public MQTT → inbound bridge → authenticated local broker → Influx",
  );
  const evidence = {
    checked_at: new Date().toISOString(),
    source: "host MQTT client, not a Wokwi simulation",
    path: "public test.mosquitto.org → inbound bridge → local authenticated broker → Node-RED → InfluxDB",
    passed: true,
  };
  mkdirSync("test-results", { recursive: true });
  writeFileSync(
    "test-results/public-bridge.json",
    JSON.stringify(evidence, null, 2) + "\n",
  );
  console.log(JSON.stringify(evidence, null, 2));
} finally {
  await client.publishAsync(`${topic}/status`, "offline", {
    qos: 1,
    retain: true,
  });
  await client.endAsync();
}
