import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { User } from '../utils/test-data';

/**
 * Body returned by every endpoint. The API always answers HTTP 200 with
 * Content-Type text/html; the real outcome is in `responseCode`.
 */
export interface ApiBody {
  responseCode: number;
  message?: string;
  [key: string]: unknown;
}

export interface Product {
  id: number;
  name: string;
  price: string;
  brand: string;
  category: { usertype: { usertype: string }; category: string };
}

export interface ApiResult<T extends ApiBody = ApiBody> {
  response: APIResponse;
  status: number;
  body: T;
}

/** Thin client for https://automationexercise.com/api_list */
export class AutomationExerciseApi {
  constructor(private readonly request: APIRequestContext) {}

  async call<T extends ApiBody = ApiBody>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
    path: string,
    options: { form?: Record<string, string>; params?: Record<string, string> } = {},
  ): Promise<ApiResult<T>> {
    const response = await this.request.fetch(path, { method, form: options.form, params: options.params });
    const text = await response.text();
    let body: T;
    try {
      body = JSON.parse(text) as T;
    } catch {
      throw new Error(`${method} ${path}: response is not JSON (HTTP ${response.status()}):\n${text.slice(0, 500)}`);
    }
    return { response, status: response.status(), body };
  }

  productsList() { return this.call<ApiBody & { products: Product[] }>('GET', '/api/productsList'); }
  brandsList() { return this.call<ApiBody & { brands: { id: number; brand: string }[] }>('GET', '/api/brandsList'); }
  searchProduct(term?: string) {
    return this.call<ApiBody & { products: Product[] }>('POST', '/api/searchProduct', {
      form: term === undefined ? {} : { search_product: term },
    });
  }
  verifyLogin(form: { email?: string; password?: string }) {
    return this.call('POST', '/api/verifyLogin', { form: clean(form) });
  }
  createAccount(user: Partial<User>) { return this.call('POST', '/api/createAccount', { form: clean(user) }); }
  updateAccount(user: Partial<User>) { return this.call('PUT', '/api/updateAccount', { form: clean(user) }); }
  deleteAccount(form: { email?: string; password?: string }) {
    return this.call('DELETE', '/api/deleteAccount', { form: clean(form) });
  }
  getUserDetailByEmail(email?: string) {
    return this.call<ApiBody & { user: Record<string, unknown> }>('GET', '/api/getUserDetailByEmail', {
      params: email === undefined ? {} : { email },
    });
  }
}

function clean(values: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined)) as Record<string, string>;
}
