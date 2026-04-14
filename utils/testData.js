/**
 * utils/testData.js
 * Centralised test-data factories.
 *
 * Keeping data out of spec files makes payloads reusable and easy to update
 * without touching test logic.
 */

const DEFAULT_AUTH = Object.freeze({
  username: 'admin',
  password: 'password123',
});

const DEFAULT_INVALID_AUTH = Object.freeze({
  username: 'invalid_user',
  password: 'wrongpassword',
});

const DEFAULT_BOOKING = Object.freeze({
  firstname: 'Jim',
  lastname: 'Brown',
  totalprice: 111,
  depositpaid: true,
  bookingdates: {
    checkin: '2025-01-01',
    checkout: '2025-01-07',
  },
  additionalneeds: 'Breakfast',
});

// ─── API credentials ─────────────────────────────────────────────────────────

/**
 * Valid credentials for POST /auth on Restful-Booker.
 * @returns {{ username: string, password: string }}
 */
export function authCredentials() {
  return { ...DEFAULT_AUTH };
}

/**
 * Invalid credentials used to test the 'Bad credentials' response.
 * @returns {{ username: string, password: string }}
 */
export function invalidCredentials() {
  return { ...DEFAULT_INVALID_AUTH };
}

/**
 * Build booking payload from defaults + overrides.
 * This keeps payload creation consistent across tests and avoids duplication.
 *
 * @param {Partial<{
 *   firstname: string,
 *   lastname: string,
 *   totalprice: number,
 *   depositpaid: boolean,
 *   bookingdates: { checkin: string, checkout: string },
 *   additionalneeds: string
 * }>} [overrides]
 * @returns {object}
 */
export function buildBookingPayload(overrides = {}) {
  return {
    ...DEFAULT_BOOKING,
    ...overrides,
    bookingdates: {
      ...DEFAULT_BOOKING.bookingdates,
      ...(overrides.bookingdates || {}),
    },
  };
}

// ─── Booking payloads ─────────────────────────────────────────────────────────

/**
 * Initial booking payload — used in the CREATE step.
 * @returns {object}
 */
export function createBookingPayload() {
  return buildBookingPayload();
}

/**
 * Full replacement payload — used in the PUT (full update) step.
 * @returns {object}
 */
export function updatedBookingPayload() {
  return buildBookingPayload({
    firstname: 'James',
    totalprice: 200,
    depositpaid: false,
    bookingdates: {
      checkin: '2025-02-01',
      checkout: '2025-02-07',
    },
    additionalneeds: 'Lunch',
  });
}

/**
 * Partial payload — used in the PATCH step.
 * @returns {object}
 */
export function partialUpdatePayload() {
  return {
    firstname: 'Bobby',
    lastname: 'Brown',
  };
}
