const Ajv = require("ajv");
const addFormats = require("ajv-formats");
const schema = require("../../contracts/telemetry.schema.json");
const defaults = require("../../config/rules.json");
const ajv = new Ajv({ allErrors: true, strict: true });
addFormats(ajv);
const validate = ajv.compile(schema);

function validateMessage(topic, raw, now = Date.now(), rules = defaults) {
  const match =
    /^factory\/v1\/([a-z0-9_-]{1,48})\/([a-z0-9_-]{1,48})\/([a-z0-9_-]{1,48})\/(telemetry|status)$/.exec(
      topic,
    );
  if (!match) return { error: "topic" };
  const [, site, line, device_id, kind] = match;
  const key = `${site}/${line}/${device_id}`;
  if (!rules.devices.includes(key)) return { error: "unregistered_device" };
  if (Buffer.byteLength(String(raw)) > 2048)
    return { error: "payload_too_large" };
  if (kind === "status") {
    if (!["online", "offline"].includes(String(raw)))
      return { error: "status" };
    return { key, site, line, device_id, kind, value: String(raw) };
  }
  let value;
  try {
    value = JSON.parse(String(raw));
  } catch {
    return { error: "json" };
  }
  if (!validate(value)) return { error: "schema" };
  if (value.device_id !== device_id) return { error: "device_mismatch" };
  if (Math.abs(now - Date.parse(value.ts)) > rules.max_clock_skew_ms)
    return { error: "clock_skew" };
  return { key, site, line, device_id, kind, value };
}

function newDevice() {
  return {
    lastSeen: null,
    firstSeen: null,
    lastSeq: null,
    lastUptime: null,
    lastTs: null,
    offline: false,
    online: false,
    alarms: {},
    gaps: 0,
    duplicates: 0,
    restarts: 0,
  };
}

// Hysteresis applies to the active level; every transition requires N samples.
function level(value, current, limit) {
  if (
    value >= limit.critical ||
    (current === 2 && value >= limit.critical - limit.hysteresis)
  )
    return 2;
  if (
    value >= limit.warning ||
    (current >= 1 && value >= limit.warning - limit.hysteresis)
  )
    return 1;
  return 0;
}

function processMessage(state, message, now = Date.now(), rules = defaults) {
  // Pure reducer: never mutate the caller's state.
  const next = structuredClone(state);
  const d = (next[message.key] ||= newDevice());
  d.firstSeen ??= now;
  const events = [];
  const event = (type, extra = {}) =>
    events.push({ key: message.key, type, at: now, ...extra });
  if (message.kind === "status") {
    d.online = message.value === "online";
    if (!d.online && !d.offline) {
      d.offline = true;
      event("communication_open", { reason: "lwt", severity: 2 });
    }
    // An online status alone does not prove fresh telemetry or close an alarm.
    return { state: next, events, accepted: false };
  }
  const v = message.value;
  if (d.lastSeq !== null) {
    const ts = Date.parse(v.ts);
    if (ts < d.lastTs) {
      event("out_of_order");
      return { state: next, events, accepted: false };
    }
    const restart =
      v.uptime_s < d.lastUptime && v.seq <= d.lastSeq && ts > d.lastTs;
    if (restart) {
      d.restarts++;
      event("device_restart");
    } else if (v.seq <= d.lastSeq) {
      d.duplicates++;
      event("duplicate");
      return { state: next, events, accepted: false };
    } else if (v.seq > d.lastSeq + 1) {
      const missing = v.seq - d.lastSeq - 1;
      d.gaps += missing;
      event("sequence_gap", { missing });
    }
    if (restart)
      for (const alarm of Object.values(d.alarms)) {
        alarm.count = 0;
        alarm.pending = alarm.current;
      }
  }
  d.lastSeq = v.seq;
  d.lastUptime = v.uptime_s;
  d.lastTs = Date.parse(v.ts);
  d.lastSeen = now;
  d.online = true;
  if (d.offline) {
    d.offline = false;
    event("communication_close", { severity: 0 });
  }
  for (const metric of ["temperature_c", "vibration_rms_g"]) {
    const a = (d.alarms[metric] ||= { current: 0, pending: 0, count: 0 });
    const target = level(v[metric], a.current, rules[metric]);
    if (target === a.current) {
      a.pending = target;
      a.count = 0;
      continue;
    }
    a.count = a.pending === target ? a.count + 1 : 1;
    a.pending = target;
    if (a.count >= rules.consecutive) {
      const previous = a.current;
      a.current = target;
      a.count = 0;
      event(
        target === 0
          ? "alarm_close"
          : previous === 0
            ? "alarm_open"
            : "alarm_change",
        { metric, severity: target, previous, value: v[metric] },
      );
    }
  }
  return { state: next, events, accepted: true };
}

function watchdog(state, now = Date.now(), rules = defaults) {
  const next = structuredClone(state);
  const events = [];
  for (const [key, d] of Object.entries(next)) {
    if (!d.offline && now - (d.lastSeen ?? d.firstSeen) >= rules.watchdog_ms) {
      d.offline = true;
      d.online = false;
      events.push({
        key,
        type: "communication_open",
        reason: "watchdog",
        severity: 2,
        at: now,
      });
    }
  }
  return { state: next, events };
}
module.exports = { validateMessage, processMessage, watchdog, level, defaults };
