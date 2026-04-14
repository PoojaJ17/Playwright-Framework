/**
 * fixtures/uiFixtures.js
 * Shared fixtures for UI tests.
 *
 * This keeps setup out of test files and makes tests easier to read.
 */

import { test as base, expect } from '@playwright/test';
import { POManager } from '../pageobjects/POManager.js';

export const test = base.extend({
  /** Use when one test needs multiple page objects. */
  poManager: async ({ page }, use) => {
    await use(new POManager(page));
  },

  /** Shortcut for login-page tests. */
  loginPage: async ({ page }, use) => {
    await use(new POManager(page).getLoginPage());
  },

  /** Shortcut for inventory-page tests. */
  inventoryPage: async ({ page }, use) => {
    await use(new POManager(page).getInventoryPage());
  },

  /**
  * Starts from a logged-in dashboard state.
  * Use this in tests that require authentication.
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

