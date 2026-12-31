import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  outputDir: './e2e/results',
  reporter: [['list'], ['html', { outputFolder: 'e2e/report', open: 'never' }]],
  use: { baseURL: process.env.WEB_URL ?? 'http://localhost:8081' },
  // Takes the place of SSLCommerz. The payment-service must be started with its address (README).
  webServer: { command: 'node e2e/gateway.mjs', url: 'http://localhost:9555', reuseExistingServer: true },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    // Same engine family as Safari. It does not replace a check on a real iPhone.
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
});
