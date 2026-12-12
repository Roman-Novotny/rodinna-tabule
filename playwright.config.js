// E2E testy v prohlížeči: npm run test:e2e
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 20000,
  use: {
    baseURL: "http://localhost:5199",
    locale: "cs-CZ",
    // Plný Chromium (ne zkrácený headless), aby šly ověřit i oznámení
    channel: "chromium",
    timezoneId: "Europe/Prague",
  },
  projects: [
    { name: "tablet", testMatch: "board.spec.js", use: { viewport: { width: 1280, height: 800 } } },
    { name: "mobil", testMatch: "mobile.spec.js", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npx vite --config tests/e2e/vite.e2e.config.js --port 5199 --strictPort",
    url: "http://localhost:5199",
    reuseExistingServer: !process.env.CI,
  },
});
