/**
 * tests/api/api_crud.spec.js
 *
 * TC_API_001 — CRUD Operations on Booking
 * Application : https://restful-booker.herokuapp.com
 *
 * Steps (mapped 1-to-1 with utility/test_cases/api_test_case.csv):
 *   Step 1 — POST /booking        → create booking, capture bookingid
 *   Step 2 — GET  /booking        → list bookings, verify bookingid present
 *   Step 3 — GET  /booking/:id    → read booking, assert original data
 *   Step 4 — PUT  /booking/:id    → full update, assert all fields changed
 *   Step 5 — PATCH /booking/:id   → partial update, assert only patched fields
 *   Step 6 — DELETE /booking/:id  → delete, expect 201
 *   Step 7 — GET  /booking/:id    → confirm 404 after delete
 *
 * Fixtures used  (from fixtures/apiFixtures.js):
 *   bookingApi — worker-scoped BookingApiService instance
 *                available in both beforeAll and individual tests.
 */

import { test, expect } from '../../fixtures/apiFixtures.js';
import {
  createBookingPayload,
  updatedBookingPayload,
  partialUpdatePayload,
} from '../../utils/testData.js';

test.describe.serial('TC_API_001 - CRUD Operations on Booking', () => {

  /** Shared state — populated during the serial run */
  let bookingId;
  let authToken;

  // ─── Setup: obtain auth token once for all mutation steps ────────────────
  test.beforeAll(async ({ bookingApi }) => {
    const response = await bookingApi.createToken('admin', 'password123');

    expect(response.status(), 'Auth token request should return 200').toBe(200);

    const body = await response.json();
    expect(body.token, 'Token must be present and non-empty').toBeTruthy();

    authToken = body.token;
  });

  // ─── Step 1: Create booking ──────────────────────────────────────────────
  test('Step 1 - POST /booking: Create a new booking', async ({ bookingApi }) => {
    const payload = createBookingPayload();

    const response = await bookingApi.createBooking(payload);

    expect(response.status(), 'Create booking should return 200').toBe(200);

    const body = await response.json();
    expect(body.bookingid, 'Response must contain a bookingid').toBeDefined();
    expect(typeof body.bookingid, 'bookingid must be a number').toBe('number');
    expect(body.booking.firstname).toBe(payload.firstname);
    expect(body.booking.lastname).toBe(payload.lastname);
    expect(body.booking.totalprice).toBe(payload.totalprice);
    expect(body.booking.depositpaid).toBe(payload.depositpaid);
    expect(body.booking.additionalneeds).toBe(payload.additionalneeds);

    bookingId = body.bookingid;
  });

  // ─── Step 2: List all bookings ───────────────────────────────────────────
  test('Step 2 - GET /booking: Booking ID present in list', async ({ bookingApi }) => {
    const response = await bookingApi.getAllBookings();

    expect(response.status(), 'List bookings should return 200').toBe(200);

    const body = await response.json();
    expect(Array.isArray(body), 'Response body should be an array').toBe(true);

    const ids = body.map((b) => b.bookingid);
    expect(ids, `bookingid ${bookingId} should be in the list`).toContain(bookingId);
  });

  // ─── Step 3: Read single booking ────────────────────────────────────────
  test('Step 3 - GET /booking/:id: Booking details match created data', async ({ bookingApi }) => {
    const original = createBookingPayload();

    const response = await bookingApi.getBooking(bookingId);

    expect(response.status(), 'Get booking should return 200').toBe(200);

    const body = await response.json();
    expect(body.firstname).toBe(original.firstname);
    expect(body.lastname).toBe(original.lastname);
    expect(body.totalprice).toBe(original.totalprice);
    expect(body.depositpaid).toBe(original.depositpaid);
    expect(body.bookingdates.checkin).toBe(original.bookingdates.checkin);
    expect(body.bookingdates.checkout).toBe(original.bookingdates.checkout);
    expect(body.additionalneeds).toBe(original.additionalneeds);
  });

  // ─── Step 4: Full update (PUT) ───────────────────────────────────────────
  test('Step 4 - PUT /booking/:id: All fields updated', async ({ bookingApi }) => {
    const updated = updatedBookingPayload();

    const response = await bookingApi.updateBooking(bookingId, authToken, updated);

    expect(response.status(), 'Full update should return 200').toBe(200);

    const body = await response.json();
    expect(body.firstname).toBe(updated.firstname);
    expect(body.lastname).toBe(updated.lastname);
    expect(body.totalprice).toBe(updated.totalprice);
    expect(body.depositpaid).toBe(updated.depositpaid);
    expect(body.bookingdates.checkin).toBe(updated.bookingdates.checkin);
    expect(body.bookingdates.checkout).toBe(updated.bookingdates.checkout);
    expect(body.additionalneeds).toBe(updated.additionalneeds);
  });

  // ─── Step 5: Partial update (PATCH) ─────────────────────────────────────
  test('Step 5 - PATCH /booking/:id: Only patched fields updated', async ({ bookingApi }) => {
    const partial = partialUpdatePayload();
    const unchanged = updatedBookingPayload(); // fields set by Step 4's PUT

    const response = await bookingApi.partialUpdateBooking(bookingId, authToken, partial);

    expect(response.status(), 'Partial update should return 200').toBe(200);

    const body = await response.json();
    // Patched fields
    expect(body.firstname).toBe(partial.firstname);
    expect(body.lastname).toBe(partial.lastname);
    // Unchanged fields — still hold values from Step 4
    expect(body.totalprice).toBe(unchanged.totalprice);
    expect(body.depositpaid).toBe(unchanged.depositpaid);
    expect(body.bookingdates.checkin).toBe(unchanged.bookingdates.checkin);
    expect(body.bookingdates.checkout).toBe(unchanged.bookingdates.checkout);
  });

  // ─── Step 6: Delete booking ──────────────────────────────────────────────
  test('Step 6 - DELETE /booking/:id: Booking deleted', async ({ bookingApi }) => {
    const response = await bookingApi.deleteBooking(bookingId, authToken);

    // Restful-Booker returns 201 (not 204) on successful delete
    expect(response.status(), 'Delete should return 201').toBe(201);
  });

  // ─── Step 7: Verify booking no longer exists ─────────────────────────────
  test('Step 7 - GET /booking/:id: Returns 404 after deletion', async ({ bookingApi }) => {
    const response = await bookingApi.getBooking(bookingId);

    expect(response.status(), 'Deleted booking should return 404').toBe(404);
  });

});
