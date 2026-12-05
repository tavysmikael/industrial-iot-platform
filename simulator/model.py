"""Deterministic model, shared by tests and the live simulator."""

import math
from datetime import datetime, timezone

SCENARIOS = {"normal", "overheat", "high-vibration", "disconnect", "invalid", "silent"}
DEVICES = ("machine-01", "machine-02", "machine-03")


def sample(device_id, seq, uptime, scenario="normal", now=None):
    if scenario not in SCENARIOS:
        raise ValueError("Unknown scenario")
    now = now or datetime.now(timezone.utc)
    temperature = 92.0 if scenario == "overheat" else 45.0 + 2 * math.sin(seq / 10)
    vibration = 1.3 if scenario == "high-vibration" else 0.1 + 0.02 * math.sin(seq / 7)
    result = {
        "schema_version": 1,
        "device_id": device_id,
        "ts": now.isoformat(timespec="milliseconds").replace("+00:00", "Z"),
        "seq": seq,
        "temperature_c": round(temperature, 3),
        "vibration_rms_g": round(vibration, 4),
        "uptime_s": int(uptime),
    }
    if scenario == "invalid":
        result["temperature_c"] = "not-a-number"
    return result
