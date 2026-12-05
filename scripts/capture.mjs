import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split("\n")
    .filter((x) => /^[A-Z_]+=/.test(x))
    .map((x) => {
      const i = x.indexOf("=");
      return [x.slice(0, i), x.slice(i + 1)];
    }),
);
mkdirSync("docs/screenshots", { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1600, height: 1080 },
  colorScheme: "dark",
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (err) => errors.push(err.message));
const scenario = (name, device) =>
  execFileSync(
    "docker",
    [
      "compose",
      "exec",
      "-T",
      "simulator",
      "python",
      "-m",
      "simulator.control",
      name,
      device,
    ],
    { stdio: "pipe" },
  );
try {
  const notificationStart = await (
    await fetch("http://127.0.0.1:1880/notifications/metrics")
  ).json();
  await page.goto("http://127.0.0.1:3000/login");
  await page.getByRole("textbox", { name: /email or username/i }).fill("admin");
  await page
    .getByLabel("Password", { exact: true })
    .fill(env.GRAFANA_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.waitForURL((url) => !url.pathname.includes("/login"), {
    timeout: 30000,
  });
  const skip = page.getByRole("button", { name: /skip/i });
  if (await skip.isVisible()) await skip.click();
  scenario("overheat", "machine-01");
  scenario("high-vibration", "machine-02");
  scenario("disconnect", "machine-03");
  await new Promise((r) => setTimeout(r, 9000));
  for (const [uid, title] of [
    ["plant", "Plant Overview"],
    ["alarms", "Alarms and Events"],
    ["communication", "Communication"],
    ["machine", "Machine Detail"],
  ]) {
    await page.goto(
      `http://127.0.0.1:3000/d/iiot-${uid}?orgId=1&from=now-15m&to=now&refresh=5s`,
    );
    await page
      .getByText(title, { exact: true })
      .first()
      .waitFor({ timeout: 30000 });
    await page.waitForTimeout(5000);
    const text = await page.locator("body").innerText();
    assert.equal(
      /An unexpected error happened|Data source error/i.test(text),
      false,
      `${title} renders without an error banner`,
    );
    // Check rendered content, not just HTTP success. Real numeric traces/stat
    // values are also checked through the provisioned datasource in integration.
    assert.ok(
      text.includes("machine-01") || uid === "alarms",
      `${title} contains machine data`,
    );
    await page.screenshot({
      path: `docs/screenshots/${uid}.png`,
      fullPage: true,
    });
  }
  assert.equal(errors.length, 0, "Browser runtime errors");
  const notificationEnd = await (
    await fetch("http://127.0.0.1:1880/notifications/metrics")
  ).json();
  assert.ok(
    notificationEnd.received > notificationStart.received,
    "Actual Grafana webhook delivery during scenarios",
  );
  writeFileSync(
    "docs/screenshots/capture.json",
    JSON.stringify(
      {
        captured_at: new Date().toISOString(),
        tool: "playwright 1.58.2 / Chromium",
        source: "local Compose stack",
        scenarios: {
          "machine-01": "overheat",
          "machine-02": "high-vibration",
          "machine-03": "disconnect",
        },
        browser_errors: errors,
        notifications_received_during_capture:
          notificationEnd.received - notificationStart.received,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    "Four real Grafana screenshots captured. Synthetic scenarios reset to normal.",
  );
} finally {
  scenario("normal", "all");
  await browser.close();
}
