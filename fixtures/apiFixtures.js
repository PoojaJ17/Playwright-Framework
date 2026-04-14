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
import { authCredentials, createBookingPayload } from '../utils/testData.js';
import { assertCreateBookingSchema } from '../utils/apiSchemas.js';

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

  /**
   * Test-scoped managed booking resource.
   *
   * - Creates a fresh booking before each test using this fixture
   * - Provides helper to mark explicit deletion when test deletes it itself
   * - Ensures cleanup in teardown
   * - Validates cleanup by asserting GET /booking/:id returns 404 after deletion
   */
  managedBooking: async ({ bookingApi, authToken }, use) => {
    const createPayload = createBookingPayload();
    const createResponse = await bookingApi.createBooking(createPayload);
    const createBody = await bookingApi.parseJson(createResponse, 200, 'fixture create booking');
    assertCreateBookingSchema(createBody);

    const bookingId = createBody.bookingid;
    let deletedByTest = false;

    const resource = {
      bookingId,
      authToken,
      createPayload,
      markDeleted: () => {
        deletedByTest = true;
      },
    };

    await use(resource);

    // Cleanup + validation (resource leak protection)
    if (!deletedByTest) {
      const deleteResponse = await bookingApi.deleteBooking(bookingId, authToken);
      bookingApi.assertStatus(deleteResponse, 201, 'fixture cleanup delete booking');
    }

    const verifyDeleted = await bookingApi.getBooking(bookingId);
    bookingApi.assertStatus(verifyDeleted, 404, 'fixture cleanup validation get deleted booking');
  },
});

export { expect };

