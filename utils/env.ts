/**
 * Reads a required secret from the environment.
 * Locally it comes from .env (git-ignored, loaded in playwright.config.ts);
 * in GitHub Actions from a repository secret mapped in .github/workflows/playwright.yml.
 */
export function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Environment variable ${name} is not set.\n` +
        `  Locally: copy .env.example to .env and fill it in.\n` +
        `  GitHub Actions: add a repository secret named ${name} ` +
        `(Settings > Secrets and variables > Actions).`,
    );
  }
  return value;
}
