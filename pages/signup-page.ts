import type { Locator, Page } from '@playwright/test';
import type { User } from '../utils/test-data';

/** /signup: "Enter Account Information" form, reached from the login page. */
export class SignupPage {
  readonly heading: Locator;
  readonly name: Locator;
  readonly email: Locator;
  readonly createAccount: Locator;

  constructor(readonly page: Page) {
    this.heading = page.getByText('Enter Account Information');
    this.name = page.getByTestId('name');
    this.email = page.getByTestId('email');
    this.createAccount = page.getByTestId('create-account');
  }

  async fillAccountInformation(user: User) {
    await this.page.locator(user.title === 'Mr' ? '#id_gender1' : '#id_gender2').check();
    await this.page.getByTestId('password').fill(user.password);
    await this.page.getByTestId('days').selectOption(user.birth_date);
    await this.page.getByTestId('months').selectOption({ label: user.birth_month });
    await this.page.getByTestId('years').selectOption(user.birth_year);
    await this.page.locator('#newsletter').check();
    await this.page.locator('#optin').check();
    await this.page.getByTestId('first_name').fill(user.firstname);
    await this.page.getByTestId('last_name').fill(user.lastname);
    await this.page.getByTestId('company').fill(user.company);
    await this.page.getByTestId('address').fill(user.address1);
    await this.page.getByTestId('address2').fill(user.address2);
    await this.page.getByTestId('country').selectOption(user.country);
    await this.page.getByTestId('state').fill(user.state);
    await this.page.getByTestId('city').fill(user.city);
    await this.page.getByTestId('zipcode').fill(user.zipcode);
    await this.page.getByTestId('mobile_number').fill(user.mobile_number);
  }
}

/** "Account Created!" and "Account Deleted!" confirmation pages. */
export class AccountStatusPage {
  readonly created: Locator;
  readonly deleted: Locator;
  readonly continueButton: Locator;

  constructor(readonly page: Page) {
    this.created = page.getByTestId('account-created');
    this.deleted = page.getByTestId('account-deleted');
    this.continueButton = page.getByTestId('continue-button');
  }
}
