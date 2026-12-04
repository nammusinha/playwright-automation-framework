import { defineConfig, devices } from '@playwright/test';
import { currentEnv, envName } from './config/environments';
import { currentSuite } from './config/suites';

// Local secrets (git-ignored files). A variable that is already set always wins, so the order is:
// shell / GitHub secrets, then .env.<TEST_ENV> (e.g. .env.qa), then .env (shared by all environments).
for (const file of [`.env.${envName()}`, '.env']) {
  try {
    process.loadEnvFile(file);
  } catch {
    // File not present: fine.
  }
}
const env = currentEnv();
// Which tests run: the environment's default suite, or TEST_SUITE (config/suites.ts).
const suite = currentSuite(env);

const allProjects = [
  { name: 'api', testDir: './tests/api' },
  { name: 'ui', testDir: './tests/ui', use: { ...devices['Desktop Chrome'] } },
  { name: 'e2e', testDir: './tests/e2e', use: { ...devices['Desktop Chrome'] } },
];

/**
 * Automation Exercise (https://automationexercise.com) test suite.
 *   ui   : browser tests (tests/ui)
 *   e2e  : UI + API hybrid journeys (tests/e2e)
 *   api  : REST API tests, no browser (tests/api)
 * Environment: TEST_ENV=dev|qa|prod (default qa), see config/environments.ts.
 * Suite: the environment's default, or TEST_SUITE=smoke|regression|api, see config/suites.ts.
 */
export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // The public site sometimes answers "This website is under heavy load (queue full)".
  // Retries absorb that; such failures are labelled "site overloaded" in the report.
  // Retries and workers are set per environment in config/environments.ts.
  retries: env.retries,
  workers: env.workers,
  reporter: [['list'], ['html', { open: 'never' }]],
  // Shown at the top of the HTML report.
  metadata: { environment: env.name, suite: suite.name, baseURL: env.baseURL, readOnly: env.readOnly },
  grep: suite.grep,
  use: {
    baseURL: env.baseURL,
    // The site marks its forms with data-qa="…": page.getByTestId('login-email').
    testIdAttribute: 'data-qa',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: suite.projects ? allProjects.filter((p) => suite.projects!.includes(p.name)) : allProjects,
});
