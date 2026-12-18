import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/site',
  webServer: {
    command: 'npm run build && npm run build:base && npm run build:drafts && node scripts/serve-dist.mjs dist 4321',
    url: 'http://localhost:4321/en/',
    timeout: 180000,
    reuseExistingServer: false,
  },
  use: {
    baseURL: 'http://localhost:4321',
    launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH || undefined },
  },
  projects: [
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true } },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
});
