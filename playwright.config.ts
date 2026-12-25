import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const URL = `http://localhost:${PORT}`;

/** Runs the web build of the app at phone size, with fixed prices (e2e/fixtures.ts). */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Pixel 7'],
    baseURL: URL,
    locale: 'pt-PT',
    timezoneId: 'Europe/Lisbon',
    colorScheme: 'dark',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `npm run build:web && npx serve dist --single --no-clipboard --listen ${PORT}`,
    url: URL,
    timeout: 240_000,
    reuseExistingServer: !process.env.CI,
    env: { EXPO_PUBLIC_CATALOG_URL: `${URL}/test-catalog.json` },
  },
});
