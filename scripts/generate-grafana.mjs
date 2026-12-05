import { mkdirSync, writeFileSync } from "node:fs";
const out = new URL("../grafana/dashboards/", import.meta.url);
mkdirSync(out, { recursive: true });
mkdirSync(new URL("../grafana/provisioning/alerting/", import.meta.url), {
  recursive: true,
});
const source = { type: "influxdb", uid: "influx" };
const telemetry = (field, device = false) =>
  `from(bucket: "raw") |> range(start: v.timeRangeStart, stop: v.timeRangeStop) |> filter(fn: (r) => r._measurement == "telemetry" and r._field == "${field}")${device ? ' |> filter(fn: (r) => r.device_id == "${device}")' : ' |> filter(fn: (r) => r.device_id != "e2e-01")'} |> aggregateWindow(every: v.windowPeriod, fn: mean, createEmpty: false)`;
const state = (field) =>
  `from(bucket: "raw") |> range(start: -30s) |> filter(fn: (r) => r._measurement == "alarm_state" and r._field == "${field}" and r.device_id != "e2e-01") |> last()`;
function panel(id, title, query, type = "timeseries", unit = "short") {
  return {
    id,
    title,
    type,
    datasource: source,
    gridPos: {
      h: 9,
      w: 12,
      x: ((id - 1) % 2) * 12,
      y: Math.floor((id - 1) / 2) * 9,
    },
    targets: [{ refId: "A", query }],
    fieldConfig: {
      defaults: { unit, displayName: "${__field.labels.device_id}" },
      overrides: [],
    },
    options:
      type === "timeseries"
        ? {
            legend: { displayMode: "list", placement: "bottom" },
            tooltip: { mode: "multi" },
          }
        : {
            textMode: "value_and_name",
            graphMode: "none",
            colorMode: "value",
            wideLayout: false,
            text: { titleSize: 16, valueSize: 28 },
          },
  };
}
const dashboards = [
  [
    "plant",
    "Plant Overview",
    [
      panel(
        1,
        "Temperature · synthetic limits: 70/85 °C",
        telemetry("temperature_c"),
        "timeseries",
        "celsius",
      ),
      panel(2, "Dynamic acceleration RMS · g", telemetry("vibration_rms_g")),
      panel(
        3,
        "Communication state · 0 healthy / 2 offline",
        state("communication"),
        "stat",
      ),
      panel(
        4,
        "Temperature alarm · 0 normal / 1 warning / 2 critical",
        state("temperature"),
        "stat",
      ),
    ],
  ],
  [
    "machine",
    "Machine Detail",
    [
      panel(
        1,
        "Temperature",
        telemetry("temperature_c", true),
        "timeseries",
        "celsius",
      ),
      panel(2, "Dynamic RMS acceleration", telemetry("vibration_rms_g", true)),
      panel(3, "Sequence", telemetry("seq", true)),
      panel(4, "Uptime", telemetry("uptime_s", true), "timeseries", "s"),
    ],
  ],
  [
    "alarms",
    "Alarms and Events",
    [
      panel(1, "Temperature alarm state", state("temperature"), "stat"),
      panel(2, "Vibration alarm state", state("vibration"), "stat"),
      panel(
        3,
        "Lifecycle and sequence events",
        'from(bucket: "raw") |> range(start: v.timeRangeStart, stop: v.timeRangeStop) |> filter(fn: (r) => r._measurement == "events") |> pivot(rowKey: ["_time", "device_id"], columnKey: ["_field"], valueColumn: "_value") |> group() |> sort(columns: ["_time"], desc: true)',
        "table",
      ),
    ],
  ],
  [
    "communication",
    "Communication",
    [
      panel(1, "Offline state", state("communication"), "stat"),
      panel(2, "Time since valid telemetry", state("age_s"), "stat", "s"),
      panel(3, "Sequence gaps", state("gaps"), "stat"),
      panel(4, "Duplicates", state("duplicates"), "stat"),
      panel(5, "Device restarts", state("restarts"), "stat"),
    ],
  ],
];
for (const [uid, title, panels] of dashboards) {
  for (const p of panels) {
    if (p.type === "stat") {
      p.gridPos.h = 5;
      if (uid === "communication") p.gridPos.y = Math.floor((p.id - 1) / 2) * 5;
    }
    if (
      p.type === "stat" &&
      /current|alarm|communication/.test(p.targets[0].query) &&
      /_field == "(temperature|vibration|communication)"/.test(
        p.targets[0].query,
      )
    ) {
      const communication = p.targets[0].query.includes(
        '_field == "communication"',
      );
      p.fieldConfig.defaults.thresholds = {
        mode: "absolute",
        steps: [
          { color: "green", value: null },
          { color: "yellow", value: 1 },
          { color: "red", value: 2 },
        ],
      };
      p.fieldConfig.defaults.mappings = [
        {
          type: "value",
          options: {
            0: { text: communication ? "ONLINE" : "NORMAL", color: "green" },
            1: { text: "WARNING", color: "yellow" },
            2: { text: communication ? "OFFLINE" : "CRITICAL", color: "red" },
          },
        },
      ];
    }
    if (p.type === "table") {
      p.gridPos.w = 24;
      p.gridPos.h = 14;
      p.gridPos.y = 5;
      delete p.fieldConfig.defaults.displayName;
      p.targets[0].query +=
        ' |> keep(columns: ["_time", "device_id", "type", "metric", "severity", "previous", "reason", "missing"])';
      p.options = {
        showHeader: true,
        cellHeight: "sm",
        footer: { show: false },
      };
    }
  }
  const dashboard = {
    uid: `iiot-${uid}`,
    title,
    schemaVersion: 39,
    version: 1,
    editable: false,
    tags: ["iiot", "synthetic"],
    timezone: "utc",
    refresh: "5s",
    time: { from: "now-15m", to: "now" },
    panels,
    links: dashboards.map(([u, t]) => ({
      title: t,
      type: "link",
      url: `/d/iiot-${u}`,
      keepTime: true,
    })),
    templating: {
      list:
        uid === "machine"
          ? [
              {
                name: "device",
                label: "Machine",
                type: "custom",
                query: "machine-01,machine-02,machine-03,esp32-01,e2e-01",
                current: { text: "machine-01", value: "machine-01" },
                options: [],
              },
            ]
          : [],
    },
  };
  writeFileSync(
    new URL(`${uid}.json`, out),
    JSON.stringify(dashboard, null, 2) + "\n",
  );
}
const rules = ["temperature", "vibration", "communication"].map((metric) => ({
  uid: `iiot-${metric}`,
  title: `Node-RED ${metric} alarm`,
  condition: "C",
  for: "0s",
  noDataState: "NoData",
  execErrState: "Error",
  annotations: {
    summary: `Node-RED reports an active ${metric} alarm for {{ $labels.device_id }}`,
  },
  labels: { source: "node-red", portfolio: "synthetic" },
  data: [
    {
      refId: "A",
      datasourceUid: "influx",
      relativeTimeRange: { from: 30, to: 0 },
      model: {
        refId: "A",
        datasource: source,
        query: state(metric),
        intervalMs: 1000,
        maxDataPoints: 100,
      },
    },
    {
      refId: "B",
      datasourceUid: "__expr__",
      relativeTimeRange: { from: 30, to: 0 },
      model: {
        refId: "B",
        type: "reduce",
        expression: "A",
        reducer: "last",
        settings: { mode: "dropNN" },
      },
    },
    {
      refId: "C",
      datasourceUid: "__expr__",
      relativeTimeRange: { from: 30, to: 0 },
      model: { refId: "C", type: "math", expression: "$B > 0" },
    },
  ],
}));
const alerting = {
  apiVersion: 1,
  groups: [
    {
      orgId: 1,
      name: "Node-RED state notifications",
      folder: "Industrial IoT",
      interval: "10s",
      rules,
    },
  ],
  contactPoints: [
    {
      orgId: 1,
      name: "local-demo",
      receivers: [
        {
          uid: "local-demo-webhook",
          type: "webhook",
          disableResolveMessage: false,
          settings: {
            url: "http://node-red:1880/notifications",
            httpMethod: "POST",
            maxAlerts: "20",
          },
        },
      ],
    },
  ],
  policies: [
    {
      orgId: 1,
      receiver: "local-demo",
      group_by: ["grafana_folder", "alertname", "device_id"],
      group_wait: "0s",
      group_interval: "10s",
      repeat_interval: "4h",
    },
  ],
};
writeFileSync(
  new URL("../grafana/provisioning/alerting/rules.json", import.meta.url),
  JSON.stringify(alerting, null, 2) + "\n",
);
