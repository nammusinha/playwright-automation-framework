import { test, expect } from '../../fixtures';
import { newUser } from '../../utils/test-data';

/** https://automationexercise.com/api_list, APIs 7-14. */
test.describe('Account lifecycle', () => {
  test('create, verify, read, update and delete an account @smoke', async ({ api, cleanupUser }) => {
    const user = newUser();
    cleanupUser(user);

    await test.step('API 11: create account', async () => {
      expect((await api.createAccount(user)).body).toEqual({ responseCode: 201, message: 'User created!' });
    });

    await test.step('API 7: verify login with valid details', async () => {
      expect((await api.verifyLogin(user)).body).toEqual({ responseCode: 200, message: 'User exists!' });
    });

    await test.step('API 14: get user detail by email', async () => {
      const { body } = await api.getUserDetailByEmail(user.email);
      expect(body.responseCode).toBe(200);
      expect(body.user).toMatchObject({
        id: expect.any(Number), name: user.name, email: user.email, title: user.title,
        birth_day: user.birth_date, birth_month: user.birth_month, birth_year: user.birth_year,
        first_name: user.firstname, last_name: user.lastname, company: user.company,
        address1: user.address1, address2: user.address2, country: user.country,
        state: user.state, city: user.city, zipcode: user.zipcode,
      });
      expect(body.user, 'password is never returned').not.toHaveProperty('password');
    });

    await test.step('API 13: update account', async () => {
      const updated = { ...user, city: 'Melbourne', state: 'VIC', zipcode: '3000', company: 'Updated Co' };
      expect((await api.updateAccount(updated)).body).toEqual({ responseCode: 200, message: 'User updated!' });
      const { body } = await api.getUserDetailByEmail(user.email);
      expect(body.user).toMatchObject({ city: 'Melbourne', state: 'VIC', zipcode: '3000', company: 'Updated Co' });
    });

    await test.step('API 12: delete account', async () => {
      expect((await api.deleteAccount(user)).body).toEqual({ responseCode: 200, message: 'Account deleted!' });
    });

    await test.step('deleted account no longer exists', async () => {
      expect((await api.verifyLogin(user)).body).toEqual({ responseCode: 404, message: 'User not found!' });
      expect((await api.getUserDetailByEmail(user.email)).body.responseCode).toBe(404);
    });
  });
});

test.describe('API 11: POST /api/createAccount', () => {
  test('duplicate email is rejected @negative', async ({ api, registeredUser }) => {
    const { body } = await api.createAccount({ ...newUser(), email: registeredUser.email });
    expect(body).toEqual({ responseCode: 400, message: 'Email already exists!' });
  });

  test('missing email is a bad request @negative', async ({ api }) => {
    const { email: _omit, ...withoutEmail } = newUser();
    expect((await api.createAccount(withoutEmail)).body).toEqual({
      responseCode: 400,
      message: 'Bad request, email parameter is missing in POST request.',
    });
  });
});

test.describe('API 7-10: POST /api/verifyLogin', () => {
  test('wrong password: user not found @negative', async ({ api, registeredUser }) => {
    const { body } = await api.verifyLogin({ email: registeredUser.email, password: 'wrong-password' });
    expect(body).toEqual({ responseCode: 404, message: 'User not found!' });
  });

  test('unknown email: user not found @negative', async ({ api }) => {
    const { body } = await api.verifyLogin({ email: newUser().email, password: 'whatever' });
    expect(body).toEqual({ responseCode: 404, message: 'User not found!' });
  });

  for (const [label, form] of [
    ['missing email', { password: 'whatever' }],
    ['missing password', { email: 'someone@example.com' }],
    ['no parameters', {}],
  ] as const) {
    test(`${label} is a bad request @negative`, async ({ api }) => {
      expect((await api.verifyLogin(form)).body).toEqual({
        responseCode: 400,
        message: 'Bad request, email or password parameter is missing in POST request.',
      });
    });
  }

  test('DELETE is not supported @negative', async ({ api }) => {
    expect((await api.call('DELETE', '/api/verifyLogin')).body).toEqual({
      responseCode: 405,
      message: 'This request method is not supported.',
    });
  });

  test('email is matched exactly, not by prefix @boundary', async ({ api, registeredUser }) => {
    const { body } = await api.verifyLogin({ email: `x${registeredUser.email}`, password: registeredUser.password });
    expect(body.responseCode).toBe(404);
  });
});

test.describe('API 13: PUT /api/updateAccount', () => {
  test('wrong password does not update the account @negative', async ({ api, registeredUser }) => {
    const { body } = await api.updateAccount({ ...registeredUser, password: 'wrong-password', city: 'Perth' });
    expect(body).toEqual({ responseCode: 404, message: 'Account not found!' });
    expect((await api.getUserDetailByEmail(registeredUser.email)).body.user).toMatchObject({ city: registeredUser.city });
  });

  test('missing email is a bad request @negative', async ({ api }) => {
    expect((await api.updateAccount({ name: 'x' })).body).toEqual({
      responseCode: 400,
      message: 'Bad request, email parameter is missing in PUT request.',
    });
  });
});

test.describe('API 12: DELETE /api/deleteAccount', () => {
  test('wrong password does not delete the account @negative', async ({ api, registeredUser }) => {
    const { body } = await api.deleteAccount({ email: registeredUser.email, password: 'wrong-password' });
    expect(body).toEqual({ responseCode: 404, message: 'Account not found!' });
    expect((await api.verifyLogin(registeredUser)).body.responseCode, 'account still exists').toBe(200);
  });

  test('missing email is a bad request @negative', async ({ api }) => {
    expect((await api.deleteAccount({})).body).toEqual({
      responseCode: 400,
      message: 'Bad request, email parameter is missing in DELETE request.',
    });
  });
});

test.describe('API 14: GET /api/getUserDetailByEmail', () => {
  test('unknown email: account not found @negative', async ({ api }) => {
    expect((await api.getUserDetailByEmail(newUser().email)).body).toEqual({
      responseCode: 404,
      message: 'Account not found with this email, try another email!',
    });
  });

  test('missing email is a bad request @negative', async ({ api }) => {
    expect((await api.getUserDetailByEmail()).body).toEqual({
      responseCode: 400,
      message: 'Bad request, email parameter is missing in GET request.',
    });
  });
});
