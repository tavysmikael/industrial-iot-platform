const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  validateMessage,
  processMessage,
  watchdog,
  level,
  defaults,
} = require("../../node-red/lib/core.cjs");
const topic = "factory/v1/demo/line1/e2e-01/telemetry";
const base = Date.parse("2026-01-01T00:00:00Z");
function payload(
  seq = 1,
  temperature_c = 45,
  vibration_rms_g = 0.1,
  uptime_s = seq * 2,
) {
  return {
    schema_version: 1,
    device_id: "e2e-01",
    ts: new Date(base + seq * 2000).toISOString(),
    seq,
    temperature_c,
    vibration_rms_g,
    uptime_s,
  };
}
function input(state, seq, temp = 45, vib = 0.1, uptime = seq * 2) {
  const now = base + seq * 2000;
  const msg = validateMessage(
    topic,
    JSON.stringify(payload(seq, temp, vib, uptime)),
    now,
  );
  assert.equal(msg.error, undefined);
  return processMessage(state, msg, now);
}
test("schema rejects types, extra keys, wrong device, non-UTC and invalid dates", () => {
  for (const patch of [
    { temperature_c: "90" },
    { extra: 1 },
    { device_id: "x" },
    { ts: "2026-02-30T00:00:00Z" },
    { ts: "2026-01-01T00:00:00+00:00" },
    { seq: -1 },
  ]) {
    assert.ok(
      validateMessage(topic, JSON.stringify({ ...payload(), ...patch }), base)
        .error,
    );
  }
});
test("unregistered devices, oversized payload and malformed JSON are rejected", () => {
  assert.equal(
    validateMessage(topic, "x".repeat(2049)).error,
    "payload_too_large",
  );
  assert.equal(validateMessage(topic, "{").error, "json");
  assert.equal(
    validateMessage(topic.replace("e2e-01", "unknown"), "{}").error,
    "unregistered_device",
  );
});
test("rejects stale time and invalid status", () => {
  assert.equal(
    validateMessage(topic, JSON.stringify(payload()), base + 400000).error,
    "clock_skew",
  );
  assert.equal(
    validateMessage(topic.replace("telemetry", "status"), "bad", base).error,
    "status",
  );
});
test("three consecutive samples open and close independent alarms", () => {
  let state = {};
  for (let seq = 1; seq <= 3; seq++) {
    const r = input(state, seq, 92, 1.3);
    state = r.state;
    assert.equal(
      r.events.filter((e) => e.type === "alarm_open").length,
      seq === 3 ? 2 : 0,
    );
  }
  for (let seq = 4; seq <= 6; seq++) {
    const r = input(state, seq);
    state = r.state;
    assert.equal(
      r.events.filter((e) => e.type === "alarm_close").length,
      seq === 6 ? 2 : 0,
    );
  }
});
test("nonconsecutive highs do not accumulate", () => {
  let state = {};
  for (let seq = 1; seq <= 8; seq++)
    state = input(state, seq, seq % 3 ? 92 : 45).state;
  assert.equal(state["demo/line1/e2e-01"].alarms.temperature_c.current, 0);
});
test("hysteresis holds both active levels at their clear boundaries", () => {
  assert.equal(level(82, 2, defaults.temperature_c), 2);
  assert.equal(level(81.99, 2, defaults.temperature_c), 1);
  assert.equal(level(67, 1, defaults.temperature_c), 1);
  assert.equal(level(66.99, 1, defaults.temperature_c), 0);
  assert.equal(level(0.95, 2, defaults.vibration_rms_g), 2);
  assert.equal(level(0.45, 1, defaults.vibration_rms_g), 1);
});
test("warning escalation and downgrade produce change events", () => {
  let state = {},
    events = [];
  for (let seq = 1; seq <= 9; seq++) {
    const r = input(state, seq, seq <= 3 ? 75 : seq <= 6 ? 92 : 75);
    state = r.state;
    events.push(...r.events);
  }
  assert.deepEqual(
    events.map((e) => [e.type, e.severity]),
    [
      ["alarm_open", 1],
      ["alarm_change", 2],
      ["alarm_change", 1],
    ],
  );
});
test("duplicates do not count toward consecutive samples or refresh watchdog", () => {
  const first = input({}, 1, 92);
  const dup = input(first.state, 1, 92);
  assert.equal(dup.accepted, false);
  assert.equal(dup.state["demo/line1/e2e-01"].alarms.temperature_c.count, 1);
  assert.equal(dup.events[0].type, "duplicate");
  assert.equal(
    watchdog(dup.state, base + 12000).events[0].type,
    "communication_open",
  );
});
test("sequence gaps count missing messages", () => {
  const r = input(input({}, 1).state, 4);
  assert.equal(r.events[0].missing, 2);
});
test("restart requires decreasing uptime and a newer device timestamp", () => {
  const first = input({}, 20);
  const m = {
    ...validateMessage(topic, JSON.stringify(payload(1)), base + 2000),
    value: {
      ...payload(1),
      ts: new Date(base + 42000).toISOString(),
      uptime_s: 0,
    },
  };
  const r = processMessage(first.state, m, base + 42000);
  assert.equal(r.events[0].type, "device_restart");
  assert.equal(r.accepted, true);
});
test("out-of-order old boot data is ignored", () => {
  const r = input(input({}, 20).state, 1);
  assert.equal(r.accepted, false);
  assert.equal(r.events[0].type, "out_of_order");
});
test("watchdog opens once at ten seconds and telemetry records recovery", () => {
  const first = input({}, 1);
  assert.equal(watchdog(first.state, base + 11999).events.length, 0);
  const lost = watchdog(first.state, base + 12000);
  assert.equal(lost.events.length, 1);
  assert.equal(watchdog(lost.state, base + 15000).events.length, 0);
  assert.equal(
    input(lost.state, 8).events.some((e) => e.type === "communication_close"),
    true,
  );
});
test("LWT opens immediately; online alone does not close", () => {
  const status = validateMessage(
    topic.replace("telemetry", "status"),
    "offline",
    base,
  );
  const lost = processMessage({}, status, base);
  assert.equal(lost.events[0].reason, "lwt");
  const online = processMessage(
    lost.state,
    { ...status, value: "online" },
    base + 1,
  );
  assert.equal(online.state[status.key].offline, true);
  assert.equal(input(online.state, 1).events[0].type, "communication_close");
});
test("reducer does not mutate input state", () => {
  const state = input({}, 1).state;
  const before = JSON.stringify(state);
  input(state, 2, 92);
  assert.equal(JSON.stringify(state), before);
});
