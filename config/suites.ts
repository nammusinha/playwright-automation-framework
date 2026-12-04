import type { EnvironmentConfig } from './environments';

/**
 * Named test suites. Each environment has a default suite (config/environments.ts);
 * TEST_SUITE=<name> overrides it for one run, e.g. TEST_SUITE=smoke with TEST_ENV=qa.
 *
 * Extra CLI filters still apply on top (--grep, --project, a file path).
 */
export const SUITE_NAMES = ['smoke', 'regression', 'api'] as const;
export type SuiteName = (typeof SUITE_NAMES)[number];

export interface Suite {
  name: SuiteName;
  description: string;
  /** Only tests whose title matches. Undefined: all tests. */
  grep?: RegExp;
  /** Only these Playwright projects. Undefined: all projects. */
  projects?: string[];
}

export const suites: Record<SuiteName, Suite> = {
  smoke: { name: 'smoke', description: 'critical paths only (@smoke), UI and API', grep: /@smoke/ },
  regression: { name: 'regression', description: 'every test in every project' },
  api: { name: 'api', description: 'all API tests, no browser', projects: ['api'] },
};

export function currentSuite(env: EnvironmentConfig): Suite {
  const name = (process.env.TEST_SUITE || env.defaultSuite).toLowerCase();
  if (!(SUITE_NAMES as readonly string[]).includes(name)) {
    throw new Error(`TEST_SUITE="${process.env.TEST_SUITE}" is not valid. Use one of: ${SUITE_NAMES.join(', ')}.`);
  }
  return suites[name as SuiteName];
}
