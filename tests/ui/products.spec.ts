import { test, expect } from '../../fixtures';
import type { Product } from '../../api/client';

test.describe('Product list', () => {
  test('All Products page lists every product the API returns @smoke', async ({ productsPage, api }) => {
    const { body } = await api.productsList();
    await productsPage.goto();

    await expect(productsPage.title).toHaveText('All Products');
    await expect(productsPage.cards).toHaveCount(body.products.length);
    const shown = await productsPage.cardNames.allInnerTexts();
    expect(shown.map((n) => n.trim()).sort()).toEqual(body.products.map((p) => p.name.trim()).sort());
  });
});

test.describe('Product search', () => {
  test('search shows the same products as the search API @smoke', async ({ productsPage, api }) => {
    const { body } = await api.searchProduct('top');
    await productsPage.goto();
    await productsPage.search('top');

    await expect(productsPage.title).toHaveText('Searched Products');
    await expect(productsPage.cards).toHaveCount(body.products.length);
    const shown = await productsPage.cardNames.allInnerTexts();
    expect(shown.map((n) => n.trim()).sort()).toEqual(body.products.map((p) => p.name.trim()).sort());
  });

  test('search is case-insensitive', async ({ productsPage }) => {
    await productsPage.goto();
    await productsPage.search('top');
    const lower = (await productsPage.cardNames.allInnerTexts()).sort();
    await productsPage.search('TOP');
    await expect(productsPage.title).toHaveText('Searched Products');
    expect((await productsPage.cardNames.allInnerTexts()).sort()).toEqual(lower);
  });

  test('search with no match shows no products @negative', async ({ productsPage }) => {
    await productsPage.goto();
    await productsPage.search('zzqqxx-no-such-product');
    await expect(productsPage.title).toHaveText('Searched Products');
    await expect(productsPage.cards).toHaveCount(0);
  });

  test('search treats special characters as plain text @negative', async ({ page, productsPage }) => {
    await productsPage.goto();
    await productsPage.search(`<script>alert(1)</script>' OR '1'='1`);
    await expect(productsPage.title).toHaveText('Searched Products');
    await expect(productsPage.cards).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText('Server Error');
  });
});

test.describe('Product details', () => {
  // A spread of categories and brands.
  for (const id of [1, 2, 3, 43]) {
    test(`product ${id} details match the API @smoke`, async ({ productDetails, api }) => {
      const { body } = await api.productsList();
      const product = body.products.find((p) => p.id === id) as Product;
      expect(product, `product ${id} exists in the API`).toBeTruthy();

      await productDetails.goto(id);
      await expect(productDetails.name).toHaveText(product.name);
      await expect(productDetails.category).toHaveText(
        `Category: ${product.category.usertype.usertype} > ${product.category.category}`,
      );
      await expect(productDetails.price).toHaveText(product.price);
      await expect(productDetails.field('Brand')).toHaveText(`Brand: ${product.brand}`);
      await expect(productDetails.field('Availability')).toContainText('In Stock');
      await expect(productDetails.field('Condition')).toContainText('New');
      await expect(productDetails.quantity).toHaveValue('1');
    });
  }

  test('opening a product from the list shows its details', async ({ page, productsPage, productDetails }) => {
    await productsPage.goto();
    await productsPage.openProduct(1);
    await expect(page).toHaveURL(/\/product_details\/1$/);
    await expect(productDetails.name).toHaveText('Blue Top');
  });

  test('quantity cannot go below 1 @boundary', async ({ productDetails }) => {
    await productDetails.goto(1);
    await expect(productDetails.quantity).toHaveAttribute('min', '1');
    await productDetails.quantity.fill('0');
    expect(await productDetails.quantity.evaluate((e: HTMLInputElement) => e.validity.rangeUnderflow)).toBe(true);
  });
});
