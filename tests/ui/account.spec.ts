import { test, expect } from '../../fixtures';
import { MONTHS, newUser } from '../../utils/test-data';

test.describe('Registration', () => {
  test('new user can register and the account is stored @smoke', async ({
    page, loginPage, signupPage, accountStatus, header, api, cleanupUser,
  }) => {
    const user = newUser();
    cleanupUser(user);

    await loginPage.goto();
    await loginPage.startSignup(user.name, user.email);

    await expect(signupPage.heading).toBeVisible();
    await expect(signupPage.name, 'name carried over from the first step').toHaveValue(user.name);
    await expect(signupPage.email, 'email carried over and locked').toHaveValue(user.email);
    await expect(signupPage.email).toBeDisabled();

    await signupPage.fillAccountInformation(user);
    await signupPage.createAccount.click();

    await expect(accountStatus.created).toHaveText('Account Created!');
    await accountStatus.continueButton.click();
    await expect(header.loggedInAs).toHaveText(`Logged in as ${user.name}`);
    await expect(page).toHaveURL('/');

    // The API sees exactly what was entered in the UI.
    const { body } = await api.getUserDetailByEmail(user.email);
    expect(body.responseCode).toBe(200);
    expect(body.user).toMatchObject({
      name: user.name, email: user.email, title: user.title,
      birth_day: user.birth_date, birth_year: user.birth_year,
      // The signup form submits the month number ("May" -> "5"); see the known issue in tests/e2e.
      birth_month: String(MONTHS.indexOf(user.birth_month) + 1),
      first_name: user.firstname, last_name: user.lastname, company: user.company,
      address1: user.address1, address2: user.address2, country: user.country,
      state: user.state, city: user.city, zipcode: user.zipcode,
    });
  });

  test('signup with an email that is already registered is rejected @negative', async ({
    page, loginPage, registeredUser,
  }) => {
    await loginPage.goto();
    await loginPage.startSignup('Someone Else', registeredUser.email);
    await expect(loginPage.signupError).toHaveText('Email Address already exist!');
    await expect(page).toHaveURL(/\/signup$/);
  });

  test('signup requires a name and a valid email @negative', async ({ page, loginPage }) => {
    await loginPage.goto();

    await loginPage.signupButton.click();
    expect(await loginPage.signupName.evaluate((e: HTMLInputElement) => e.validity.valueMissing)).toBe(true);

    await loginPage.startSignup('No At Sign', 'not-an-email');
    expect(await loginPage.signupEmail.evaluate((e: HTMLInputElement) => e.validity.typeMismatch)).toBe(true);
    await expect(page).toHaveURL(/\/login$/);
  });

  test('account is not created while a required field is empty @negative', async ({
    page, loginPage, signupPage, api, cleanupUser,
  }) => {
    const user = newUser();
    cleanupUser(user); // only matters if the form wrongly creates the account
    await loginPage.goto();
    await loginPage.startSignup(user.name, user.email);
    await signupPage.fillAccountInformation(user);
    await page.getByTestId('password').fill('');
    await signupPage.createAccount.click();

    expect(await page.getByTestId('password').evaluate((e: HTMLInputElement) => e.validity.valueMissing)).toBe(true);
    await expect(signupPage.heading).toBeVisible();
    expect((await api.getUserDetailByEmail(user.email)).body.responseCode, 'no account stored').toBe(404);
  });
});

test.describe('Login and logout', () => {
  test('registered user can log in @smoke', async ({ page, loginPage, header, registeredUser }) => {
    await loginPage.loginAs(registeredUser);
    await expect(page).toHaveURL('/');
    await expect(header.loggedInAs).toHaveText(`Logged in as ${registeredUser.name}`);
    await expect(header.logout).toBeVisible();
    await expect(header.deleteAccount).toBeVisible();
  });

  test('user can log out', async ({ page, loginPage, header, registeredUser }) => {
    await loginPage.loginAs(registeredUser);
    await header.logout.click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(header.loggedInAs).toHaveCount(0);
    await expect(header.signupLogin).toBeVisible();
  });

  test('wrong password is rejected @negative', async ({ page, loginPage, header, registeredUser }) => {
    await loginPage.loginAs({ email: registeredUser.email, password: 'wrong-password' });
    await expect(loginPage.loginError).toHaveText('Your email or password is incorrect!');
    await expect(page).toHaveURL(/\/login$/);
    await expect(header.loggedInAs).toHaveCount(0);
  });

  test('unregistered email is rejected @negative', async ({ loginPage, header }) => {
    await loginPage.loginAs({ email: newUser().email, password: 'whatever123' });
    await expect(loginPage.loginError).toHaveText('Your email or password is incorrect!');
    await expect(header.loggedInAs).toHaveCount(0);
  });

  test('password is case-sensitive @negative', async ({ loginPage, header, registeredUser }) => {
    await loginPage.loginAs({ email: registeredUser.email, password: registeredUser.password.toUpperCase() });
    await expect(loginPage.loginError).toBeVisible();
    await expect(header.loggedInAs).toHaveCount(0);
  });

  test('empty and malformed login fields are blocked by the form @negative', async ({ page, loginPage }) => {
    await loginPage.goto();
    await loginPage.loginButton.click();
    expect(await loginPage.loginEmail.evaluate((e: HTMLInputElement) => e.validity.valueMissing)).toBe(true);

    await loginPage.login('not-an-email', 'whatever123');
    expect(await loginPage.loginEmail.evaluate((e: HTMLInputElement) => e.validity.typeMismatch)).toBe(true);

    await loginPage.loginEmail.fill(newUser().email);
    await loginPage.loginPassword.fill('');
    await loginPage.loginButton.click();
    expect(await loginPage.loginPassword.evaluate((e: HTMLInputElement) => e.validity.valueMissing)).toBe(true);
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe('Account deletion', () => {
  test('logged-in user can delete their account @smoke', async ({
    loginPage, header, accountStatus, registeredUser, api,
  }) => {
    await loginPage.loginAs(registeredUser);
    await header.deleteAccount.click();

    await expect(accountStatus.deleted).toHaveText('Account Deleted!');
    await accountStatus.continueButton.click();
    await expect(header.loggedInAs).toHaveCount(0);

    expect((await api.verifyLogin(registeredUser)).body).toMatchObject({ responseCode: 404, message: 'User not found!' });
  });

  test('deleted account can no longer log in @negative', async ({ loginPage, header, registeredUser, api }) => {
    await api.deleteAccount(registeredUser);
    await loginPage.loginAs(registeredUser);
    await expect(loginPage.loginError).toBeVisible();
    await expect(header.loggedInAs).toHaveCount(0);
  });
});
