/**
 * tests/ui/login.spec.js
 *
 * UI Login test suite — SauceDemo (https://www.saucedemo.com)
 *
 * Test cases (mapped to utility/test_cases/ui_test_case.csv):
 *   TC_LOGIN_001 — Valid login, lands on dashboard
 *   TC_LOGIN_002 — Valid login, then logout back to login page
 *   TC_LOGIN_003 — Invalid username shows error
 *   TC_LOGIN_004 — Empty password shows error
 *
 * Fixtures used  (from fixtures/uiFixtures.js):
 *   loginPage     — LoginPage instance for the current test's page
 *   inventoryPage — InventoryPage instance for the current test's page
 *
 * Both fixtures share the same underlying Playwright `page` within a test,
 * so navigation performed via `loginPage` is immediately visible to
 * `inventoryPage` and vice-versa.
 */

import { test, expect } from '../../fixtures/uiFixtures.js';

// ─── TC_LOGIN_001 ────────────────────────────────────────────────────────────
test.describe('TC_LOGIN_001 - Valid Login with User', () => {
  test('Should login successfully and land on dashboard', async ({
    loginPage,
    inventoryPage,
  }) => {
    // Step 1 & 2: Navigate and verify login page is loaded
    await loginPage.navigateToLoginPage();
    await loginPage.verifyLoginPageLoaded();

    // Step 3 & 4: Login with stored (encrypted) credentials
    await loginPage.loginWithStoredCredentials();

    // Step 5: Verify dashboard
    await inventoryPage.verifyDashboardLoaded();
    await inventoryPage.verifyProductsVisible();
  });
});

// ─── TC_LOGIN_002 ────────────────────────────────────────────────────────────
test.describe('TC_LOGIN_002 - Valid Login then Logout', () => {
  test('Should login successfully and logout to login page', async ({
    loginPage,
    inventoryPage,
  }) => {
    // Steps 1–3: Navigate, verify login page, authenticate
    await loginPage.navigateToLoginPage();
    await loginPage.verifyLoginPageLoaded();
    await loginPage.loginWithStoredCredentials();

    // Step 4: Verify dashboard
    await inventoryPage.verifyDashboardLoaded();

    // Steps 5–6: Logout and verify login page shown with cleared form
    await inventoryPage.logout();
    await loginPage.verifyLoginPageLoaded();
    await loginPage.verifyLoginFormCleared();
  });
});

// ─── TC_LOGIN_003 ────────────────────────────────────────────────────────────
test.describe('TC_LOGIN_003 - Invalid Username', () => {
  test('Should show error message for invalid username', async ({ loginPage }) => {
    await loginPage.navigateToLoginPage();
    await loginPage.loginAndExpectError(
      'invalid_user',
      'secret_sauce',
      'Username and password do not match'
    );
  });
});

// ─── TC_LOGIN_004 ────────────────────────────────────────────────────────────
test.describe('TC_LOGIN_004 - Empty Password', () => {
  test('Should show error message for empty password', async ({ loginPage }) => {
    await loginPage.navigateToLoginPage();
    await loginPage.loginAndExpectError(
      'standard_user',
      '',
      'Password is required'
    );
  });
});
