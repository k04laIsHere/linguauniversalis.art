import { defineConfig } from 'playwright/test';

const baseURL = 'http://127.0.0.1:4197';

export default defineConfig({
  testDir: './e2e',
  outputDir: 'test-results/playwright',
  workers: 2,
  use: { baseURL, viewport: { width: 1440, height: 900 }, screenshot: 'only-on-failure' },
  globalSetup: './e2e/preview.ts',
  projects: [
    { name: 'chromium', use: { browserName: 'chromium',
      launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } } },
    { name: 'webkit', use: { browserName: 'webkit' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
});
