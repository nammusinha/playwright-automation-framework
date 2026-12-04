# Automation Exercise: Playwright UI + API tests

Tests for the practice shop https://automationexercise.com, covering:

| Workflow | UI (`tests/ui`) | API (`tests/api`) | Journeys (`tests/e2e`) |
|---|---|---|---|
| Registration, login, account management | `account.spec.ts` | `account.api.spec.ts` (create, verify login, read, update, delete) | register → buy → delete; API address change used at checkout |
| Product search and details | `products.spec.ts` (UI checked against the API) | `products.api.spec.ts` (products, brands, search) | search → open product |
| Cart and checkout | `cart-checkout.spec.ts` | n/a (no cart API) | add → checkout → pay |

Each area has positive and negative cases. Titles carry tags: `@smoke`, `@negative`, `@boundary`.

## Environments (Dev, QA, Prod)
Choose the target with `TEST_ENV=dev|qa|prod` (default `qa`), or use `npm run test:dev`, `test:qa` or `test:prod`.

| What | Where |
|---|---|
| URL, workers, retries, read-only flag (not secret) | `config/environments.ts` (committed) |
| Secrets, locally | `.env.dev`, `.env.qa`, `.env.prod`, or a shared `.env` (all git-ignored; see `.env.example`) |
| Secrets, GitHub Actions | GitHub Environments `dev`, `qa`, `prod`, each with its own `TEST_USER_PASSWORD` secret |

A variable already set in the shell or by GitHub wins, then `.env.<env>`, then `.env`.
If `TEST_USER_PASSWORD` is missing, the run stops with a message saying how to set it.

**Prod is read-only:** tests that create, change or delete data (accounts, orders) are skipped there,
so only the read-only checks run. Change `readOnly` in `config/environments.ts` to adjust.

The selected environment and URL appear at the top of the HTML report.

### GitHub setup (one time)
1. Settings > Environments > create `dev`, `qa` and `prod`.
2. In each, add the environment secret `TEST_USER_PASSWORD`. Optionally add an environment variable `BASE_URL`.
3. Optional for `prod`: add required reviewers, so a prod run waits for approval.

Pushes and pull requests run QA's suite. To run another environment or suite: Actions > Playwright Tests > Run workflow > choose them.

## Suites per environment
Each environment runs its own suite by default (`defaultSuite` in `config/environments.ts`):

| Environment | Default suite | What runs |
|---|---|---|
| dev | `api` | all API tests (no browser) |
| qa | `regression` | every test |
| prod | `smoke` | `@smoke` tests; ones that create data are skipped (prod is read-only) |

Suites are defined in `config/suites.ts`. Override for one run with `TEST_SUITE`:
```
npx cross-env TEST_ENV=qa TEST_SUITE=smoke playwright test   # quick check of QA
npx cross-env TEST_ENV=dev TEST_SUITE=regression playwright test
```
A suite that runs only some projects (like `api`) hides the others, so `--project=ui` needs `TEST_SUITE=regression`.
To put a test in the smoke suite, add `@smoke` to its title.

## Run
```
npm install
npx playwright install chromium
npm test                 # QA regression (about 1-2 minutes)
npm run test:dev         # Dev: API suite
npm run test:prod        # Prod: smoke suite, read-only
npm run test:api         # API only, no browser
npm run test:ui          # browser tests
npm run test:e2e         # end-to-end journeys
npm run test:smoke       # critical paths only
npm run test:negative    # negative cases only
npm run test:headed      # watch the UI tests run
npm run report           # HTML report with traces, screenshots and videos of failures
```

## Layout
```
playwright.config.ts   projects: api, ui, e2e; data-qa is the test id attribute
config/environments.ts dev / qa / prod settings (URL, workers, retries, read-only, default suite)
config/suites.ts       test suites: smoke, regression, api
fixtures/index.ts      page objects, API client, ad blocking, test users
pages/                 page objects (login, signup, products, product details, cart, checkout, payment)
api/client.ts          API client
utils/test-data.ts     unique users, test card
tests/{api,ui,e2e}/    specs
```

## How the tests stay independent
- Every test that needs an account gets a fresh one (`registeredUser`: created through the API, deleted after the test). UI-created accounts are passed to `cleanupUser` so they are deleted as well.
- Each test gets its own browser context, so carts never leak between tests.
- Ad and tracking hosts are blocked; the site's full-screen Google "vignette" ad otherwise breaks navigation.

## Things to know about the site
- **The API always answers HTTP 200** with `Content-Type: text/html`. The real result is the `responseCode` field in the JSON body, so tests assert on that.
- **The site sometimes returns "This website is under heavy load (queue full)".** Tests retry twice, and a failure caused by this page is labelled `site overloaded` in the report.
- **Known issue (`tests/e2e/journeys.spec.ts`):** an account registered through the UI stores `birth_month` as a number (`"5"`), while the API stores the value it was given (`"May"`). This test is marked as an expected failure; Playwright will flag it if the behaviour changes.
- The payment form is a dummy: no real payment takes place.
