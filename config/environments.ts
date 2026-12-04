/**
 * Target environments. Pick one with TEST_ENV=dev|qa|prod (default: qa).
 *
 * Only non-secret settings belong here (this file is committed). Secrets such as
 * TEST_USER_PASSWORD come from .env.<env> / .env locally, or from the matching
 * GitHub Environment's secrets in CI.
 *
 * TODO: automationexercise.com has a single public site, so all three point at it.
 * Replace the URLs with your real Dev / QA / Prod hosts.
 */
export const ENV_NAMES = ['dev', 'qa', 'prod'] as const;
export type EnvName = (typeof ENV_NAMES)[number];

export interface EnvironmentConfig {
  name: EnvName;
  baseURL: string;
  /**
   * When true, tests that create, change or delete data (accounts, orders) are skipped,
   * so only read-only checks run. Keep this on for production.
   */
  readOnly: boolean;
  workers: number;
  retries: number;
  /** Suite run when TEST_SUITE is not set (config/suites.ts). */
  defaultSuite: 'smoke' | 'regression' | 'api';
}

export const environments: Record<EnvName, EnvironmentConfig> = {
  dev: { name: 'dev', baseURL: 'https://automationexercise.com', readOnly: false, workers: 3, retries: 2, defaultSuite: 'api' },
  qa: { name: 'qa', baseURL: 'https://automationexercise.com', readOnly: false, workers: 3, retries: 2, defaultSuite: 'regression' },
  prod: { name: 'prod', baseURL: 'https://automationexercise.com', readOnly: true, workers: 2, retries: 1, defaultSuite: 'smoke' },
};

export function envName(): EnvName {
  const value = (process.env.TEST_ENV || 'qa').toLowerCase();
  if (!(ENV_NAMES as readonly string[]).includes(value)) {
    throw new Error(`TEST_ENV="${process.env.TEST_ENV}" is not valid. Use one of: ${ENV_NAMES.join(', ')}.`);
  }
  return value as EnvName;
}

/** The selected environment. BASE_URL, when set, overrides its URL (e.g. a GitHub Environment variable). */
export function currentEnv(): EnvironmentConfig {
  const env = environments[envName()];
  return { ...env, baseURL: process.env.BASE_URL || env.baseURL };
}
