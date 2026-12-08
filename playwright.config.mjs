import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:3103",
    headless: true,
  },
  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium" },
    },
  ],
  webServer: {
    command: "npm run start -- -p 3103",
    url: "http://127.0.0.1:3103/termes-conditions",
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      ...process.env,
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
    },
  },
});
