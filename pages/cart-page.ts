import type { Locator, Page } from '@playwright/test';

/** /view_cart */
export class CartPage {
  readonly rows: Locator;
  readonly empty: Locator;
  readonly proceedToCheckout: Locator;
  readonly checkoutModal: Locator;

  constructor(readonly page: Page) {
    this.rows = page.locator('#cart_info_table tbody tr');
    this.empty = page.locator('#empty_cart');
    this.proceedToCheckout = page.getByText('Proceed To Checkout');
    this.checkoutModal = page.locator('#checkoutModal');
  }

  async goto() {
    await this.page.goto('/view_cart');
  }

  row(productId: number) {
    const root = this.page.locator(`#cart_info_table tr#product-${productId}`);
    return {
      root,
      name: root.locator('.cart_description h4'),
      price: root.locator('.cart_price p'),
      quantity: root.locator('.cart_quantity button'),
      total: root.locator('.cart_total_price'),
      remove: root.locator('.cart_quantity_delete'),
    };
  }
}

/** /checkout */
export class CheckoutPage {
  readonly deliveryAddress: Locator;
  readonly billingAddress: Locator;
  readonly comment: Locator;
  readonly placeOrder: Locator;
  readonly totalAmount: Locator;

  constructor(readonly page: Page) {
    this.deliveryAddress = page.locator('#address_delivery');
    this.billingAddress = page.locator('#address_invoice');
    this.comment = page.locator('textarea[name="message"]');
    this.placeOrder = page.locator('a[href="/payment"]');
    this.totalAmount = page.locator('tr', { hasText: 'Total Amount' }).locator('.cart_total_price');
  }
}

/** /payment and the "Order Placed!" page */
export class PaymentPage {
  readonly nameOnCard: Locator;
  readonly cardNumber: Locator;
  readonly cvc: Locator;
  readonly expiryMonth: Locator;
  readonly expiryYear: Locator;
  readonly payButton: Locator;
  readonly orderPlaced: Locator;

  constructor(readonly page: Page) {
    this.nameOnCard = page.getByTestId('name-on-card');
    this.cardNumber = page.getByTestId('card-number');
    this.cvc = page.getByTestId('cvc');
    this.expiryMonth = page.getByTestId('expiry-month');
    this.expiryYear = page.getByTestId('expiry-year');
    this.payButton = page.getByTestId('pay-button');
    this.orderPlaced = page.getByTestId('order-placed');
  }

  async pay(card: { nameOnCard: string; number: string; cvc: string; expiryMonth: string; expiryYear: string }) {
    await this.nameOnCard.fill(card.nameOnCard);
    await this.cardNumber.fill(card.number);
    await this.cvc.fill(card.cvc);
    await this.expiryMonth.fill(card.expiryMonth);
    await this.expiryYear.fill(card.expiryYear);
    await this.payButton.click();
  }
}
