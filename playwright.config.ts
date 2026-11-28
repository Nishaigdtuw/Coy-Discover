import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const root = (process.env.COY_E2E_DIR ??= mkdtempSync(
  join(tmpdir(), "coy-e2e-"),
));
process.env.COY_E2E_DIR = root;
const baseURL = "http://127.0.0.1:3188";

export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  globalTeardown: "./tests/e2e/teardown.ts",
  reporter: "list",
  use: { ...devices["Desktop Chrome"], baseURL, trace: "retain-on-failure" },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3188",
    url: baseURL,
    env: { COY_DB_PATH: join(root, "e2e.sqlite") },
    timeout: 60_000,
  },
});
