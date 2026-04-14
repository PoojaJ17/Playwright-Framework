/**
 * fixtures/apiFixtures.js
 * Shared fixtures for API tests.
 *
 * Provides:
 * - `bookingApi`: API service wrapper
 * - `authToken`: token created once per worker
 * - `managedBooking`: booking resource with automatic cleanup
 */

import { test as base, expect } from '@playwright/test';
import { BookingApiService } from '../utils/bookingApiService.js';
import { authCredentials, createBookingPayload } from '../utils/testData.js';
import { assertCreateBookingSchema } from '../utils/apiSchemas.js';

export const test = base.extend({
  /**
    * Create one API client per worker.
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
    * Get a reusable auth token per worker.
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
    * Create a booking for one test and clean it up automatically.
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

    // Cleanup and verify that the record is gone.
    if (!deletedByTest) {
      const deleteResponse = await bookingApi.deleteBooking(bookingId, authToken);
      bookingApi.assertStatus(deleteResponse, 201, 'fixture cleanup delete booking');
    }

    const verifyDeleted = await bookingApi.getBooking(bookingId);
    bookingApi.assertStatus(verifyDeleted, 404, 'fixture cleanup validation get deleted booking');
  },
});

export { expect };

