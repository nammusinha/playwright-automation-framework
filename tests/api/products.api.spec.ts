import { test, expect } from '../../fixtures';

/**
 * https://automationexercise.com/api_list, APIs 1-6.
 * Note: the API always returns HTTP 200; the outcome is in the body's `responseCode`.
 */
const NOT_SUPPORTED = { responseCode: 405, message: 'This request method is not supported.' };

test.describe('API 1-2: /api/productsList', () => {
  test('GET returns every product with a valid structure @smoke', async ({ api }) => {
    const { status, body } = await api.productsList();
    expect(status).toBe(200);
    expect(body.responseCode).toBe(200);
    expect(body.products.length).toBeGreaterThan(0);

    for (const p of body.products) {
      expect(p, `product ${p.id}`).toEqual({
        id: expect.any(Number),
        name: expect.any(String),
        price: expect.stringMatching(/^Rs\. \d+$/),
        brand: expect.any(String),
        category: { usertype: { usertype: expect.any(String) }, category: expect.any(String) },
      });
    }
    const ids = body.products.map((p) => p.id);
    expect(new Set(ids).size, 'product ids are unique').toBe(ids.length);
  });

  test('POST is not supported @negative', async ({ api }) => {
    expect((await api.call('POST', '/api/productsList')).body).toEqual(NOT_SUPPORTED);
  });

  for (const method of ['PUT', 'DELETE'] as const) {
    test(`${method} is not supported @negative`, async ({ api }) => {
      expect((await api.call(method, '/api/productsList')).body).toEqual(NOT_SUPPORTED);
    });
  }
});

test.describe('API 3-4: /api/brandsList', () => {
  test('GET returns every brand @smoke', async ({ api }) => {
    const { body } = await api.brandsList();
    expect(body.responseCode).toBe(200);
    expect(body.brands.length).toBeGreaterThan(0);
    for (const b of body.brands) expect(b).toEqual({ id: expect.any(Number), brand: expect.any(String) });
  });

  test('every product brand is in the brand list', async ({ api }) => {
    const brands = new Set((await api.brandsList()).body.brands.map((b) => b.brand));
    const missing = (await api.productsList()).body.products.filter((p) => !brands.has(p.brand));
    expect(missing.map((p) => `${p.id}:${p.brand}`)).toEqual([]);
  });

  test('PUT is not supported @negative', async ({ api }) => {
    expect((await api.call('PUT', '/api/brandsList')).body).toEqual(NOT_SUPPORTED);
  });
});

test.describe('API 5-6: /api/searchProduct', () => {
  test('search returns only matching products @smoke', async ({ api }) => {
    const { body } = await api.searchProduct('top');
    expect(body.responseCode).toBe(200);
    expect(body.products.length).toBeGreaterThan(0);
    for (const p of body.products) {
      // The search matches the name or the category ("Tops & Shirts").
      expect(`${p.name} ${p.category.category}`.toLowerCase(), `product ${p.id}`).toContain('top');
    }
  });

  test('search results are a subset of the product list', async ({ api }) => {
    const all = new Set((await api.productsList()).body.products.map((p) => p.id));
    const found = (await api.searchProduct('jean')).body.products;
    expect(found.length).toBeGreaterThan(0);
    expect(found.filter((p) => !all.has(p.id))).toEqual([]);
  });

  test('search is case-insensitive', async ({ api }) => {
    const ids = async (term: string) => (await api.searchProduct(term)).body.products.map((p) => p.id).sort();
    expect(await ids('TOP')).toEqual(await ids('top'));
  });

  test('search with no match returns an empty list @negative', async ({ api }) => {
    expect((await api.searchProduct('zzqqxx-no-such-product')).body).toEqual({ responseCode: 200, products: [] });
  });

  test('search without the search_product parameter is a bad request @negative', async ({ api }) => {
    expect((await api.searchProduct()).body).toEqual({
      responseCode: 400,
      message: 'Bad request, search_product parameter is missing in POST request.',
    });
  });

  test('GET is not supported @negative', async ({ api }) => {
    const { body } = await api.call('GET', '/api/searchProduct');
    expect(body.responseCode).toBe(405);
  });

  test('a single character still searches @boundary', async ({ api }) => {
    const { body } = await api.searchProduct('a');
    expect(body.responseCode).toBe(200);
    expect(body.products.length).toBeGreaterThan(0);
  });

  test('a very long search term returns no products, not an error @boundary', async ({ api }) => {
    expect((await api.searchProduct('x'.repeat(2000))).body).toEqual({ responseCode: 200, products: [] });
  });
});
