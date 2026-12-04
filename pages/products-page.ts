import type { Locator, Page } from '@playwright/test';

/** /products: product list and search. */
export class ProductsPage {
  readonly title: Locator;
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly cards: Locator;
  readonly cardNames: Locator;

  constructor(readonly page: Page) {
    this.title = page.locator('.features_items h2.title');
    this.searchInput = page.locator('#search_product');
    this.searchButton = page.locator('#submit_search');
    this.cards = page.locator('.features_items .product-image-wrapper');
    this.cardNames = this.cards.locator('.productinfo p');
  }

  async goto() {
    await this.page.goto('/products');
  }

  async search(term: string) {
    await this.searchInput.fill(term);
    await this.searchButton.click();
  }

  async openProduct(id: number) {
    await this.page.locator(`a[href="/product_details/${id}"]`).first().click();
    // Wait for the full load: the add-to-cart handler is attached by page scripts.
    await this.page.waitForURL(`**/product_details/${id}`, { waitUntil: 'load' });
  }

  /** Adds a product from the list and closes the "Added!" dialog. */
  async addToCart(id: number) {
    await this.page.locator(`.productinfo a.add-to-cart[data-product-id="${id}"]`).click();
    await this.page.locator('#cartModal').getByRole('button', { name: 'Continue Shopping' }).click();
  }
}

/** /product_details/{id} */
export class ProductDetailsPage {
  readonly info: Locator;
  readonly name: Locator;
  readonly category: Locator;
  readonly price: Locator;
  readonly quantity: Locator;
  readonly addToCartButton: Locator;
  readonly addedModal: Locator;

  constructor(readonly page: Page) {
    this.info = page.locator('.product-information');
    this.name = this.info.locator('h2');
    this.category = this.info.locator('p', { hasText: 'Category:' });
    this.price = this.info.locator('span > span');
    this.quantity = page.locator('#quantity');
    this.addToCartButton = this.info.locator('button.cart');
    this.addedModal = page.locator('#cartModal');
  }

  async goto(id: number) {
    await this.page.goto(`/product_details/${id}`);
  }

  field(label: 'Availability' | 'Condition' | 'Brand'): Locator {
    return this.info.locator('p', { hasText: `${label}:` });
  }

  async addToCart(quantity = 1) {
    await this.quantity.fill(String(quantity));
    await this.addToCartButton.click();
  }
}
