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
import {
  assertBookingSchema,
  assertCreateBookingSchema,
  assertBookingListSchema,
} from '../../utils/apiSchemas.js';

test.describe('TC_API_001 - CRUD Operations on Booking', () => {

  // ─── Step 1: Create booking ──────────────────────────────────────────────
  test('Step 1 - POST /booking: Create a new booking', async ({ bookingApi, authToken }) => {
    const payload = createBookingPayload();

    const response = await bookingApi.createBooking(payload);

    const body = await bookingApi.parseJson(response, 200, 'create booking');
    assertCreateBookingSchema(body);
    expect(body.booking).toMatchObject({
      firstname: payload.firstname,
      lastname: payload.lastname,
      totalprice: payload.totalprice,
      depositpaid: payload.depositpaid,
      additionalneeds: payload.additionalneeds,
    });

    // Explicit cleanup for this test (fixture not used here)
    const deleteResponse = await bookingApi.deleteBooking(body.bookingid, authToken);
    bookingApi.assertStatus(deleteResponse, 201, 'cleanup after step 1');
  });

  // ─── Step 2: List all bookings ───────────────────────────────────────────
  test('Step 2 - GET /booking: Booking ID present in list', async ({ bookingApi, managedBooking }) => {
    const response = await bookingApi.getAllBookings();

    const body = await bookingApi.parseJson(response, 200, 'list bookings');
    assertBookingListSchema(body);

    const ids = body.map((b) => b.bookingid);
    expect(ids, `bookingid ${managedBooking.bookingId} should be in the list`).toContain(managedBooking.bookingId);
  });

  // ─── Step 3: Read single booking ────────────────────────────────────────
  test('Step 3 - GET /booking/:id: Booking details match created data', async ({ bookingApi, managedBooking }) => {
    const response = await bookingApi.getBooking(managedBooking.bookingId);

    const body = await bookingApi.parseJson(response, 200, 'get booking by id');
    assertBookingSchema(body);
    expect(body).toMatchObject(managedBooking.createPayload);
  });

  // ─── Step 4: Full update (PUT) ───────────────────────────────────────────
  test('Step 4 - PUT /booking/:id: All fields updated', async ({ bookingApi, managedBooking }) => {
    const updated = updatedBookingPayload();

    const response = await bookingApi.updateBooking(managedBooking.bookingId, managedBooking.authToken, updated);

    const body = await bookingApi.parseJson(response, 200, 'put booking');
    assertBookingSchema(body);
    expect(body).toMatchObject(updated);
  });

  // ─── Step 5: Partial update (PATCH) ─────────────────────────────────────
  test('Step 5 - PATCH /booking/:id: Only patched fields updated', async ({ bookingApi, managedBooking }) => {
    const partial = partialUpdatePayload();
    const unchanged = updatedBookingPayload(); // fields set by Step 4's PUT

    // prepare initial state for deterministic partial update validation
    const putResponse = await bookingApi.updateBooking(
      managedBooking.bookingId,
      managedBooking.authToken,
      unchanged
    );
    bookingApi.assertStatus(putResponse, 200, 'precondition put for patch');

    const response = await bookingApi.partialUpdateBooking(
      managedBooking.bookingId,
      managedBooking.authToken,
      partial
    );

    const body = await bookingApi.parseJson(response, 200, 'patch booking');
    assertBookingSchema(body);
    // Patched fields
    expect(body).toMatchObject(partial);
    // Unchanged fields — still hold values from Step 4
    expect(body).toMatchObject({
      totalprice: unchanged.totalprice,
      depositpaid: unchanged.depositpaid,
      bookingdates: unchanged.bookingdates,
      additionalneeds: unchanged.additionalneeds,
    });
  });

  // ─── Step 6: Delete booking ──────────────────────────────────────────────
  test('Step 6 - DELETE /booking/:id: Booking deleted', async ({ bookingApi, managedBooking }) => {
    const response = await bookingApi.deleteBooking(managedBooking.bookingId, managedBooking.authToken);

    // Restful-Booker returns 201 (not 204) on successful delete
    bookingApi.assertStatus(response, 201, 'delete booking');
    managedBooking.markDeleted();
  });

  // ─── Step 7: Verify booking no longer exists ─────────────────────────────
  test('Step 7 - GET /booking/:id: Returns 404 after deletion', async ({ bookingApi, managedBooking }) => {
    const deleteResponse = await bookingApi.deleteBooking(managedBooking.bookingId, managedBooking.authToken);
    bookingApi.assertStatus(deleteResponse, 201, 'precondition delete booking for step 7');
    managedBooking.markDeleted();

    const response = await bookingApi.getBooking(managedBooking.bookingId);

    bookingApi.assertStatus(response, 404, 'get deleted booking');
  });

});
