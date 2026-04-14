/**
 * utils/bookingApiService.js
 * Service layer for the Restful-Booker API.
 *
 * Design principles:
 *  - Every HTTP call is wrapped in a named method (mirrors page-object pattern)
 *  - Raw APIResponse is returned so callers own status + schema assertions
 *  - assertStatus / parseJson helpers centralise the most common checks
 *  - baseURL is sourced from config/environment.js — single source of truth
 */

import { expect } from '@playwright/test';
import { apiBaseURL } from '../config/environment.js';

export class BookingApiService {
  /**
   * @param {import('@playwright/test').APIRequestContext} request
   */
  constructor(request) {
    this.request = request;
    this.baseURL  = apiBaseURL;
  }

  // ─── Response helpers ─────────────────────────────────────────────────────

  /**
   * Assert the HTTP status code of a response with a descriptive message.
   * @param {import('@playwright/test').APIResponse} response
   * @param {number} expectedStatus
   * @param {string} [context=''] - Added to the error message for quick triage
   */
  assertStatus(response, expectedStatus, context = '') {
    const msg = context
      ? `[${context}] expected HTTP ${expectedStatus}`
      : `Expected HTTP ${expectedStatus}`;
    expect(response.status(), msg).toBe(expectedStatus);
  }

  /**
   * Parse the JSON body of a response, asserting the status first.
   * @param {import('@playwright/test').APIResponse} response
   * @param {number} [expectedStatus=200]
   * @param {string} [context='']
   * @returns {Promise<object>}
   */
  async parseJson(response, expectedStatus = 200, context = '') {
    this.assertStatus(response, expectedStatus, context);
    return response.json();
  }

  // ─── Auth ─────────────────────────────────────────────────────────────────

  /**
   * POST /auth — obtain a session token.
   * NOTE: the endpoint always returns HTTP 200;
   *       check body.token (success) vs body.reason (failure).
   * @param {string} username
   * @param {string} password
   * @returns {Promise<import('@playwright/test').APIResponse>}
   */
  async createToken(username, password) {
    return this.request.post(`${this.baseURL}/auth`, {
      headers: { 'Content-Type': 'application/json' },
      data: { username, password },
    });
  }

  // ─── Booking CRUD ──────────────────────────────────────────────────────────

  /**
   * POST /booking — create a new booking.
   * @param {object} payload
   * @returns {Promise<import('@playwright/test').APIResponse>}
   */
  async createBooking(payload) {
    return this.request.post(`${this.baseURL}/booking`, {
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      data: payload,
    });
  }

  /**
   * GET /booking — list all booking IDs.
   * @returns {Promise<import('@playwright/test').APIResponse>}
   */
  async getAllBookings() {
    return this.request.get(`${this.baseURL}/booking`, {
      headers: { Accept: 'application/json' },
    });
  }

  /**
   * GET /booking/:id — retrieve a single booking.
   * @param {number} id
   * @returns {Promise<import('@playwright/test').APIResponse>}
   */
  async getBooking(id) {
    return this.request.get(`${this.baseURL}/booking/${id}`, {
      headers: { Accept: 'application/json' },
    });
  }

  /**
   * PUT /booking/:id — full replacement (requires auth cookie).
   * @param {number} id
   * @param {string} token
   * @param {object} payload
   * @returns {Promise<import('@playwright/test').APIResponse>}
   */
  async updateBooking(id, token, payload) {
    return this.request.put(`${this.baseURL}/booking/${id}`, {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Cookie: `token=${token}`,
      },
      data: payload,
    });
  }

  /**
   * PATCH /booking/:id — partial update (requires auth cookie).
   * @param {number} id
   * @param {string} token
   * @param {object} partial
   * @returns {Promise<import('@playwright/test').APIResponse>}
   */
  async partialUpdateBooking(id, token, partial) {
    return this.request.patch(`${this.baseURL}/booking/${id}`, {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Cookie: `token=${token}`,
      },
      data: partial,
    });
  }

  /**
   * DELETE /booking/:id — remove a booking (requires auth cookie).
   * NOTE: Restful-Booker returns 201 (not 204) on successful delete.
   * @param {number} id
   * @param {string} token
   * @returns {Promise<import('@playwright/test').APIResponse>}
   */
  async deleteBooking(id, token) {
    return this.request.delete(`${this.baseURL}/booking/${id}`, {
      headers: {
        'Content-Type': 'application/json',
        Cookie: `token=${token}`,
      },
    });
  }

  // ─── Unauthenticated variants (used by auth-rejection tests) ──────────────

  /**
   * PUT /booking/:id WITHOUT any auth header.
   * Expected to return 403 in TC_API_002 step 3.
   * @param {number} id
   * @param {object} payload
   * @returns {Promise<import('@playwright/test').APIResponse>}
   */
  async updateBookingNoAuth(id, payload) {
    return this.request.put(`${this.baseURL}/booking/${id}`, {
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      data: payload,
    });
  }

  /**
   * DELETE /booking/:id WITHOUT any auth header.
   * Expected to return 403 in TC_API_002 step 4.
   * @param {number} id
   * @returns {Promise<import('@playwright/test').APIResponse>}
   */
  async deleteBookingNoAuth(id) {
    return this.request.delete(`${this.baseURL}/booking/${id}`, {
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

 