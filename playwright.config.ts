import { defineConfig, devices } from "@playwright/test";

const port = process.env.E2E_PORT ?? "4173";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: `http://127.0.0.1:${port}/pokemon-tcg-visualizer/`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}/pokemon-tcg-visualizer/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
