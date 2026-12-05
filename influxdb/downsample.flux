import "date"
option task = {name: "telemetry-1m", every: 1m, offset: 10s}
windowEnd = date.truncate(t: now(), unit: 1m)
source = from(bucket: "raw")
  |> range(start: date.sub(d: 3m, from: windowEnd), stop: windowEnd)
  |> filter(fn: (r) => r._measurement == "telemetry")
  |> filter(fn: (r) => r._field == "temperature_c" or r._field == "vibration_rms_g")

source |> aggregateWindow(every: 1m, fn: min, createEmpty: false)
  |> set(key: "stat", value: "min") |> to(bucket: "aggregate", org: "industrial")
source |> aggregateWindow(every: 1m, fn: mean, createEmpty: false)
  |> set(key: "stat", value: "mean") |> to(bucket: "aggregate", org: "industrial")
source |> aggregateWindow(every: 1m, fn: max, createEmpty: false)
  |> set(key: "stat", value: "max") |> to(bucket: "aggregate", org: "industrial")
