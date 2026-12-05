import { readFileSync } from "node:fs";
const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split("\n")
    .filter((x) => /^[A-Z_]+=/.test(x))
    .map((x) => {
      const i = x.indexOf("=");
      return [x.slice(0, i), x.slice(i + 1)];
    }),
);
const query =
  process.argv[2] ||
  'from(bucket: "raw") |> range(start: -5m) |> filter(fn: (r) => r._measurement == "events" and r.device_id == "e2e-01")';
const result = await fetch(
  "http://127.0.0.1:8086/api/v2/query?org=industrial",
  {
    method: "POST",
    headers: {
      Authorization: `Token ${env.INFLUX_ADMIN_TOKEN}`,
      "Content-Type": "application/vnd.flux",
    },
    body: query,
  },
);
if (!result.ok) throw new Error(`Query failed: HTTP ${result.status}`);
console.log(await result.text());
