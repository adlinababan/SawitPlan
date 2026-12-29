import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 22000,
  use: {
    baseURL: "http://127.0.0.1:3333",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: { command: "npm start", port: 3333, reuseExistingServer: false },
});
