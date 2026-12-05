const fs = require("node:fs");
const mqtt = require("mqtt");
const {
  validateMessage,
  processMessage,
  watchdog,
} = require("../lib/core.cjs");
const { point } = require("../lib/line-protocol.cjs");

module.exports = function (RED) {
  function Engine(config) {
    RED.nodes.createNode(this, config);
    const node = this;
    const file = "/data/iiot-state.json";
    let store = { state: {}, pending: [] };
    if (fs.existsSync(file)) store = JSON.parse(fs.readFileSync(file, "utf8"));
    let connected = false,
      writing = false,
      closed = false,
      lastError = null;
    let lastWrite = 0,
      retryAt = 0,
      failures = 0;
    let counter = BigInt(Date.now()) * 1000000n;
    const ns = () => {
      const now = BigInt(Date.now()) * 1000000n;
      counter = now > counter ? now : counter + 1n;
      return counter.toString();
    };
    const save = () => {
      fs.writeFileSync(`${file}.tmp`, JSON.stringify(store), { mode: 0o600 });
      fs.renameSync(`${file}.tmp`, file);
    };
    const rules = JSON.parse(
      fs.readFileSync("/opt/iiot/config/rules.json", "utf8"),
    );
    const client = mqtt.connect("mqtt://mosquitto:1883", {
      username: "node-red",
      password: process.env.MQTT_NODE_RED_PASSWORD,
      clientId: "node-red-engine",
      clean: true,
      reconnectPeriod: 2000,
      keepalive: 5,
    });
    client.on("connect", () => {
      client.subscribe("factory/v1/+/+/+/+", { qos: 1 }, (err) => {
        connected = !err;
      });
    });
    client.on("close", () => {
      connected = false;
    });
    client.on("error", () => {
      lastError = "mqtt_connection";
    });
    const appendEvents = (events) => {
      for (const e of events) {
        const { key, at, ...values } = e;
        store.pending.push(
          point(
            "events",
            key,
            { ...values, received_at: new Date(at).toISOString() },
            ns(),
          ),
        );
      }
    };
    client.on("message", (topic, raw, packet) => {
      const now = Date.now();
      const m = validateMessage(topic, raw, now, rules);
      if (m.error || (m.kind === "telemetry" && packet.retain)) {
        // Do not echo untrusted payloads (which might contain credentials).
        const reason = m.error || "retained_telemetry";
        client.publish(
          "factory/quarantine",
          JSON.stringify({ reason, received_at: new Date(now).toISOString() }),
          { qos: 1 },
        );
        node.send({ payload: { quarantined: reason } });
        return;
      }
      if (store.pending.length > 50000) {
        lastError = "outbox_capacity";
        node.error("Outbox full; ingress rejected. See runbook.");
        return;
      }
      const result = processMessage(store.state, m, now, rules);
      store.state = result.state;
      appendEvents(result.events);
      if (result.accepted) {
        const {
          schema_version,
          device_id: _device_id,
          ts,
          ...values
        } = m.value;
        store.pending.push(
          point(
            "telemetry",
            m.key,
            { ...values, device_ts: ts, schema_version },
            ns(),
          ),
        );
      }
      save();
      node.send({
        payload: {
          device: m.key,
          accepted: result.accepted,
          events: result.events.length,
        },
      });
    });
    const tick = setInterval(() => {
      const result = watchdog(store.state, Date.now(), rules);
      store.state = result.state;
      appendEvents(result.events);
      for (const [key, d] of Object.entries(store.state)) {
        const values = {
          communication: d.offline ? 2 : 0,
          gaps: d.gaps,
          duplicates: d.duplicates,
          restarts: d.restarts,
          temperature: d.alarms.temperature_c?.current || 0,
          vibration: d.alarms.vibration_rms_g?.current || 0,
          age_s: (Date.now() - (d.lastSeen ?? d.firstSeen)) / 1000,
        };
        if (store.pending.length < 50000)
          store.pending.push(point("alarm_state", key, values, ns()));
      }
      save();
      node.status({
        fill: connected && !lastError ? "green" : "red",
        shape: "dot",
        text: `${store.pending.length} queued`,
      });
    }, 1000);
    const writer = setInterval(async () => {
      if (writing || closed || Date.now() < retryAt || !store.pending.length)
        return;
      writing = true;
      const batch = store.pending.slice(0, 500);
      try {
        const token = fs.readFileSync("/tokens/token", "utf8").trim();
        const response = await fetch(
          "http://influxdb:8086/api/v2/write?org=industrial&bucket=raw&precision=ns",
          {
            method: "POST",
            headers: {
              Authorization: `Token ${token}`,
              "Content-Type": "text/plain",
            },
            body: batch.join("\n"),
            signal: AbortSignal.timeout(5000),
          },
        );
        if (!response.ok) throw new Error(`influx_http_${response.status}`);
        if (closed) return;
        store.pending.splice(0, batch.length);
        lastWrite = Date.now();
        lastError = null;
        failures = 0;
        save();
      } catch {
        lastError = "influx_write";
        failures++;
        retryAt =
          Date.now() + Math.min(30000, 1000 * 2 ** Math.min(failures, 5));
      } finally {
        writing = false;
      }
    }, 250);
    // The health endpoint is read-only, on the local-only Node-RED listener.
    const health = (_req, res) => {
      const ok =
        connected &&
        !lastError &&
        (lastWrite > 0 || !Object.keys(store.state).length);
      res
        .status(ok ? 200 : 503)
        .json({ ready: ok, queued: store.pending.length });
    };
    RED.httpNode.get("/healthz", health);
    node.on("close", (_removed, done) => {
      closed = true;
      clearInterval(tick);
      clearInterval(writer);
      save();
      client.end(true, {}, done);
    });
  }
  RED.nodes.registerType("iiot-engine", Engine);

  function Receiver(config) {
    RED.nodes.createNode(this, config);
    let received = 0;
    let last_received = null;
    // Local demo notification sink, with fixed-format logs and no external delivery.
    RED.httpNode.post("/notifications", (_req, res) => {
      received++;
      last_received = new Date().toISOString();
      this.log("Grafana notification received");
      res.sendStatus(204);
    });
    RED.httpNode.get("/notifications/metrics", (_req, res) =>
      res.json({ received, last_received }),
    );
  }
  RED.nodes.registerType("iiot-notifications", Receiver);
};
