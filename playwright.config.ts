import { defineConfig, devices } from "@playwright/test";

// Needs the database: npm run db
const PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: { baseURL: `http://localhost:${PORT}`, timezoneId: "Europe/London", trace: "retain-on-failure" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: { command: `npm run dev -- -p ${PORT}`, port: PORT, reuseExistingServer: true, timeout: 60_000 },
});
