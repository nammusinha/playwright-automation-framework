import type { Locator, Page } from '@playwright/test';

/** Top navigation, shown on every page. */
export class Header {
  readonly loggedInAs: Locator;
  readonly logout: Locator;
  readonly deleteAccount: Locator;
  readonly signupLogin: Locator;
  readonly cart: Locator;
  readonly products: Locator;

  constructor(readonly page: Page) {
    const nav = page.locator('.shop-menu');
    this.loggedInAs = nav.locator('li', { hasText: 'Logged in as' });
    this.logout = nav.locator('a[href="/logout"]');
    this.deleteAccount = nav.locator('a[href="/delete_account"]');
    this.signupLogin = nav.locator('a[href="/login"]');
    this.cart = nav.locator('a[href="/view_cart"]');
    this.products = nav.locator('a[href="/products"]');
  }
}
