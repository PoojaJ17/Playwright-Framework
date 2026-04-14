/**
 * utils/apiSchemas.js
 * Response-schema validation helpers for API tests.
 *
 * Why no external schema library?
 *  - Zero extra dependencies (Playwright is the only devDep needed)
 *  - Schema rules read like documentation — easy to update
 *  - Errors include the field name and received value for fast debugging
 *
 * Usage:
 *   import { assertBookingSchema, assertTokenSchema, assertBookingListSchema }
 *     from '../../utils/apiSchemas.js';
 *
 *   const body = await response.json();
 *   assertBookingSchema(body);          // throws on any violation
 */

// ─── Primitive checkers ───────────────────────────────────────────────────────

/**
 * Assert a value is a non-empty string.
 * @param {*}      value
 * @param {string} field  - Field name used in error messages
 */
function assertString(value, field) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Schema violation: "${field}" must be a non-empty string. Got: ${JSON.stringify(value)}`);
  }
}

/**
 * Assert a value is a finite number.
 * @param {*}      value
 * @param {string} field
 */
function assertNumber(value, field) {
  if (typeof value !== 'number' || !isFinite(value)) {
    throw new Error(`Schema violation: "${field}" must be a finite number. Got: ${JSON.stringify(value)}`);
  }
}

/**
 * Assert a value is strictly boolean.
 * @param {*}      value
 * @param {string} field
 */
function assertBoolean(value, field) {
  if (typeof value !== 'boolean') {
    throw new Error(`Schema violation: "${field}" must be a boolean. Got: ${JSON.stringify(value)}`);
  }
}

/**
 * Assert a value is a date string matching YYYY-MM-DD.
 * @param {*}      value
 * @param {string} field
 */
function assertDateString(value, field) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`Schema violation: "${field}" must be a date string (YYYY-MM-DD). Got: ${JSON.stringify(value)}`);
  }
}

/**
 * Assert a value is a non-null object.
 * @param {*}      value
 * @param {string} field
 */
function assertObject(value, field) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Schema violation: "${field}" must be a plain object. Got: ${JSON.stringify(value)}`);
  }
}

/**
 * Assert a value is an array.
 * @param {*}      value
 * @param {string} field
 */
function assertArray(value, field) {
  if (!Array.isArray(value)) {
    throw new Error(`Schema violation: "${field}" must be an array. Got: ${JSON.stringify(value)}`);
  }
}

// ─── Domain schemas ───────────────────────────────────────────────────────────

/**
 * Validate the body returned by GET /booking/:id or PUT/PATCH /booking/:id.
 *
 * Expected shape:
 * {
 *   firstname: string,
 *   lastname:  string,
 *   totalprice: number,
 *   depositpaid: boolean,
 *   bookingdates: { checkin: "YYYY-MM-DD", checkout: "YYYY-MM-DD" },
 *   additionalneeds?: string
 * }
 *
 * @param {object} body - Parsed response body
 */
export function assertBookingSchema(body) {
  assertObject(body, 'booking body');
  assertString(body.firstname,   'firstname');
  assertString(body.lastname,    'lastname');
  assertNumber(body.totalprice,  'totalprice');
  assertBoolean(body.depositpaid, 'depositpaid');
  assertObject(body.bookingdates, 'bookingdates');
  assertDateString(body.bookingdates.checkin,  'bookingdates.checkin');
  assertDateString(body.bookingdates.checkout, 'bookingdates.checkout');
  // additionalneeds is optional but must be a string when present
  if (body.additionalneeds !== undefined && body.additionalneeds !== null) {
    assertString(body.additionalneeds, 'additionalneeds');
  }
}

/**
 * Validate the body returned by POST /booking.
 *
 * Expected shape:
 * {
 *   bookingid: number,
 *   booking: { ...BookingSchema }
 * }
 *
 * @param {object} body - Parsed response body
 */
export function assertCreateBookingSchema(body) {
  assertObject(body, 'create booking response');
  assertNumber(body.bookingid, 'bookingid');
  assertObject(body.booking,   'booking');
  assertBookingSchema(body.booking);
}

/**
 * Validate the body returned by GET /booking (list of IDs).
 *
 * Expected shape: Array<{ bookingid: number }>
 *
 * @param {*} body - Parsed response body
 */
export function assertBookingListSchema(body) {
  assertArray(body, 'booking list');
  if (body.length > 0) {
    // Spot-check first item
    assertObject(body[0], 'booking list item');
    assertNumber(body[0].bookingid, 'booking list item.bookingid');
  }
}

/**
 * Validate a successful auth token response.
 *
 * Expected shape: { token: string }
 *
 * @param {object} body - Parsed response body
 */
export function assertTokenSchema(body) {
  assertObject(body, 'auth token response');
  assertString(body.token, 'token');
}

/**
 * Validate a failed auth response.
 *
 * Expected shape: { reason: "Bad credentials" }
 *
 * @param {object} body - Parsed response body
 */
export function assertBadCredentialsSchema(body) {
  assertObject(body, 'bad credentials response');
  assertString(body.reason, 'reason');
  if (body.reason !== 'Bad credentials') {
    throw new Error(`Schema violation: "reason" must be "Bad credentials". Got: "${body.reason}"`);
  }
  if (body.token !== undefined) {
    throw new Error(`Schema violation: "token" must not be present on failed auth. Got: ${JSON.stringify(body.token)}`);
  }
}
