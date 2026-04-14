/**
 * pageobjects/LoginPage.js
 * Page Object for the SauceDemo login screen.
 *
 * Extends BasePage for shared waits, assertions and logging.
 * Credentials are loaded from config/credentials.json and decrypted at runtime.
 */

import { BasePage } from './BasePage.js';
import credentialsData from '../config/credentials.json' assert { type: 'json' };
import { loadCredentials } from '../utils/cryptoService.js';
import { buildCommonStrategies } from '../utils/selfHealingLocator.js';

export class LoginPage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page, 'LoginPage');

    // ── Locators ──────────────────────────────────────────────────────────
    // Prefer ARIA role / label (accessibility-first); fall back to data-test.
    // testIdAttribute is set to 'data-test' in playwright.config.js so
    // getByTestId maps directly to SauceDemo's data-test attributes.

    this._usernameInput = page.getByTestId('username');

    this._passwordInput = page.getByTestId('password');

    this._loginButton = page.getByTestId('login-button');

    this._errorMessage = page.getByTestId('error');

    this._errorDismissButton = page.getByTestId('error-button');
  }

  // ── Getters ──────────────────────────────────────────────────────────────
  get usernameInput()      { return this._usernameInput; }
  get passwordInput()      { return this._passwordInput; }
  get loginButton()        { return this._loginButton; }
  get errorMessage()       { return this._errorMessage; }
  get errorDismissButton() { return this._errorDismissButton; }

  // ── Navigation ───────────────────────────────────────────────────────────

  async navigateToLoginPage() {
    this.log('Navigating to login page...');
    await this.goto('/');
  }

  // ── Page-state assertions ────────────────────────────────────────────────

  /**
   * Assert all login-page elements are visible.
   * Uses soft assertions so all failures are reported at once.
   */
  async verifyLoginPageLoaded() {
    this.log('Verifying login page is loaded...');
    await this.verifyElementVisible(this.usernameInput,  'Username field');
    await this.verifyElementVisible(this.passwordInput,  'Password field');
    await this.verifyElementVisible(this.loginButton,    'Login button');
    this.log('✓ Login page fully loaded');
  }

  /**
   * Assert the browser title of the login page.
   * TODO(roadmap): currently unused by active specs; keep for future
   * cross-branding/title validation scenarios.
   */
  async verifyPageTitle() {
    await super.verifyPageTitle(/swag labs/i);
  }

  /**
   * Assert the error banner is visible and contains the expected text.
   * @param {string} expectedText
   */
  async verifyErrorVisible(expectedText) {
    this.log(`Verifying error message: "${expectedText}"`);
    await this.verifyElementVisible(this.errorMessage, 'Error message');
    await this.verifyElementText(this.errorMessage, expectedText, 'Error message');
  }

  /**
   * Dismiss the error banner and verify it disappears.
   * TODO(roadmap): currently unused by active specs; keep for future
   * UI accessibility/interaction checks around dismiss controls.
   */
  async verifyErrorDismissed() {
    this.log('Dismissing error message...');
    await this.clickElement(this.errorDismissButton, 'Error dismiss button');
    await this.verifyElementHidden(this.errorMessage, 'Error message');
    this.log('✓ Error dismissed');
  }

  /**
   * Assert both inputs are empty (called after logout).
   */
  async verifyLoginFormCleared() {
    this.log('Verifying login form is cleared...');
    const username = await this.usernameInput.inputValue();
    const password = await this.passwordInput.inputValue();
    if (username !== '' || password !== '') {
      throw new Error(
        `Login form not cleared after logout. ` +
        `username="${username}", password="${password}"`
      );
    }
    this.log('✓ Login form is cleared');
  }

  // ── Actions ──────────────────────────────────────────────────────────────

  /** @param {string} username */
  async enterUsername(username) {
    await this.fillInput(this.usernameInput, username, 'Username');
  }

  /** @param {string} password */
  async enterPassword(password) {
    await this.fillInput(this.passwordInput, password, 'Password');
  }

  async clickLoginButton() {
    const strategies = buildCommonStrategies({
      testId: 'login-button',
      role: 'button',
      roleName: /^login$/i,
      css: '#login-button',
    });
    await this.clickWithFallback(strategies, 'Login button');
  }

  /**
   * Full login flow — verifies page, enters credentials, submits.
   * @param {string} username
   * @param {string} password
   */
  async login(username, password) {
    this.log(`Logging in as: ${username}`);
    try {
      await this.verifyLoginPageLoaded();
      await this.enterUsername(username);
      await this.enterPassword(password);
      await this.clickLoginButton();
      this.log('✓ Login submitted');
    } catch (error) {
      await this.takeScreenshot('login-failed');
      throw error;
    }
  }

  /**
   * Login using credentials stored in credentials.json (decrypted at runtime).
   */
  async loginWithStoredCredentials() {
    this.log('Logging in with stored credentials...');
    try {
      const { username, password } = loadCredentials(credentialsData);
      await this.login(username, password);
    } catch (error) {
      await this.takeScreenshot('stored-credentials-login-failed');
      throw error;
    }
  }

  /**
   * Attempt login with given credentials and assert the error banner.
   * @param {string} username
   * @param {string} password
   * @param {string} expectedErrorText
   */
  async loginAndExpectError(username, password, expectedErrorText) {
    this.log(`Attempting login — expecting error: "${expectedErrorText}"`);
    try {
      await this.verifyLoginPageLoaded();
      await this.enterUsername(username);
      await this.enterPassword(password);
      await this.clickLoginButton();
      await this.verifyErrorVisible(expectedErrorText);
    } catch (error) {
      await this.takeScreenshot('error-verification-failed');
      throw error;
    }
  }
}