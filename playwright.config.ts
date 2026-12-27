import { defineConfig, devices } from "@playwright/test";

// Not a secret: this key exists only in the app started for the tests.
process.env.OWNER_KEY ??= "test-owner-key";

const PORT = Number(process.env.PORT ?? 3100);
// With BASE_URL the tests target a site that is already running (used by the smoke test).
const externalUrl = process.env.BASE_URL;
const baseURL = externalUrl ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "tests",
  // Each suite has its own folder, so two of them can run at the same time.
  outputDir: `test-results/${process.env.SUITE ?? "playwright"}`,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A retry is recorded as "flaky" in the report. It never hides the problem.
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  reporter: [["list"], ["html", { open: "never", outputFolder: `reports/${process.env.SUITE ?? "playwright"}` }], ["json", { outputFile: `results/${process.env.SUITE ?? "playwright"}.json` }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // Lets a developer reuse an installed browser, e.g. PW_CHANNEL=chrome.
    channel: process.env.PW_CHANNEL,
  },
  projects: [
    { name: "api", testMatch: "api/**/*.spec.ts" },
    { name: "e2e", testMatch: "e2e/**/*.spec.ts", use: { ...devices["Desktop Chrome"], channel: process.env.PW_CHANNEL } },
    { name: "smoke", testMatch: "smoke/**/*.spec.ts", use: { ...devices["Desktop Chrome"], channel: process.env.PW_CHANNEL } },
  ],
  webServer: externalUrl
    ? undefined
    : {
        command: `npm run start -- --port ${PORT}`,
        url: `${baseURL}/api/v1/health`,
        reuseExistingServer: false,
        env: { RATE_LIMIT_PER_MINUTE: "100000", WORKSPACES_PER_HOUR: "100000", LOGINS_PER_MINUTE: "100000", OWNER_KEY: process.env.OWNER_KEY, QA_BOARD: "on", QA_SESSIONS: "tests/support/qa-sessions" },
      },
});
