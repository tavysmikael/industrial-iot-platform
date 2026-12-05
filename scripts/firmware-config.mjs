import { readFileSync, writeFileSync } from "node:fs";
const env = Object.fromEntries(
  readFileSync(new URL("../.env", import.meta.url), "utf8")
    .trim()
    .split("\n")
    .filter((x) => /^[A-Z_]+=/.test(x))
    .map((x) => {
      const i = x.indexOf("=");
      return [x.slice(0, i), x.slice(i + 1)];
    }),
);
const isPublic = process.argv.includes("--public");
let config = readFileSync(
  new URL("../firmware/include/config.example.h", import.meta.url),
  "utf8",
);
if (isPublic) {
  config = config
    .replace('"host.wokwi.internal"', '"test.mosquitto.org"')
    .replace('MQTT_USER[] = "firmware"', 'MQTT_USER[] = ""')
    .replace(
      'TOPIC_PREFIX[] = ""',
      `TOPIC_PREFIX[] = "${env.PUBLIC_TOPIC_PREFIX}/"`,
    );
} else {
  config = config.replace(
    'MQTT_PASSWORD[] = ""',
    `MQTT_PASSWORD[] = "${env.MQTT_FIRMWARE_PASSWORD}"`,
  );
}
writeFileSync(
  new URL("../firmware/include/config.local.h", import.meta.url),
  config,
  { mode: 0o600 },
);
console.log(
  `Wrote ignored ${isPublic ? "public synthetic" : "private local"} firmware configuration. Credentials hidden.`,
);
