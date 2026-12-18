import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/site',
  // Playwright starts these one after the other, each only once the one before answers, so the
  // drafts server starts after the first entry has built dist-drafts.
  webServer: [
    {
      command: 'npm run build && npm run build:base && npm run build:drafts && node scripts/serve-dist.mjs dist 4321',
      url: 'http://localhost:4321/en/',
      // Three cold builds take about two minutes today, and every new picture adds image encoding to each.
      timeout: 600000,
      reuseExistingServer: false,
    },
    {
      command: 'node scripts/serve-dist.mjs dist-drafts 4323',
      url: 'http://localhost:4323/en/',
      timeout: 30000,
      reuseExistingServer: false,
    },
  ],
  use: {
    baseURL: 'http://localhost:4321',
    launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH || undefined },
  },
  projects: [
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true } },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
});
