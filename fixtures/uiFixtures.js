/**
 * fixtures/uiFixtures.js
 * Custom Playwright test fixture for UI (browser) tests.
 *
 * Extends base `test` so specs receive ready-made page-object instances
 * instead of constructing POManager inline on every test.
 *
 * Fixtures:
 *   poManager       — full POManager (tests needing both page objects)
 *   loginPage       — LoginPage shortcut
 *   inventoryPage   — InventoryPage shortcut
 *   authenticatedPage — { loginPage, inventoryPage } after a successful login;
 *                       avoids copy-pasting the login flow in every test that
 *                       starts on the dashboard.
 *
 * Usage:
 *   import { test, expect } from '../../fixtures/uiFixtures.js';
 *
 *   test('dashboard', async ({ authenticatedPage: { inventoryPage } }) => {
 *     await inventoryPage.verifyProductsVisible();
 *   });
 */

import { test as base, expect } from '@playwright/test';
import { POManager } from '../pageobjects/POManager.js';

export const test = base.extend({
  /** Full POManager — use when a single test needs both page objects. */
  poManager: async ({ page }, use) => {
    await use(new POManager(page));
  },

  /** LoginPage shortcut — tests that only interact with the login screen. */
  loginPage: async ({ page }, use) => {
    await use(new POManager(page).getLoginPage());
  },

  /** InventoryPage shortcut — tests that only interact with the dashboard. */
  inventoryPage: async ({ page }, use) => {
    await use(new POManager(page).getInventoryPage());
  },

  /**
   * authenticatedPage — navigates to the login page, logs in with stored
   * credentials, then yields { loginPage, inventoryPage } to the test.
   *
   * Use this fixture in any test that requires a logged-in starting state
   * to keep each spec free of boilerplate navigation/auth steps.
   */
  authenticatedPage: async ({ page }, use) => {
    const poManager   = new POManager(page);
    const loginPage   = poManager.getLoginPage();
    const inventoryPage = poManager.getInventoryPage();

    await loginPage.navigateToLoginPage();
    await loginPage.loginWithStoredCredentials();
    await inventoryPage.verifyDashboardLoaded();

    await use({ loginPage, inventoryPage });
  },
});

export { expect };

