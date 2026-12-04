import { test, expect } from '../../fixtures';
import { newUser, testCard } from '../../utils/test-data';

/** Complete customer journeys that mix the UI with API set-up and checks. */
test.describe('End-to-end journeys', () => {
  test('register, search, buy and close the account @smoke', async ({
    page, loginPage, signupPage, accountStatus, header, productsPage, productDetails,
    cartPage, checkoutPage, paymentPage, api, cleanupUser,
  }) => {
    const user = newUser();
    cleanupUser(user);

    await test.step('register through the UI', async () => {
      await loginPage.goto();
      await loginPage.startSignup(user.name, user.email);
      await signupPage.fillAccountInformation(user);
      await signupPage.createAccount.click();
      await expect(accountStatus.created).toBeVisible();
      await accountStatus.continueButton.click();
      await expect(header.loggedInAs).toHaveText(`Logged in as ${user.name}`);
    });

    await test.step('find a product by search and open it', async () => {
      await header.products.click();
      await productsPage.search('Blue Top');
      await productsPage.openProduct(1);
      await expect(productDetails.name).toHaveText('Blue Top');
    });

    await test.step('add 2 to the cart', async () => {
      await productDetails.addToCart(2);
      await productDetails.addedModal.getByRole('link', { name: 'View Cart' }).click();
      await expect(cartPage.row(1).quantity).toHaveText('2');
      await expect(cartPage.row(1).total).toHaveText('Rs. 1000');
    });

    await test.step('check out and pay', async () => {
      await cartPage.proceedToCheckout.click();
      await expect(checkoutPage.deliveryAddress).toContainText(user.address1);
      await expect(checkoutPage.totalAmount).toHaveText('Rs. 1000');
      await checkoutPage.placeOrder.click();
      await paymentPage.pay(testCard);
      await expect(paymentPage.orderPlaced).toHaveText('Order Placed!');
    });

    await test.step('delete the account through the UI; the API confirms it is gone', async () => {
      await header.deleteAccount.click();
      await expect(accountStatus.deleted).toBeVisible();
      expect((await api.verifyLogin(user)).body.responseCode).toBe(404);
    });
  });

  test('address changed through the API is used at checkout', async ({
    page, api, loginPage, productsPage, cartPage, checkoutPage, registeredUser,
  }) => {
    const moved = { ...registeredUser, address1: '99 New Road', city: 'Brisbane', state: 'QLD', zipcode: '4000' };
    expect((await api.updateAccount(moved)).body.responseCode).toBe(200);

    await loginPage.loginAs(registeredUser);
    await productsPage.goto();
    await productsPage.addToCart(1);
    await cartPage.goto();
    await cartPage.proceedToCheckout.click();

    await expect(page).toHaveURL(/\/checkout$/);
    await expect(checkoutPage.deliveryAddress).toContainText('99 New Road');
    await expect(checkoutPage.deliveryAddress).toContainText('Brisbane QLD 4000');
    await expect(checkoutPage.deliveryAddress).not.toContainText(registeredUser.address1);
  });

  test('UI and API store the birth month in the same format', async ({
    loginPage, signupPage, accountStatus, api, cleanupUser,
  }) => {
    test.fail(true, 'Known issue: the UI saves birth_month as "5", the API saves it as given ("May")');
    const viaUi = newUser();
    const viaApi = newUser();
    cleanupUser(viaUi);
    cleanupUser(viaApi);

    await loginPage.goto();
    await loginPage.startSignup(viaUi.name, viaUi.email);
    await signupPage.fillAccountInformation(viaUi);
    await signupPage.createAccount.click();
    await expect(accountStatus.created).toBeVisible();
    await api.createAccount(viaApi);

    const month = async (email: string) => (await api.getUserDetailByEmail(email)).body.user.birth_month;
    expect(await month(viaUi.email)).toBe(await month(viaApi.email));
  });

  test('account created through the API can shop in the UI', async ({
    loginPage, header, productsPage, cartPage, registeredUser,
  }) => {
    await loginPage.loginAs(registeredUser);
    await expect(header.loggedInAs).toHaveText(`Logged in as ${registeredUser.name}`);
    await productsPage.goto();
    await productsPage.addToCart(2);
    await cartPage.goto();
    await expect(cartPage.row(2).root).toBeVisible();
    await expect(cartPage.proceedToCheckout).toBeVisible();
  });
});
