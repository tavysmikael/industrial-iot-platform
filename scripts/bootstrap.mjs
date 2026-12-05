import { randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  chmodSync,
} from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const envPath = resolve(root, ".env");
if (existsSync(envPath)) {
  console.log(".env exists; preserved. No credentials rotated.");
  process.exit(0);
}
const keys = readFileSync(resolve(root, ".env.example"), "utf8")
  .split("\n")
  .filter((x) => /^[A-Z_]+=/.test(x));
const env =
  keys
    .map((line) => {
      const [key, value] = line.split("=");
      return `${key}=${value || (key === "PUBLIC_TOPIC_PREFIX" ? `iiot-${randomBytes(16).toString("hex")}` : randomBytes(32).toString("hex"))}`;
    })
    .join("\n") + "\n";
writeFileSync(envPath, env, { mode: 0o600, flag: "wx" });
chmodSync(envPath, 0o600);
mkdirSync(resolve(root, ".local"), { recursive: true, mode: 0o700 });
console.log(
  "Created private .env. Credentials were not printed. Never commit this file.",
);
