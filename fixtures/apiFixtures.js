/**
 * fixtures/apiFixtures.js
 * Custom Playwright test fixture for API tests.
 *
 * Fixtures (all worker-scoped for serial-suite compatibility):
 *   bookingApi — BookingApiService instance wrapping a dedicated APIRequestContext
 *   authToken  — valid Restful-Booker session token; acquired once per worker
 *                so serial test suites that need auth don't re-authenticate
 *                on every individual test.
 *
 * Worker-scope is required because the built-in `request` fixture is
 * test-scoped and cannot be a dependency of a worker-scoped fixture.
 * Instead we use `playwright.request.newContext()` which is worker-safe.
 *
 * Usage:
 *   import { test, expect } from '../../fixtures/apiFixtures.js';
 *
 *   test('my test', async ({ bookingApi, authToken }) => { ... });
 *   test.beforeAll(async ({ bookingApi }) => { ... });
 */

import { test as base, expect } from '@playwright/test';
import { BookingApiService } from '../utils/bookingApiService.js';
import { authCredentials } from '../utils/testData.js';

export const test = base.extend({
  /**
   * Worker-scoped BookingApiService.
   * Creates and disposes its own APIRequestContext around each worker.
   */
  bookingApi: [
    async ({ playwright }, use) => {
      const apiContext = await playwright.request.newContext();
      await use(new BookingApiService(apiContext));
      await apiContext.dispose();
    },
    { scope: 'worker' },
  ],

  /**
   * Worker-scoped auth token.
   * Calls POST /auth once per worker and provides the token string.
   * Tests that do not need auth simply omit this fixture — no overhead.
   */
  authToken: [
    async ({ bookingApi }, use) => {
      const { username, password } = authCredentials();
      const response = await bookingApi.createToken(username, password);

      expect(response.status(), 'Auth pre-condition: POST /auth should return 200').toBe(200);

      const body = await response.json();
      expect(body.token, 'Auth pre-condition: token must be present').toBeTruthy();

      await use(body.token);
    },
    { scope: 'worker' },
  ],
});

export { expect };

