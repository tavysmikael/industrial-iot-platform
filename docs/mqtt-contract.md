# MQTT contract v1

Topics: `factory/v1/{site}/{line}/{device_id}/telemetry` and the same prefix with
`/status`. The demo uses site `demo`, line `line1`. Each identifier is a bounded,
lowercase alphanumeric/underscore/hyphen string. Devices must be listed in
[rules](../config/rules.json); adding one also requires an ACL entry.

Telemetry is published every 2 seconds at QoS 1, retain false:

```json
{
  "schema_version": 1,
  "device_id": "machine-01",
  "ts": "2026-12-02T12:00:00.000Z",
  "seq": 42,
  "temperature_c": 45.2,
  "vibration_rms_g": 0.12,
  "uptime_s": 84
}
```

The example timestamp is illustrative, not a capture. The actual
[JSON Schema](../contracts/telemetry.schema.json) is Draft 7; Ajv plus ajv-formats
enforces formats, types, bounds and additionalProperties=false. Device ID must
match the topic. Clock skew beyond 5 minutes, unregistered devices, malformed
JSON, oversized payloads and retained telemetry snapshots are rejected. Only
fixed rejection metadata goes to `factory/quarantine`; raw untrusted payloads
are deliberately not copied to logs or quarantine.

Status is the UTF-8 string `online` or `offline`, QoS 1, retained. Set LWT to
`offline` before connecting, then publish `online` on connection. Keepalive is
5 seconds in the simulator/firmware; LWT delivery still depends on broker and
network health. The independent 10-second telemetry watchdog handles a device
whose TCP connection remains open. Polling runs each second. No deadline can
be guaranteed while Node-RED or the host is down.

Sequence starts at zero on boot and increases for every attempted new sample.
Duplicates/lower sequences do not refresh freshness or evaluate alarms. Gaps
record the number missing. A reboot requires newer device time plus decreasing
uptime and nonincreasing sequence. Older timestamps are ignored as out of order.
An equal uptime after a very short reboot is ambiguous with this minimal v1
contract; see limitations. A future v2 should include a boot/session identifier.

Each metric has independent state. Demonstration thresholds: temperature warning
70 °C, critical 85 °C, hysteresis 3 °C; acceleration RMS warning 0.5 g, critical
1.0 g, hysteresis 0.05 g. Opening, escalation, downgrade and closure each require
3 consecutive accepted samples in the target state. At a clear boundary the
current level is held; the value must fall strictly below that boundary.
Events record opening/change/closure, LWT/watchdog loss, recovery, gaps,
duplicates, out-of-order samples and reboot. Limits are not machinery safety
limits and need engineering validation for any real application.
