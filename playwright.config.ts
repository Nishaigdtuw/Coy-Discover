import { defineConfig, devices } from "@playwright/test";

const database = process.env.COY_E2E_DB;
if (!database)
  throw new Error(
    "Use npm run test:e2e to start Playwright with an isolated database.",
  );

const baseURL = "http://127.0.0.1:3188";

export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  reporter: "list",
  use: { ...devices["Desktop Chrome"], baseURL, trace: "retain-on-failure" },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3188",
    url: baseURL,
    env: { COY_DB_PATH: database },
    timeout: 60_000,
  },
});
