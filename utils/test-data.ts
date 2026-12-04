import { randomUUID } from 'node:crypto';
import { requiredEnv } from './env';

/** Account fields, named as the createAccount API expects them. */
export interface User {
  name: string;
  email: string;
  password: string;
  title: 'Mr' | 'Mrs';
  birth_date: string;
  birth_month: string;
  birth_year: string;
  firstname: string;
  lastname: string;
  company: string;
  address1: string;
  address2: string;
  country: string;
  zipcode: string;
  state: string;
  city: string;
  mobile_number: string;
}

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A unique email per call, so parallel tests never share an account. */
export function uniqueEmail(prefix = 'pw'): string {
  return `${prefix}_${Date.now()}_${randomUUID().slice(0, 8)}@example.com`;
}

export function newUser(overrides: Partial<User> = {}): User {
  return {
    name: 'Pw Tester',
    email: uniqueEmail(),
    password: requiredEnv('TEST_USER_PASSWORD'),
    title: 'Mr',
    birth_date: '10',
    birth_month: 'May',
    birth_year: '1990',
    firstname: 'Pw',
    lastname: 'Tester',
    company: 'QA Co',
    address1: '1 Test Street',
    address2: 'Level 2',
    country: 'Australia', // must be one of the signup form's options
    zipcode: '2000',
    state: 'NSW',
    city: 'Sydney',
    mobile_number: '0400000000',
    ...overrides,
  };
}

/** Test card for the practice site's dummy payment form (no real payment happens). */
export const testCard = {
  nameOnCard: 'Pw Tester',
  number: '4111111111111111',
  cvc: '123',
  expiryMonth: '12',
  expiryYear: '2030',
};

/** "Rs. 500" -> 500 */
export const priceValue = (price: string) => Number(price.replace(/[^\d]/g, ''));
