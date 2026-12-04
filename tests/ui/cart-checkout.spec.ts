import { test, expect } from '../../fixtures';
import { priceValue, testCard } from '../../utils/test-data';

test.describe('Cart', () => {
  test('products added from the list appear in the cart with correct totals @smoke', async ({
    productsPage, cartPage, api,
  }) => {
    const { body } = await api.productsList();
    const [first, second] = [1, 2].map((id) => body.products.find((p) => p.id === id)!);

    await productsPage.goto();
    await productsPage.addToCart(first.id);
    await productsPage.addToCart(second.id);
    await cartPage.goto();

    await expect(cartPage.rows).toHaveCount(2);
    for (const product of [first, second]) {
      const row = cartPage.row(product.id);
      await expect(row.name).toHaveText(product.name);
      await expect(row.price).toHaveText(product.price);
      await expect(row.quantity).toHaveText('1');
      await expect(row.total).toHaveText(product.price);
    }
  });

  test('quantity chosen on the details page is used in the cart', async ({ productDetails, cartPage }) => {
    await productDetails.goto(1);
    const price = priceValue(await productDetails.price.innerText());
    await productDetails.addToCart(4);
    await expect(productDetails.addedModal).toContainText('Added!');
    await productDetails.addedModal.getByRole('link', { name: 'View Cart' }).click();

    const row = cartPage.row(1);
    await expect(row.quantity).toHaveText('4');
    await expect(row.total).toHaveText(`Rs. ${price * 4}`);
  });

  test('adding the same product twice increases its quantity', async ({ productsPage, cartPage }) => {
    await productsPage.goto();
    await productsPage.addToCart(1);
    await productsPage.addToCart(1);
    await cartPage.goto();

    await expect(cartPage.rows).toHaveCount(1);
    await expect(cartPage.row(1).quantity).toHaveText('2');
  });

  test('removing the last product empties the cart', async ({ productsPage, cartPage }) => {
    await productsPage.goto();
    await productsPage.addToCart(1);
    await cartPage.goto();
    await cartPage.row(1).remove.click();

    await expect(cartPage.row(1).root).toHaveCount(0);
    await expect(cartPage.empty).toContainText('Cart is empty!');
  });

  test('new visitor has an empty cart @boundary', async ({ cartPage }) => {
    await cartPage.goto();
    await expect(cartPage.empty).toBeVisible();
    await expect(cartPage.empty).toContainText('Cart is empty!');
  });

  test('cart added as a guest is kept after logging in', async ({ productsPage, cartPage, loginPage, registeredUser }) => {
    await productsPage.goto();
    await productsPage.addToCart(1);
    await loginPage.loginAs(registeredUser);
    await cartPage.goto();
    await expect(cartPage.row(1).root).toBeVisible();
  });
});

test.describe('Checkout', () => {
  test('guest is asked to register or log in before checkout @negative', async ({ page, productsPage, cartPage }) => {
    await productsPage.goto();
    await productsPage.addToCart(1);
    await cartPage.goto();
    await cartPage.proceedToCheckout.click();

    await expect(cartPage.checkoutModal).toBeVisible();
    await expect(cartPage.checkoutModal).toContainText('Register / Login account to proceed on checkout.');
    await cartPage.checkoutModal.getByRole('link', { name: 'Register / Login' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('logged-in user can place an order @smoke', async ({
    page, loginPage, productsPage, cartPage, checkoutPage, paymentPage, registeredUser: user,
  }) => {
    await loginPage.loginAs(user);
    await productsPage.goto();
    await productsPage.addToCart(1);
    await productsPage.addToCart(2);
    await cartPage.goto();
    const lineTotals = await cartPage.rows.locator('.cart_total_price').allInnerTexts();
    await cartPage.proceedToCheckout.click();

    await expect(page).toHaveURL(/\/checkout$/);
    for (const address of [checkoutPage.deliveryAddress, checkoutPage.billingAddress]) {
      await expect(address).toContainText(`${user.title}. ${user.firstname} ${user.lastname}`);
      await expect(address).toContainText(user.company);
      await expect(address).toContainText(user.address1);
      await expect(address).toContainText(user.address2);
      await expect(address).toContainText(`${user.city} ${user.state} ${user.zipcode}`);
      await expect(address).toContainText(user.country);
      await expect(address).toContainText(user.mobile_number);
    }
    const expectedTotal = lineTotals.reduce((sum, t) => sum + priceValue(t), 0);
    await expect(checkoutPage.totalAmount).toHaveText(`Rs. ${expectedTotal}`);

    await checkoutPage.comment.fill('Automated test order, please ignore.');
    await checkoutPage.placeOrder.click();
    await expect(page).toHaveURL(/\/payment$/);

    await paymentPage.pay(testCard);
    await expect(paymentPage.orderPlaced).toHaveText('Order Placed!');
    await expect(page.getByText('Congratulations! Your order has been confirmed!')).toBeVisible();

    // The cart is emptied after the order.
    await cartPage.goto();
    await expect(cartPage.empty).toBeVisible();
  });

  test('payment is not submitted with empty card details @negative', async ({
    page, loginPage, productsPage, cartPage, checkoutPage, paymentPage, registeredUser,
  }) => {
    await loginPage.loginAs(registeredUser);
    await productsPage.goto();
    await productsPage.addToCart(1);
    await cartPage.goto();
    await cartPage.proceedToCheckout.click();
    await checkoutPage.placeOrder.click();

    await paymentPage.payButton.click();
    expect(await paymentPage.nameOnCard.evaluate((e: HTMLInputElement) => e.validity.valueMissing)).toBe(true);
    await expect(page).toHaveURL(/\/payment$/);
    await expect(paymentPage.orderPlaced).toHaveCount(0);

    // One missing field is enough to block it.
    await paymentPage.pay({ ...testCard, cvc: '' });
    expect(await paymentPage.cvc.evaluate((e: HTMLInputElement) => e.validity.valueMissing)).toBe(true);
    await expect(paymentPage.orderPlaced).toHaveCount(0);
  });
});
