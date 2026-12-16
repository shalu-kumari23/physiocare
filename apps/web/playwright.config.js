import { defineConfig } from "@playwright/test";
import fs from "node:fs";

const hasSystemChrome =
  process.platform === "win32" &&
  fs.existsSync("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe");

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: {
    timeout: 10_000
  },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:5174",
    trace: "retain-on-failure",
    ...(hasSystemChrome ? { channel: "chrome" } : {})
  },
  webServer: {
    command: "node e2e/servers.mjs",
    url: "http://localhost:5174",
    timeout: 120_000,
    reuseExistingServer: false
  }
});
