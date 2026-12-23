import { defineConfig } from "@playwright/test";

/** Üretim derlemesini sınar: önce `npm run build`. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: process.env.CI ? 1 : 4,
  timeout: process.env.CI ? 300_000 : 60_000,
  expect: { timeout: process.env.CI ? 60_000 : 20_000 },
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:3100",
    viewport: { width: 1440, height: 900 },
    launchOptions: {
      // Mac'te gerçek GPU, GPU'suz CI makinesinde yazılımsal çizim.
      args: process.platform === "darwin" && !process.env.YAZILIMSAL
        ? ["--use-angle=metal", "--ignore-gpu-blocklist"]
        : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    },
  },
  webServer: { command: "npm run start -- -p 3100", port: 3100, reuseExistingServer: !process.env.CI },
});
