import json
from datetime import datetime, timezone
from pathlib import Path

import pytest
from jsonschema import Draft7Validator, FormatChecker

from simulator.model import DEVICES, sample

SCHEMA = json.loads(Path("contracts/telemetry.schema.json").read_text())
VALIDATOR = Draft7Validator(SCHEMA, format_checker=FormatChecker())


@pytest.mark.parametrize("device", DEVICES)
@pytest.mark.parametrize("scenario", ["normal", "overheat", "high-vibration"])
def test_contract(device, scenario):
    value = sample(device, 42, 84, scenario, datetime.now(timezone.utc))
    VALIDATOR.validate(value)
    assert value["seq"] == 42
    assert value["ts"].endswith("Z")


def test_scenario_thresholds():
    assert sample("machine-01", 1, 2, "overheat")["temperature_c"] >= 85
    assert sample("machine-01", 1, 2, "high-vibration")["vibration_rms_g"] >= 1
    assert sample("machine-01", 1, 2)["temperature_c"] < 67
    assert sample("machine-01", 1, 2)["vibration_rms_g"] < 0.45


def test_invalid_is_rejected():
    assert list(VALIDATOR.iter_errors(sample("machine-01", 1, 2, "invalid")))


def test_unknown_scenario():
    with pytest.raises(ValueError):
        sample("machine-01", 1, 2, "unknown")
