/**
 * tests/api/api_auth.spec.js
 *
 * TC_API_002 — Authentication Responses
 * Application : https://restful-booker.herokuapp.com
 *
 * Steps (mapped 1-to-1 with utility/test_cases/api_test_case.csv):
 *   Step 1 — POST /auth  valid creds         → 200 + token returned
 *   Step 2 — POST /auth  invalid creds       → 200 + 'Bad credentials' in body
 *   Step 3 — PUT  /booking/:id  no auth      → 403 Forbidden
 *   Step 4 — DELETE /booking/:id  no auth    → 403 Forbidden
 *   Step 5 — PUT  /booking/:id  with token   → 200 + updated booking
 *   Step 6 — DELETE /booking/:id with token  → 201 Authorized deletion
 *
 * Fixtures used  (from fixtures/apiFixtures.js):
 *   bookingApi — worker-scoped BookingApiService instance
 *                available in both beforeAll and individual tests.
 */

import { test, expect } from '../../fixtures/apiFixtures.js';
import { createBookingPayload, updatedBookingPayload } from '../../utils/testData.js';

test.describe.serial('TC_API_002 - Authentication Responses', () => {

  /** Shared state — populated during the serial run */
  let authToken;
  let bookingId;

  // ─── Setup: create a fresh booking as mutation/delete target ─────────────
  test.beforeAll(async ({ bookingApi }) => {
    const res = await bookingApi.createBooking(createBookingPayload());

    expect(res.status(), 'Pre-condition: booking creation should return 200').toBe(200);

    const body = await res.json();
    bookingId = body.bookingid;
  });

  // ─── Step 1: Valid credentials → token returned ──────────────────────────
  test('Step 1 - POST /auth: Valid credentials return a token', async ({ bookingApi }) => {
    const response = await bookingApi.createToken('admin', 'password123');

    expect(response.status(), 'POST /auth with valid creds should return 200').toBe(200);

    const body = await response.json();
    expect(body.token, 'Response body must contain a token').toBeDefined();
    expect(typeof body.token).toBe('string');
    expect(body.token.length, 'Token must be non-empty').toBeGreaterThan(0);

    // Capture for use in Steps 5 & 6
    authToken = body.token;
  });

  // ─── Step 2: Invalid credentials → 'Bad credentials' ────────────────────
  test('Step 2 - POST /auth: Invalid credentials return Bad credentials', async ({ bookingApi }) => {
    const response = await bookingApi.createToken('invalid_user', 'wrongpassword');

    // The API always returns HTTP 200; error is communicated in the body
    expect(response.status(), 'POST /auth always returns 200').toBe(200);

    const body = await response.json();
    expect(body.reason, 'Body should contain a reason key on failure').toBeDefined();
    expect(body.reason).toBe('Bad credentials');
    expect(body.token, 'No token should be present on failed auth').toBeUndefined();
  });

  // ─── Step 3: PUT without auth → 403 Forbidden ────────────────────────────
  test('Step 3 - PUT /booking/:id without auth: Returns 403 Forbidden', async ({ bookingApi }) => {
    const response = await bookingApi.updateBookingNoAuth(bookingId, updatedBookingPayload());

    expect(
      response.status(),
      'Unauthenticated PUT should be rejected with 403'
    ).toBe(403);
  });

  // ─── Step 4: DELETE without auth → 403 Forbidden ─────────────────────────
  test('Step 4 - DELETE /booking/:id without auth: Returns 403 Forbidden', async ({ bookingApi }) => {
    const response = await bookingApi.deleteBookingNoAuth(bookingId);

    expect(
      response.status(),
      'Unauthenticated DELETE should be rejected with 403'
    ).toBe(403);
  });

  // ─── Step 5: PUT with valid token → 200 + updated data ───────────────────
  test('Step 5 - PUT /booking/:id with valid token: Booking updated', async ({ bookingApi }) => {
    const updated = updatedBookingPayload();

    const response = await bookingApi.updateBooking(bookingId, authToken, updated);

    expect(response.status(), 'Authorized PUT should return 200').toBe(200);

    const body = await response.json();
    expect(body.firstname).toBe(updated.firstname);
    expect(body.lastname).toBe(updated.lastname);
    expect(body.totalprice).toBe(updated.totalprice);
    expect(body.depositpaid).toBe(updated.depositpaid);
    expect(body.bookingdates.checkin).toBe(updated.bookingdates.checkin);
    expect(body.bookingdates.checkout).toBe(updated.bookingdates.checkout);
    expect(body.additionalneeds).toBe(updated.additionalneeds);
  });

  // ─── Step 6: DELETE with valid token → 201 ───────────────────────────────
  test('Step 6 - DELETE /booking/:id with valid token: Booking deleted', async ({ bookingApi }) => {
    const response = await bookingApi.deleteBooking(bookingId, authToken);

    // Restful-Booker returns 201 (not 204) on successful delete
    expect(response.status(), 'Authorized DELETE should return 201').toBe(201);
  });

});
