import { test as base, expect } from '@playwright/test';
import { AutomationExerciseApi } from '../api/client';
import { Header } from '../pages/header';
import { LoginPage } from '../pages/login-page';
import { AccountStatusPage, SignupPage } from '../pages/signup-page';
import { ProductDetailsPage, ProductsPage } from '../pages/products-page';
import { CartPage, CheckoutPage, PaymentPage } from '../pages/cart-page';
import { newUser, type User } from '../utils/test-data';
import { currentEnv } from '../config/environments';

/**
 * The site serves Google ads, including a full-screen "vignette" that hijacks
 * navigation and makes UI tests flaky. Block ad and tracking hosts.
 */
const AD_HOSTS =
  /googlesyndication|doubleclick|googleadservices|adservice\.google|google-analytics|googletagmanager|fundingchoicesmessages|adtrafficquality/;

type Fixtures = {
  api: AutomationExerciseApi;
  header: Header;
  loginPage: LoginPage;
  signupPage: SignupPage;
  accountStatus: AccountStatusPage;
  productsPage: ProductsPage;
  productDetails: ProductDetailsPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  paymentPage: PaymentPage;
  /** A fresh account created through the API, deleted again after the test. */
  registeredUser: User;
  /** Registers emails a test creates through the UI, so they are deleted after it. */
  cleanupUser: (user: Pick<User, 'email' | 'password'>) => void;
};

export const test = base.extend<Fixtures>({
  context: async ({ context }, use) => {
    await context.route(AD_HOSTS, (route) => route.abort());
    await use(context);
  },
  page: async ({ page }, use, testInfo) => {
    await use(page);
    // Label failures caused by the site's own overload page, so they aren't mistaken for defects.
    if (testInfo.status !== testInfo.expectedStatus) {
      const overloaded = await page.getByText('under heavy load').count().catch(() => 0);
      if (overloaded) {
        testInfo.annotations.push({
          type: 'site overloaded',
          description: 'automationexercise.com answered "This website is under heavy load (queue full)"',
        });
      }
    }
  },
  api: async ({ request }, use) => use(new AutomationExerciseApi(request)),
  header: async ({ page }, use) => use(new Header(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  signupPage: async ({ page }, use) => use(new SignupPage(page)),
  accountStatus: async ({ page }, use) => use(new AccountStatusPage(page)),
  productsPage: async ({ page }, use) => use(new ProductsPage(page)),
  productDetails: async ({ page }, use) => use(new ProductDetailsPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
  paymentPage: async ({ page }, use) => use(new PaymentPage(page)),

  // Every test that creates data (accounts, and orders placed with them) uses this fixture,
  // directly or through registeredUser, so read-only environments skip them here.
  cleanupUser: async ({ api }, use, testInfo) => {
    const env = currentEnv();
    testInfo.skip(env.readOnly, `${env.name} is read-only: this test creates data`);
    const users: Pick<User, 'email' | 'password'>[] = [];
    await use((user) => users.push(user));
    // Best effort: the test may already have deleted the account.
    for (const { email, password } of users) await api.deleteAccount({ email, password });
  },

  registeredUser: async ({ api, cleanupUser }, use) => {
    const user = newUser();
    const { body } = await api.createAccount(user);
    expect(body, 'test setup: create account via API').toMatchObject({ responseCode: 201 });
    cleanupUser(user);
    await use(user);
  },
});

export { expect };
