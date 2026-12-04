import { defineConfig, devices } from '@playwright/test';

/**
 * Automation Exercise (https://automationexercise.com) test suite.
 *   ui   : browser tests (tests/ui)
 *   e2e  : UI + API hybrid journeys (tests/e2e)
 *   api  : REST API tests, no browser (tests/api)
 */
export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // The public site sometimes answers "This website is under heavy load (queue full)".
  // Retries absorb that; such failures are labelled "site overloaded" in the report.
  retries: 2,
  // A shared practice site: keep the load modest.
  workers: 3,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'https://automationexercise.com',
    // The site marks its forms with data-qa="…": page.getByTestId('login-email').
    testIdAttribute: 'data-qa',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'api', testDir: './tests/api' },
    { name: 'ui', testDir: './tests/ui', use: { ...devices['Desktop Chrome'] } },
    { name: 'e2e', testDir: './tests/e2e', use: { ...devices['Desktop Chrome'] } },
  ],
});
