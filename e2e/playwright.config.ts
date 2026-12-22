import { defineConfig } from "@playwright/test";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const dbFile = path.join(root, "data", "accountable-e2e.db");

export default defineConfig({
  testDir: ".",
  workers: 1,
  fullyParallel: false,
  reporter: process.env.CI
    ? [
        ["dot"],
        [
          "html",
          { outputFolder: path.join(root, "playwright-report"), open: "never" },
        ],
      ]
    : "list",
  use: {
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    baseURL: "http://127.0.0.1:5183",
  },
  webServer: [
    {
      command: "uv run uvicorn app.main:app --host 127.0.0.1 --port 8010",
      url: "http://127.0.0.1:8010/api/meta",
      reuseExistingServer: false,
      cwd: root,
      timeout: 120000,
      env: {
        ...process.env,
        ACCOUNTABLE_DB: dbFile,
        ACCOUNTABLE_TEST_RESET: "1",
      },
    },
    {
      command: "npm run dev --workspace frontend -- --bypass-lock",
      url: "http://127.0.0.1:5183",
      reuseExistingServer: false,
      cwd: root,
      timeout: 120000,
      env: {
        ...process.env,
        ACCOUNTABLE_WEB_PORT: "5183",
        ACCOUNTABLE_API_PORT: "8010",
      },
    },
  ],
});
