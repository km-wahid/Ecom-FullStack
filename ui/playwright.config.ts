import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 2,
  timeout: 45000,
  expect: { timeout: 10000 },
  use: { baseURL: "http://127.0.0.1:3011", trace: "retain-on-failure" },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: { executablePath: process.env.BROWSER_EXECUTABLE },
      },
    },
    {
      name: "mobile",
      use: {
        ...devices["Pixel 7"],
        defaultBrowserType: "chromium",
        launchOptions: { executablePath: process.env.BROWSER_EXECUTABLE },
      },
    },
  ],
  webServer: [
    {
      command: "node --experimental-strip-types tests/helpers/api-server.ts",
      url: "http://127.0.0.1:3009/health",
      reuseExistingServer: false,
      timeout: 15000,
    },
    {
      command: "npm run start -- --port 3011",
      url: "http://127.0.0.1:3011",
      reuseExistingServer: false,
      timeout: 120000,
      env: { API_ORIGIN: "http://127.0.0.1:3009" },
    },
  ],
});
